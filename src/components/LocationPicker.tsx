import { useMemo, useState } from 'react'

export type UgandaLocationValue = {
  country: string
  countryOther?: string
  district: string
  county: string
  sub_county: string
  parish: string
  village: string
  address_line: string
}

type Props = {
  title: string
  value: UgandaLocationValue
  onChange: (value: UgandaLocationValue) => void
  disabled?: boolean
}
type Option = { value: string; label: string }
type TreeNode = [string, any[]]

import uganda from '../data/uganda-administrative-units.json'

const EMPTY: UgandaLocationValue = {
  country: 'Uganda', countryOther: '', district: '', county: '',
  sub_county: '', parish: '', village: '', address_line: '',
}

function SearchableSelect({
  value = '', onChange, options = [], placeholder = 'Search or select…',
  disabled = false,
}: {
  value?: string
  onChange: (value: string) => void
  options: Option[]
  placeholder?: string
  disabled?: boolean
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const selected = options.find(option => String(option.value) === String(value) && option.value !== '')
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase()
    return options.filter(option => !term || option.label.toLocaleLowerCase().includes(term))
  }, [options, query])

  const choose = (option: Option) => {
    onChange(option.value)
    setQuery(option.label)
    setOpen(false)
  }

  return (
    <div className="relative">
      <input
        value={open ? query : (selected?.label || '')}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-400 disabled:bg-slate-50"
        onFocus={() => { setQuery(selected?.label || ''); setOpen(true) }}
        onChange={event => { setQuery(event.target.value); setOpen(true) }}
        onKeyDown={event => {
          if (event.key === 'Escape') setOpen(false)
          if (event.key === 'Enter' && open && filtered.length) {
            event.preventDefault()
            choose(filtered[0])
          }
        }}
        onBlur={() => window.setTimeout(() => {
          setOpen(false)
          setQuery(selected?.label || '')
        }, 120)}
      />
      {open && !disabled && (
        <div className="absolute z-40 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl" role="listbox">
          {filtered.length ? filtered.slice(0, 100).map(option => (
            <button
              type="button"
              key={String(option.value)}
              className={'block w-full rounded-lg px-3 py-2 text-left text-sm font-normal hover:bg-blue-50' + (String(option.value) === String(value) ? ' bg-blue-50' : '')}
              role="option"
              aria-selected={String(option.value) === String(value)}
              onMouseDown={event => event.preventDefault()}
              onClick={() => choose(option)}
            >
              {option.label}
            </button>
          )) : <div className="px-3 py-2 text-xs text-slate-500">No matching options</div>}
          {filtered.length > 100 && <div className="px-3 py-2 text-xs text-slate-500">Type more to narrow the results.</div>}
        </div>
      )}
    </div>
  )
}

