import { Router } from 'express'
import { requireAdmin, requireUser } from './auth.js'
import { duffelMessage, fail } from './errors.js'
import { sellPrice, toSlices } from './mappers.js'
import { bookingSchema } from './schemas.js'
import { syncBookings } from './sync.js'

const publicView = ({ base_amount, order_id, cancellation_id, active_offer, ...booking }) => booking

export function bookingRoutes({ duffel, db, markup, searches }) {
  const router = Router()

  const find = async (req) => {
    const booking = await db.booking(Number(req.params.id) || 0)
    if (!booking || (booking.user_id !== req.user.id && req.user.role !== 'admin')) throw fail(404, 'Không tìm thấy vé')
    return booking
  }

  router.get('/admin/bookings', requireAdmin, async (req, res) => res.json(await db.allBookings()))

  let syncing
  router.post('/admin/sync', requireAdmin, async (req, res) => {
    syncing ??= syncBookings({ duffel, db }).finally(() => (syncing = undefined))
    res.json(await syncing)
  })

  router.use('/bookings', requireUser)

  router.get('/bookings', async (req, res) => res.json((await db.userBookings(req.user.id)).map(publicView)))

  router.get('/bookings/:id', async (req, res) => res.json(publicView(await find(req))))

  router.post('/bookings', async (req, res) => {
    const input = bookingSchema.parse(req.body)
    searches.clear()
    const { data: offer } = await duffel.offers.get(input.offerId)
    const price = sellPrice(offer.total_amount, markup)

    if (price !== input.expectedAmount) throw fail(409, `Giá đã đổi thành ${price} ${offer.total_currency}, vui lòng tìm lại`)
    if (offer.passenger_identity_documents_required) throw fail(422, 'Chưa hỗ trợ chuyến yêu cầu giấy tờ tuỳ thân')

    const sentIds = new Set(input.passengers.map((p) => p.id))
    if (sentIds.size !== input.passengers.length || sentIds.size !== offer.passengers.length || !offer.passengers.every((p) => sentIds.has(p.id)))
      throw fail(400, 'Danh sách hành khách không khớp')

    let id
    try {
      id = await db.addBooking({
        user_id: req.user.id,
        offer_id: offer.id,
        status: 'pending',
        airline: offer.owner.name,
        base_amount: offer.total_amount,
        total_amount: price,
        currency: offer.total_currency,
        contact_email: input.email,
        slices: JSON.stringify(toSlices(offer.slices)),
        passengers: JSON.stringify(input.passengers),
      })
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') throw fail(409, 'Chuyến này đã được đặt, hãy tìm lại')
      throw e
    }

    try {
      const { data: order } = await duffel.orders.create({
        type: 'instant',
        selected_offers: [offer.id],
        passengers: input.passengers.map((p) => ({ ...p, email: input.email, phone_number: input.phone })),
        payments: [{ type: 'balance', amount: offer.total_amount, currency: offer.total_currency }],
        metadata: { booking_id: String(id) },
      })
      if (!order?.id) throw new Error('Hãng chưa trả kết quả')
      res.status(201).json(publicView(await db.updateBooking(id, { status: 'confirmed', order_id: order.id, booking_reference: order.booking_reference })))
    } catch (e) {
      const rejected = e.meta?.status >= 400 && e.meta.status < 500
      await db.updateBooking(id, { status: rejected ? 'failed' : 'unknown', error: duffelMessage(e) ?? 'Lỗi không xác định' })
      if (rejected) throw e
      throw fail(502, `Chưa rõ kết quả đơn #${id}, vui lòng liên hệ hỗ trợ, đừng đặt lại`)
    }
  })

  router.post('/bookings/:id/cancel-quote', async (req, res) => {
    const booking = await find(req)
    if (booking.status !== 'confirmed') throw fail(409, 'Chỉ huỷ được vé đã xác nhận')
    const { data } = await duffel.orderCancellations.create({ order_id: booking.order_id })
    await db.updateBooking(booking.id, { cancellation_id: data.id })
    res.json({ refundAmount: data.refund_amount, currency: data.refund_currency })
  })

  router.post('/bookings/:id/cancel', async (req, res) => {
    const booking = await find(req)
    if (booking.status !== 'confirmed' || !booking.cancellation_id) throw fail(409, 'Cần lấy báo giá huỷ trước')
    const { data } = await duffel.orderCancellations.confirm(booking.cancellation_id)
    res.json(publicView(await db.updateBooking(booking.id, { status: 'cancelled', refund_amount: data.refund_amount })))
  })

  return router
}
