export async function api(path, body, method = body ? 'POST' : 'GET') {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? `Lỗi ${res.status}`)
  return data
}

export const money = (amount, currency) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency }).format(amount)

export const time = (iso) => `${iso.slice(11, 16)} ${iso.slice(8, 10)}/${iso.slice(5, 7)}`

export const minutes = (iso = '') => {
  const [, d = 0, h = 0, m = 0] = iso?.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/) ?? []
  return d * 1440 + h * 60 + +m
}

export const duration = (iso) => `${Math.floor(minutes(iso) / 60)}h${String(minutes(iso) % 60).padStart(2, '0')}`
