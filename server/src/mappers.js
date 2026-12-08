export const sellPrice = (amount, markup) => (Number(amount) * (1 + markup / 100)).toFixed(2)

export const toSlices = (slices) => slices.map((s) => ({
  origin: s.origin.iata_code,
  destination: s.destination.iata_code,
  departingAt: s.segments[0].departing_at,
  arrivingAt: s.segments.at(-1).arriving_at,
  duration: s.duration,
  stops: s.segments.length - 1,
  flights: s.segments.map((g) => `${g.marketing_carrier.iata_code}${g.marketing_carrier_flight_number}`),
}))

export const toOffer = (o, markup) => ({
  id: o.id,
  airline: o.owner.name,
  logo: o.owner.logo_symbol_url,
  amount: sellPrice(o.total_amount, markup),
  currency: o.total_currency,
  slices: toSlices(o.slices),
  passengers: o.passengers.map(({ id, type, age }) => ({ id, type, age })),
})
