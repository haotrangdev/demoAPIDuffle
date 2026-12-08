import { duffelMessage } from './errors.js'
import { toSlices } from './mappers.js'

const schedule = (slices) => JSON.stringify(slices.map((s) => [s.departingAt, s.arrivingAt, s.flights]))

const matches = (order, booking) =>
  order.metadata?.booking_id === String(booking.id) &&
  order.total_amount === booking.base_amount &&
  order.total_currency === booking.currency &&
  order.slices[0].segments[0].departing_at === booking.slices[0].departingAt

async function findLostOrders(duffel, bookings) {
  const found = new Map()
  let after
  for (let page = 0; page < 10 && found.size < bookings.length; page++) {
    const { data, meta } = await duffel.orders.list({ limit: 200, ...(after && { after }) })
    for (const order of data) {
      const booking = bookings.find((b) => matches(order, b))
      if (booking) found.set(booking.id, order)
    }
    after = meta?.after
    if (!after) break
  }
  return found
}

function changes(booking, order) {
  const patch = {}
  const slices = toSlices(order.slices)
  const status = order.cancelled_at ? 'cancelled' : 'confirmed'

  if (booking.status !== status) Object.assign(patch, { status, error: null })
  if (!booking.order_id) patch.order_id = order.id
  if (booking.booking_reference !== order.booking_reference) patch.booking_reference = order.booking_reference
  if (schedule(booking.slices) !== schedule(slices)) Object.assign(patch, { slices: JSON.stringify(slices), notice: 'Hãng đã thay đổi lịch bay, vui lòng kiểm tra lại giờ' })
  if (order.cancelled_at && order.cancellation?.refund_amount && !booking.refund_amount) patch.refund_amount = order.cancellation.refund_amount
  return patch
}

export async function syncBookings({ duffel, db }) {
  const open = (await db.allBookings()).filter((b) => ['confirmed', 'unknown', 'pending'].includes(b.status))
  const lost = open.filter((b) => !b.order_id)
  const found = lost.length ? await findLostOrders(duffel, lost) : new Map()
  const result = { checked: open.length, updated: 0, missing: 0, errors: [] }

  for (const booking of open) {
    try {
      const order = booking.order_id ? (await duffel.orders.get(booking.order_id)).data : found.get(booking.id)
      if (!order) {
        result.missing++
        continue
      }
      const patch = changes(booking, order)
      if (Object.keys(patch).length) {
        await db.updateBooking(booking.id, patch)
        result.updated++
      }
    } catch (e) {
      result.errors.push(`#${booking.id}: ${duffelMessage(e)}`)
    }
  }
  return result
}
