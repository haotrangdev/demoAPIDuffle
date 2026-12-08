import { Duffel } from '@duffel/api'
import { randomBytes } from 'node:crypto'
import { createApp } from './app.js'
import { createDb } from './db.js'

const env = process.env

if (!env.DUFFEL_TOKEN?.startsWith('duffel_test_')) throw new Error('DUFFEL_TOKEN phải là test token (duffel_test_...)')

const duffel = new Duffel({ token: env.DUFFEL_TOKEN, ...(env.DUFFEL_API_URL && { basePath: env.DUFFEL_API_URL }) })

const db = await createDb({
  host: env.DB_HOST || '127.0.0.1',
  port: Number(env.DB_PORT || 3306),
  user: env.DB_USER || 'root',
  password: env.DB_PASSWORD || '',
  database: env.DB_NAME || 'flight_mvp',
})

const app = createApp({
  duffel,
  db,
  secret: env.SESSION_SECRET || randomBytes(32).toString('hex'),
  markup: Number(env.MARKUP_PERCENT || 5),
})

if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) await app.locals.seedAdmin(env.ADMIN_EMAIL, env.ADMIN_PASSWORD)

const port = env.PORT || 3001
app.listen(port, '127.0.0.1', () => console.log(`API http://127.0.0.1:${port}`))
