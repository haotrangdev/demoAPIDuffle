const TOP = ['SGN', 'HAN', 'DAD', 'CXR', 'PQC', 'BKK', 'SIN', 'KUL', 'HKG', 'ICN', 'NRT', 'HND', 'TPE', 'DXB', 'SYD', 'CDG', 'LHR', 'JFK', 'LAX', 'SFO']

const rank = (a) => {
  const i = TOP.indexOf(a.code)
  if (a.country === 'VN') return i < 0 ? 5 : i
  return i < 0 ? 100 : 10 + i
}

export function airportLoader(duffel) {
  let cache

  const load = async () => {
    const all = []
    let after
    do {
      const { data, meta } = await duffel.airports.list({ limit: 200, ...(after && { after }) })
      all.push(...data)
      after = meta?.after
    } while (after)
    return all
      .filter((a) => a.iata_code)
      .map((a) => ({ code: a.iata_code, name: a.name, city: a.city_name ?? '', country: a.iata_country_code }))
      .sort((a, b) => rank(a) - rank(b) || a.city.localeCompare(b.city))
  }

  return () => (cache ??= load().catch((e) => {
    cache = undefined
    throw e
  }))
}
