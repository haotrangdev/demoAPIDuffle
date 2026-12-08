import mysql from 'mysql2/promise'

const TABLES = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(190) NOT NULL UNIQUE,
    name VARCHAR(128) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    role VARCHAR(10) NOT NULL DEFAULT 'user',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    offer_id VARCHAR(64) NOT NULL,
    status VARCHAR(16) NOT NULL,
    order_id VARCHAR(64),
    booking_reference VARCHAR(32),
    airline VARCHAR(128) NOT NULL,
    total_amount VARCHAR(20) NOT NULL,
    currency CHAR(3) NOT NULL,
    contact_email VARCHAR(254) NOT NULL,
    slices TEXT NOT NULL,
    passengers TEXT NOT NULL,
    cancellation_id VARCHAR(64),
    refund_amount VARCHAR(20),
    error TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    active_offer VARCHAR(64) AS (IF(status = 'failed', NULL, offer_id)) STORED,
    UNIQUE KEY one_booking_per_offer (active_offer)
  )`,
  'ALTER TABLE bookings ADD COLUMN IF NOT EXISTS user_id INT, ADD COLUMN IF NOT EXISTS base_amount VARCHAR(20), ADD COLUMN IF NOT EXISTS notice VARCHAR(255)',
]

const parse = (r) => r && { ...r, slices: JSON.parse(r.slices), passengers: JSON.parse(r.passengers) }

export async function createDb({ database, ...config }) {
  const admin = await mysql.createConnection(config)
  await admin.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci', [database])
  await admin.end()

  const pool = mysql.createPool({ ...config, database, dateStrings: true })
  for (const sql of TABLES) await pool.query(sql)

  const all = async (sql, params) => (await pool.query(sql, params))[0]
  const one = async (sql, params) => (await all(sql, params))[0]
  const insert = async (table, row) => (await all('INSERT INTO ?? SET ?', [table, row])).insertId

  return {
    userById: (id) => one('SELECT id, email, name, role FROM users WHERE id = ?', [id]),
    userByEmail: (email) => one('SELECT * FROM users WHERE email = ?', [email]),
    addUser: (row) => insert('users', row),
    addBooking: (row) => insert('bookings', row),
    booking: async (id) => parse(await one('SELECT * FROM bookings WHERE id = ?', [id])),
    userBookings: async (userId) => (await all('SELECT * FROM bookings WHERE user_id = ? ORDER BY id DESC', [userId])).map(parse),
    allBookings: async () => (await all('SELECT * FROM bookings ORDER BY id DESC')).map(parse),
    async updateBooking(id, patch) {
      await all('UPDATE bookings SET ? WHERE id = ?', [patch, id])
      return this.booking(id)
    },
    close: () => pool.end(),
  }
}
