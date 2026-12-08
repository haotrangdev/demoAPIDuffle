import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router'
import { api } from '../api.js'
import AirportSelect from '../components/AirportSelect.jsx'
import FlightList from '../components/FlightList.jsx'

export default function Home() {
  const navigate = useNavigate()
  const [url, setUrl] = useSearchParams()
  const today = new Date().toLocaleDateString('en-CA')
  const nextMonth = new Date(Date.now() + 30 * 864e5).toLocaleDateString('en-CA')
  const values = { origin: 'SGN', destination: 'BKK', departDate: nextMonth, returnDate: '', adults: '1', childAges: '', cabin: 'economy', ...Object.fromEntries(url) }
  const form = useForm({ values })
  const search = useQuery({
    queryKey: ['search', values],
    queryFn: () => api('/search', { ...values, childAges: values.childAges.split(',').filter((s) => s.trim()).map(Number) }),
    staleTime: 5 * 60_000,
  })

  const submit = form.handleSubmit((v) => {
    const next = new URLSearchParams(v)
    if (next.toString() === url.toString()) search.refetch()
    else setUrl(next)
  })

  const swap = () => {
    const { origin, destination } = form.getValues()
    form.setValue('origin', destination)
    form.setValue('destination', origin)
  }

  return (
    <>
      <form className="search" onSubmit={submit}>
        <h1>Bạn muốn bay đến đâu?</h1>
        <div className="route">
          <AirportSelect label="Điểm đi" name="origin" control={form.control} />
          <button type="button" className="swap" aria-label="Đổi chiều" onClick={swap}>⇄</button>
          <AirportSelect label="Điểm đến" name="destination" control={form.control} />
        </div>
        <div className="options">
          <label>Ngày đi<input type="date" min={today} required {...form.register('departDate')} /></label>
          <label>Ngày về<input type="date" min={form.watch('departDate') || today} {...form.register('returnDate')} /></label>
          <label>Người lớn<input type="number" min="1" max="9" {...form.register('adults')} /></label>
          <label>Tuổi trẻ em<input placeholder="vd: 5, 9" {...form.register('childAges')} /></label>
          <label>
            Hạng
            <select {...form.register('cabin')}>
              <option value="economy">Phổ thông</option>
              <option value="premium_economy">Phổ thông đặc biệt</option>
              <option value="business">Thương gia</option>
              <option value="first">Hạng nhất</option>
            </select>
          </label>
          <button aria-busy={search.isFetching} disabled={search.isFetching}>Tìm chuyến bay</button>
        </div>
      </form>
      
      {search.error && <p role="alert">⚠ {search.error.message}</p>}
      {search.isFetching && <p aria-busy="true">Đang tải chuyến bay</p>}
      {search.data && <FlightList offers={search.data} onSelect={(o) => navigate(`/dat-ve/${o.id}`)} />}
    </>
  )
}
