import { z } from 'zod'

const iata = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, 'Mã IATA gồm 3 chữ cái')

export const offerId = z.string().regex(/^off_\w+$/, 'Mã offer không hợp lệ')

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(72),
})

export const registerSchema = loginSchema.extend({ name: z.string().trim().min(1).max(100) })

export const searchSchema = z.object({
  origin: iata,
  destination: iata,
  departDate: z.iso.date(),
  returnDate: z.iso.date().optional().or(z.literal('')),
  adults: z.coerce.number().int().min(1).max(9),
  childAges: z.array(z.number().int().min(2).max(17)).max(8).default([]),
  cabin: z.enum(['economy', 'premium_economy', 'business', 'first']),
})

export const bookingSchema = z.object({
  offerId,
  expectedAmount: z.string(),
  email: z.email(),
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/, 'SĐT dạng quốc tế, ví dụ +84901234567'),
  passengers: z.array(z.object({
    id: z.string(),
    title: z.enum(['mr', 'ms', 'mrs', 'miss', 'dr']),
    gender: z.enum(['m', 'f']),
    given_name: z.string().trim().min(1),
    family_name: z.string().trim().min(1),
    born_on: z.iso.date(),
  })).min(1),
})
