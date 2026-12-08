import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api, money } from '../api.js'
import BookingCard, { STATUS } from '../components/BookingCard.jsx'

export default function Admin() {
  const [status, setStatus] = useState('')
  const { data, error } = useQuery({ queryKey: ['admin'], queryFn: () => api('/admin/bookings') })
  const client = useQueryClient()
  const sync = useMutation({
    mutationFn: () => api('/admin/sync', undefined, 'POST'),
    onSuccess: () => ['admin', 'bookings', 'booking'].forEach((key) => client.invalidateQueries({ queryKey: [key] })),
  })
  if (error) return <p role="alert">⚠ {error.message}</p>
  if (!data) return <p aria-busy="true">Đang tải</p>

  const sold = data.filter((b) => b.status === 'confirmed')
  const totals = Object.entries(Object.groupBy(sold, (b) => b.currency)).map(([currency, list]) => ({
    currency,
    revenue: list.reduce((sum, b) => sum + Number(b.total_amount), 0),
    fee: list.reduce((sum, b) => sum + Number(b.total_amount) - Number(b.base_amount ?? b.total_amount), 0),
  }))

  return (
    <>
      <div className="grid">
        <article>Tổng đơn<h3>{data.length}</h3></article>
        <article>Vé đã bán<h3>{sold.length}</h3></article>
        {totals.map((t) => (
          <article key={t.currency}>Doanh thu ({t.currency})<h3>{money(t.revenue, t.currency)}</h3><small>Phí dịch vụ: {money(t.fee, t.currency)}</small></article>
        ))}
      </div>
      <button aria-busy={sync.isPending} disabled={sync.isPending} onClick={() => sync.mutate()}>Đồng bộ với Duffel</button>
      {sync.error && <p role="alert">⚠ {sync.error.message}</p>}
      {sync.data && <p role="status">Đã kiểm tra {sync.data.checked} đơn, cập nhật {sync.data.updated}, không tìm thấy trên Duffel {sync.data.missing}, lỗi {sync.data.errors.length}</p>}
      {sync.data?.errors.map((e) => <small key={e} style={{ display: 'block' }}>{e}</small>)}
      <select aria-label="Lọc trạng thái" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">Tất cả trạng thái</option>
        {Object.entries(STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      {data.filter((b) => !status || b.status === status).map((b) => <BookingCard key={b.id} booking={b} />)}
    </>
  )
}
