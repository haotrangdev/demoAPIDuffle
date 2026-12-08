import { TTLCache } from '@isaacs/ttlcache'
import cookieSession from 'cookie-session'
import express from 'express'
import { authRoutes, loadUser, seedAdmin } from './auth.js'
import { bookingRoutes } from './bookings.js'
import { errorHandler } from './errors.js'
import { flightRoutes } from './flights.js'

export function createApp({ duffel, db, secret, markup }) {
  const app = express()
  const searches = new TTLCache({ max: 100, ttl: 60_000 })
  app.use(express.json())
  app.use(cookieSession({ name: 'sid', secret, maxAge: 7 * 864e5, sameSite: 'lax' }))
  app.use(loadUser(db))
  app.use('/api/auth', authRoutes(db))
  app.use('/api', flightRoutes({ duffel, markup, searches }), bookingRoutes({ duffel, db, markup, searches }))
  app.use(errorHandler)
  app.locals.seedAdmin = seedAdmin(db)
  return app
}
