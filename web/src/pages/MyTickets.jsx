import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../api.js'
import BookingCard from '../components/BookingCard.jsx'

export default function MyTickets() {
  const { data, error } = useQuery({ queryKey: ['bookings'], queryFn: () => api('/bookings') })
  if (error) return <p role="alert">⚠ {error.message}</p>
  if (!data) return <p aria-busy="true">Đang tải</p>
  if (!data.length) return <p>Chưa có vé nào. <Link to="/">Tìm chuyến bay</Link></p>
  return data.map((b) => (
    <BookingCard key={b.id} booking={b}>
      <Link to={`/ve/${b.id}`}>Xem chi tiết</Link>
    </BookingCard>
  ))
}
