import bcrypt from 'bcryptjs'
import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { fail } from './errors.js'
import { loginSchema, registerSchema } from './schemas.js'

export const requireUser = (req, res, next) => next(req.user ? undefined : fail(401, 'Vui lòng đăng nhập'))

export const requireAdmin = (req, res, next) => next(req.user?.role === 'admin' ? undefined : fail(403, 'Không có quyền'))

export const loadUser = (db) => async (req, res, next) => {
  if (req.session.userId) req.user = await db.userById(req.session.userId)
  next()
}

export const seedAdmin = (db) => async (email, password) => {
  const input = loginSchema.parse({ email, password })
  const existing = await db.userByEmail(input.email)
  if (existing) {
    if (existing.role !== 'admin') console.warn(`${input.email} đã là tài khoản thường, hãy dùng email khác cho admin`)
    return
  }
  await db.addUser({ email: input.email, name: 'Admin', role: 'admin', password_hash: await bcrypt.hash(input.password, 10) })
}

export function authRoutes(db) {
  const router = Router()
  const limit = rateLimit({ windowMs: 15 * 60_000, limit: 30, message: { error: 'Thử lại sau ít phút' } })

  router.get('/me', (req, res) => res.json(req.user ?? null))

  router.post('/register', limit, async (req, res) => {
    const { password, ...input } = registerSchema.parse(req.body)
    if (await db.userByEmail(input.email)) throw fail(409, 'Email đã được đăng ký')
    req.session.userId = await db.addUser({ ...input, password_hash: await bcrypt.hash(password, 10) })
    res.status(201).json(await db.userById(req.session.userId))
  })

  router.post('/login', limit, async (req, res) => {
    const input = loginSchema.parse(req.body)
    const user = await db.userByEmail(input.email)
    if (!user || !(await bcrypt.compare(input.password, user.password_hash))) throw fail(401, 'Sai email hoặc mật khẩu')
    req.session.userId = user.id
    res.json(await db.userById(user.id))
  })

  router.post('/logout', (req, res) => {
    req.session = null
    res.json({})
  })

  return router
}
