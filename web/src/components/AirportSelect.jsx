import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useController } from 'react-hook-form'
import Select from 'react-select'
import { api } from '../api.js'

const plain = (s) => s.normalize('NFD').replace(/\p{Diacritic}|\s/gu, '').replace(/đ/gi, 'd').toLowerCase()

const toOption = (a) => ({ value: a.code, label: `${a.code} ${a.city || a.name}`, detail: `${a.name}, ${a.country}`, search: plain(`${a.code} ${a.city} ${a.name} ${a.country}`) })

const styles = {
  control: (base) => ({ ...base, minHeight: '2.9rem', background: '#fff', borderColor: 'var(--pico-form-element-border-color)' }),
  singleValue: (base) => ({ ...base, color: 'var(--pico-color)' }),
  input: (base) => ({ ...base, color: 'var(--pico-color)' }),
  menu: (base) => ({ ...base, zIndex: 10, background: 'var(--pico-card-background-color)' }),
  option: (base, { isFocused }) => ({ ...base, background: isFocused ? 'var(--pico-primary-background)' : 'transparent', color: isFocused ? 'var(--pico-primary-inverse)' : 'var(--pico-color)' }),
}

export default function AirportSelect({ label, name, control }) {
  const { field } = useController({ name, control })
  const [text, setText] = useState('')
  const { data, error, isPending } = useQuery({ queryKey: ['airports'], queryFn: () => api('/airports'), staleTime: Infinity, gcTime: Infinity })
  const all = useMemo(() => (data ?? []).map(toOption), [data])
  const q = plain(text)
  const options = all
    .filter((o) => o.search.includes(q))
    .sort((a, b) => (b.value.toLowerCase() === q) - (a.value.toLowerCase() === q))
    .slice(0, 100)

  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <Select
        inputId={name}
        className="airport"
        styles={styles}
        options={options}
        value={all.find((o) => o.value === field.value) ?? { value: field.value, label: field.value }}
        inputValue={text}
        onInputChange={setText}
        onChange={(o) => field.onChange(o.value)}
        filterOption={null}
        formatOptionLabel={(o, { context }) => (context === 'menu' ? <>{o.label}<small style={{ display: 'block', opacity: 0.75 }}>{o.detail}</small></> : o.label)}
        components={{ IndicatorSeparator: null }}
        isLoading={isPending}
        placeholder="Chọn sân bay"
        noOptionsMessage={() => error?.message ?? 'Không tìm thấy sân bay'}
      />
    </div>
  )
}
