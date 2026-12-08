import { useState } from 'react'
import { minutes, money } from '../api.js'
import Slices from './Slices.jsx'

const total = (o) => o.slices.reduce((sum, s) => sum + minutes(s.duration), 0)

const SORTS = {
  price: ['Giá thấp nhất', (a, b) => a.amount - b.amount],
  duration: ['Bay nhanh nhất', (a, b) => total(a) - total(b)],
  departure: ['Khởi hành sớm nhất', (a, b) => a.slices[0].departingAt.localeCompare(b.slices[0].departingAt)],
}

export default function FlightList({ offers, onSelect }) {
  const [sort, setSort] = useState('price')
  const [direct, setDirect] = useState(false)
  const list = offers.filter((o) => !direct || o.slices.every((s) => !s.stops)).sort(SORTS[sort][1])

  return (
    <section>
      <div className="toolbar">
        <strong>{list.length} chuyến bay</strong>
        <label><input type="checkbox" role="switch" checked={direct} onChange={(e) => setDirect(e.target.checked)} /> Chỉ bay thẳng</label>
        <select aria-label="Sắp xếp" value={sort} onChange={(e) => setSort(e.target.value)}>
          {Object.entries(SORTS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      {!list.length && <p>Không có chuyến phù hợp. Hãy tắt lọc bay thẳng hoặc đổi ngày.</p>}
      {list.map((o) => (
        <article className="flight" key={o.id}>
          <div className="airline">
            {o.logo && <img src={o.logo} alt="" />}
            {o.airline}
          </div>
          <Slices slices={o.slices} />
          <div className="buy">
            <strong>{money(o.amount, o.currency)}</strong>
            <button onClick={() => onSelect(o)}>Chọn</button>
          </div>
        </article>
      ))}
    </section>
  )
}
