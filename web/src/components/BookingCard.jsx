import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, money } from '../api.js'
import Slices from './Slices.jsx'

export const STATUS = { pending: 'Đang xử lý', confirmed: 'Đã xác nhận', failed: 'Thất bại', unknown: 'Cần kiểm tra', cancelled: 'Đã huỷ' }

export default function BookingCard({ booking: b, children }) {
  const client = useQueryClient()
  const cancel = useMutation({
    mutationFn: async () => {
      const quote = await api(`/bookings/${b.id}/cancel-quote`, undefined, 'POST')
      const refund = quote.refundAmount ? money(quote.refundAmount, quote.currency) : 'không rõ'
      if (confirm(`Hãng hoàn: ${refund} (không gồm phí dịch vụ). Xác nhận huỷ vé?`)) await api(`/bookings/${b.id}/cancel`, undefined, 'POST')
    },
    onSuccess: () => ['bookings', 'booking', 'admin'].forEach((key) => client.invalidateQueries({ queryKey: [key] })),
  })

  return (
    <article>
      <header>
        #{b.id} · {b.airline} · <strong>{b.booking_reference ?? '—'}</strong> · {STATUS[b.status]}
      </header>
      <Slices slices={b.slices} />
      <small>{b.passengers.map((p) => `${p.family_name} ${p.given_name}`).join(', ')} · {b.contact_email}</small>
      {b.error && <p>⚠ {b.error}</p>}
      {b.notice && <p>⚠ {b.notice}</p>}
      {b.refund_amount && <p>Đã hoàn: {money(b.refund_amount, b.currency)}</p>}
      {cancel.error && <p role="alert">⚠ {cancel.error.message}</p>}
      <footer className="grid">
        <strong>{money(b.total_amount, b.currency)}</strong>
        {children}
        {b.status === 'confirmed' && (
          <button className="secondary" aria-busy={cancel.isPending} disabled={cancel.isPending} onClick={() => cancel.mutate()}>Huỷ vé</button>
        )}
      </footer>
    </article>
  )
}
