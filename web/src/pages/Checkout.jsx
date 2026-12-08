import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router'
import { api, money } from '../api.js'
import { useUser } from '../auth.js'
import Slices from '../components/Slices.jsx'

export default function Checkout() {
  const { offerId } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { data: user } = useUser()
  const [details, setDetails] = useState(null)
  const { register, handleSubmit } = useForm({ defaultValues: { email: user.email } })
  const { data: offer, error } = useQuery({ queryKey: ['offer', offerId], queryFn: () => api(`/offers/${offerId}`) })
  const pay = useMutation({
    mutationFn: () => api('/bookings', {
      offerId,
      expectedAmount: offer.amount,
      email: details.email,
      phone: details.phone,
      passengers: offer.passengers.map((p, i) => ({ id: p.id, ...details.pax[i] })),
    }),
    onSuccess: (booking) => {
      client.removeQueries({ queryKey: ['search'] })
      client.invalidateQueries({ queryKey: ['bookings'] })
      navigate(`/ve/${booking.id}`, { replace: true })
    },
  })

  if (error) return <p role="alert">⚠ {error.message}</p>
  if (!offer) return <p aria-busy="true">Đang kiểm tra giá</p>

  return (
    <>
      <article>
        <header>{offer.airline} · <strong>{money(offer.amount, offer.currency)}</strong></header>
        <Slices slices={offer.slices} />
      </article>

      <form hidden={!!details} onSubmit={handleSubmit(setDetails)}>
        {offer.passengers.map((p, i) => (
          <fieldset key={p.id}>
            <legend>Hành khách {i + 1} {p.age ? `(trẻ em ${p.age} tuổi)` : '(người lớn)'}</legend>
            <div className="grid">
              <select aria-label="Danh xưng" {...register(`pax.${i}.title`)}>
                {['mr', 'ms', 'mrs', 'miss', 'dr'].map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}
              </select>
              <select aria-label="Giới tính" {...register(`pax.${i}.gender`)}>
                <option value="m">Nam</option>
                <option value="f">Nữ</option>
              </select>
            </div>
            <div className="grid">
              <input placeholder="Họ (không dấu)" required {...register(`pax.${i}.family_name`)} />
              <input placeholder="Tên đệm và tên (không dấu)" required {...register(`pax.${i}.given_name`)} />
              <input type="date" aria-label="Ngày sinh" required {...register(`pax.${i}.born_on`)} />
            </div>
          </fieldset>
        ))}
        <div className="grid">
          <input type="email" placeholder="Email liên hệ" required {...register('email')} />
          <input type="tel" placeholder="+84901234567" pattern="\+[1-9][0-9]{7,14}" required {...register('phone')} />
        </div>
        <button>Tiếp tục thanh toán</button>
      </form>

      {details && (
        <article>
          <h4>Thanh toán (giả lập)</h4>
          <p>Đây là bản demo, không có tiền thật bị trừ.</p>
          <p>{details.pax.map((p) => `${p.family_name} ${p.given_name}`).join(', ')} · {details.email} · {details.phone}</p>
          <p>Tổng cộng: <strong>{money(offer.amount, offer.currency)}</strong></p>
          {pay.error && <p role="alert">⚠ {pay.error.message}</p>}
          <div className="grid">
            <button className="secondary" disabled={pay.isPending} onClick={() => { pay.reset(); setDetails(null) }}>Sửa thông tin</button>
            <button aria-busy={pay.isPending} disabled={pay.isPending} onClick={() => pay.mutate()}>Thanh toán và xuất vé</button>
          </div>
        </article>
      )}
    </>
  )
}
