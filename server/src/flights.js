import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { airportLoader } from './airports.js'
import { toOffer } from './mappers.js'
import { offerId, searchSchema } from './schemas.js'

export function flightRoutes({ duffel, markup, searches }) {
  const router = Router()
  const airports = airportLoader(duffel)
  const limit = rateLimit({ windowMs: 60_000, limit: 30, message: { error: 'Tìm quá nhanh, thử lại sau 1 phút' } })

  router.get('/airports', async (req, res) => res.json(await airports()))

  router.post('/search', limit, async (req, res) => {
    const q = searchSchema.parse(req.body)
    const key = JSON.stringify(q)
    if (searches.has(key)) return res.json(searches.get(key))

    const legs = [[q.origin, q.destination, q.departDate]]
    if (q.returnDate) legs.push([q.destination, q.origin, q.returnDate])
    const { data } = await duffel.offerRequests.create({
      slices: legs.map(([origin, destination, departure_date]) => ({ origin, destination, departure_date })),
      passengers: [...Array(q.adults).fill({ type: 'adult' }), ...q.childAges.map((age) => ({ age }))],
      cabin_class: q.cabin,
      return_offers: true,
    })
    const offers = data.offers
      .filter((o) => !o.passenger_identity_documents_required)
      .sort((a, b) => a.total_amount - b.total_amount)
      .slice(0, 30)
    const result = offers.map((o) => toOffer(o, markup))
    const ttl = Math.floor(Math.min(...offers.map((o) => Date.parse(o.expires_at))) - Date.now() - 120_000)
    if (result.length && ttl > 0) searches.set(key, result, { ttl })
    res.json(result)
  })

  router.get('/offers/:id', async (req, res) => {
    const { data } = await duffel.offers.get(offerId.parse(req.params.id)).catch((e) => {
      searches.clear()
      throw e
    })
    res.json(toOffer(data, markup))
  })

  return router
}
