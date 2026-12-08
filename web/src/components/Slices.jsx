import { duration, time } from '../api.js'

function Point({ code, at }) {
  const [clock, day] = time(at).split(' ')
  return (
    <div className="point">
      <b>{clock}</b>
      <small>{code}, {day}</small>
    </div>
  )
}

export default function Slices({ slices }) {
  return (
    <div>
      {slices.map((s) => (
        <div className="leg" key={s.departingAt}>
          <Point code={s.origin} at={s.departingAt} />
          <div className="path">
            <small>{duration(s.duration)}</small>
            <div className="track">{Array.from({ length: s.stops }, (_, i) => <i key={i} />)}</div>
            <small>{s.stops ? `${s.stops} điểm dừng` : 'Bay thẳng'}, {s.flights.join(' + ')}</small>
          </div>
          <Point code={s.destination} at={s.arrivingAt} />
        </div>
      ))}
    </div>
  )
}
