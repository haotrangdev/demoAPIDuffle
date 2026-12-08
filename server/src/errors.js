import { z } from 'zod'

export const fail = (status, message) => Object.assign(new Error(message), { status })

export const duffelMessage = (e) => e.errors?.[0]?.message ?? e.message

export function errorHandler(err, req, res, next) {
  if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') })
  const status = err.status ?? err.meta?.status ?? 500
  if (status >= 500) console.error(err)
  res.status(status).json({ error: duffelMessage(err) || 'Lỗi máy chủ' })
}