export default function LocationPicker({ title, value = EMPTY, onChange, disabled = false }: Props) {
  const country = value.country || 'Uganda'
  const districtNode = useMemo(
    () => (uganda as any).districts.find(([name]: TreeNode) => name === value.district),
    [value.district],
  )
  const countyNodes: TreeNode[] = districtNode?.[1] || []
  const directSubcountyNodes: TreeNode[] = districtNode?.[2] || []
  const countyNode = countyNodes.find(([name]) => name === value.county)
  const subcountyNodes: TreeNode[] = countyNode
    ? countyNode[1]
    : countyNodes.length === 0
      ? directSubcountyNodes
      : []
  const subcountyNode = subcountyNodes.find(([name]) => name === value.sub_county)
  const parishNodes: TreeNode[] = subcountyNode?.[1] || []
  const parishNode = parishNodes.find(([name]) => name === value.parish)
  const villageNames: string[] = parishNode?.[1] || []

  const update = (patch: Partial<UgandaLocationValue>, clear: (keyof UgandaLocationValue)[] = []) => {
    const next = { ...EMPTY, ...value, ...patch }
    clear.forEach(key => { (next as any)[key] = '' })
    onChange(next)
  }

  const manualLevels: [keyof UgandaLocationValue, string][] = [
    ['district', 'District / City'],
    ['county', 'County / Municipality'],
    ['sub_county', 'Sub-county / Division'],
    ['parish', 'Parish / Ward'],
    ['village', 'Village / Zone'],
  ]

  return (
    <fieldset className="space-y-3 rounded-2xl border border-slate-200 p-4">
      <legend className="px-2 text-sm font-extrabold text-slate-800">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-xs font-bold text-slate-600">
          Country *
          <div className="mt-1">
            <SearchableSelect
              value={country === 'Uganda' ? 'Uganda' : 'Other'}
              disabled={disabled}
              onChange={nextCountry => update({
                country: nextCountry,
                countryOther: '',
                district: '', county: '', sub_county: '', parish: '', village: '',
              })}
              options={[{ value: 'Uganda', label: 'Uganda' }, { value: 'Other', label: 'Other country' }]}
            />
          </div>
        </label>

        {country !== 'Uganda' && (
          <label className="block text-xs font-bold text-slate-600">
            Country name *
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-blue-400"
              value={value.countryOther || ''}
              disabled={disabled}
              onChange={event => update({ country: 'Other', countryOther: event.target.value })}
            />
          </label>
        )}

        {country === 'Uganda' ? (
          <>
            <label className="block text-xs font-bold text-slate-600">District *
              <div className="mt-1">
                <SearchableSelect value={value.district || ''} disabled={disabled} placeholder="Search districts…" onChange={next => update({ district: next }, ['county', 'sub_county', 'parish', 'village'])} options={[{ value: '', label: 'Select district' }, ...(uganda as any).districts.map(([name]: TreeNode) => ({ value: name, label: name }))]} />
              </div>
            </label>
            <label className="block text-xs font-bold text-slate-600">County / Municipality
              <div className="mt-1">
                {countyNodes.length ? (
                  <SearchableSelect value={value.county || ''} disabled={disabled || !value.district} placeholder="Search counties…" onChange={next => update({ county: next }, ['sub_county', 'parish', 'village'])} options={[{ value: '', label: 'Select county' }, ...countyNodes.map(([name]) => ({ value: name, label: name }))]} />
                ) : <input className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm" value="" disabled placeholder="Not applicable for this district / city" />}
              </div>
            </label>
            <label className="block text-xs font-bold text-slate-600">Sub-county / Division *
              <div className="mt-1">
                {subcountyNodes.length ? (
                  <SearchableSelect value={value.sub_county || ''} disabled={disabled || !value.district || (countyNodes.length > 0 && !value.county)} placeholder="Search sub-counties…" onChange={next => update({ sub_county: next }, ['parish', 'village'])} options={[{ value: '', label: 'Select sub-county' }, ...subcountyNodes.map(([name]) => ({ value: name, label: name }))]} />
                ) : (
                  <input className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" value={value.sub_county || ''} disabled={disabled || !value.district || countyNodes.length > 0} placeholder="Enter sub-county (not in source list)" onChange={event => update({ sub_county: event.target.value }, ['parish', 'village'])} />
                )}
              </div>
            </label>
            <label className="block text-xs font-bold text-slate-600">Parish / Ward *
              <div className="mt-1">
                {parishNodes.length ? (
                  <SearchableSelect value={value.parish || ''} disabled={disabled || !value.sub_county} placeholder="Search parishes…" onChange={next => update({ parish: next }, ['village'])} options={[{ value: '', label: 'Select parish' }, ...parishNodes.map(([name]) => ({ value: name, label: name }))]} />
                ) : (
                  <input className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" value={value.parish || ''} disabled={disabled || !value.sub_county} placeholder="Enter parish" onChange={event => update({ parish: event.target.value }, ['village'])} />
                )}
              </div>
            </label>
            <label className="block text-xs font-bold text-slate-600">Village / Zone *
              <div className="mt-1">
                {villageNames.length ? (
                  <SearchableSelect value={value.village || ''} disabled={disabled || !value.parish} placeholder="Search villages…" onChange={next => update({ village: next })} options={[{ value: '', label: 'Select village' }, ...villageNames.map(name => ({ value: name, label: name }))]} />
                ) : (
                  <input className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" value={value.village || ''} disabled={disabled || !value.parish} placeholder="Enter village" onChange={event => update({ village: event.target.value })} />
                )}
              </div>
            </label>
            <p className="sm:col-span-2 lg:col-span-3 text-[11px] leading-5 text-slate-500">{(uganda as any).note} Location data attribution: {(uganda as any).attribution}</p>
          </>
        ) : (
          manualLevels.map(([key, label]) => (
            <label className="block text-xs font-bold text-slate-600" key={key}>
              {label}{key !== 'county' ? ' *' : ''}
              <input className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-blue-400" value={String(value[key] || '')} disabled={disabled} onChange={event => update({ [key]: event.target.value } as Partial<UgandaLocationValue>)} />
            </label>
          ))
        )}

        <label className="block text-xs font-bold text-slate-600 sm:col-span-2 lg:col-span-3">
          Plot, street, landmark or physical address
          <input className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-blue-400" value={value.address_line || ''} disabled={disabled} onChange={event => update({ address_line: event.target.value })} />
        </label>
      </div>
    </fieldset>
  )
}
