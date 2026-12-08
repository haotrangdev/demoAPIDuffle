import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { api } from '../api.js'
import BookingCard from '../components/BookingCard.jsx'

export default function Ticket() {
  const { id } = useParams()
  const { data, error } = useQuery({ queryKey: ['booking', id], queryFn: () => api(`/bookings/${id}`) })
  if (error) return <p role="alert">⚠ {error.message}</p>
  if (!data) return <p aria-busy="true">Đang tải</p>
  return (
    <BookingCard booking={data}>
      <button className="outline" onClick={() => window.print()}>In vé</button>
    </BookingCard>
  )
}
