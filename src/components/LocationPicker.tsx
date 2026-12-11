import { useEffect, useMemo, useState } from 'react'
import { Loader2, MapPin } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Unit = { id: string; name: string; slug?: string; parent_id?: string; level?: string }
export type UgandaLocationValue = {
  country: string
  district: string
  county: string
  sub_county: string
  parish: string
  village: string
  district_id?: string
  county_id?: string
  sub_county_id?: string
  parish_id?: string
  village_id?: string
  address_line: string
}
type Props = { title: string; value: UgandaLocationValue; onChange: (value: UgandaLocationValue) => void }

const API = ''
const EMPTY: UgandaLocationValue = { country: 'Uganda', district: '', county: '', sub_county: '', parish: '', village: '', address_line: '' }

async function readUnits(url: string): Promise<Unit[]> {
  const { data, error } = await supabase.functions.invoke('uganda-location-data', { body: { path: url } })
  if (error) throw new Error('Unable to load Uganda administrative locations. ' + error.message)
  const body = data
  const rows = Array.isArray(body) ? body : body?.items || body?.data || body?.results || body?.units || []
  return rows.map((row: any) => ({ id: String(row.id ?? row.village_id ?? row.name ?? row.village), name: String(row.name ?? row.village), slug: row.slug, parent_id: row.parent_id, level: row.level }))
}

function SearchSelect({ label, value, options, disabled, loading, onChange, placeholder = 'Search or select…' }: {
  label: string; value: string; options: Unit[]; disabled?: boolean; loading?: boolean; onChange: (unit: Unit | null) => void; placeholder?: string
}) {
  const [query, setQuery] = useState('')
  const selected = options.find(item => item.name === value)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? options.filter(item => item.name.toLowerCase().includes(q)).slice(0, 100) : options.slice(0, 100)
  }, [options, query])
  useEffect(() => { setQuery('') }, [value])
  return <label className="block text-xs font-bold text-slate-600">{label}
    <div className="relative mt-1">
      <input list={undefined} disabled={disabled || loading} value={query || selected?.name || ''} onChange={event => {
        const next = event.target.value
        setQuery(next)
        if (!next) onChange(null)
        else {
          const exact = options.find(item => item.name.toLowerCase() === next.trim().toLowerCase())
          if (exact) onChange(exact)
        }
      }} onBlur={() => {
        if (!query.trim()) return
        const exact = options.find(item => item.name.toLowerCase() === query.trim().toLowerCase())
        if (exact) onChange(exact)
        else setQuery(selected?.name || '')
      }} placeholder={loading ? 'Loading locations…' : placeholder}
      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 pr-9 text-sm font-normal text-slate-800 outline-none focus:border-blue-400 disabled:bg-slate-50" />
      {loading ? <Loader2 className="absolute right-3 top-3 animate-spin text-slate-400" size={15}/> : <span className="pointer-events-none absolute right-3 top-3 text-slate-400">⌄</span>}
      {query && <div className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
        {filtered.map(item => <button type="button" key={item.id} onMouseDown={event => event.preventDefault()} onClick={() => { onChange(item); setQuery('') }} className="block w-full rounded-lg px-3 py-2 text-left text-sm font-normal hover:bg-blue-50">{item.name}</button>)}
        {!filtered.length && <p className="px-3 py-2 text-xs font-normal text-slate-500">No matching location. Check the spelling or choose a parent location first.</p>}
      </div>}
    </div>
  </label>
}

export default function LocationPicker({ title, value, onChange }: Props) {
  const [districts, setDistricts] = useState<Unit[]>([])
  const [counties, setCounties] = useState<Unit[]>([])
  const [subCounties, setSubCounties] = useState<Unit[]>([])
  const [parishes, setParishes] = useState<Unit[]>([])
  const [villages, setVillages] = useState<Unit[]>([])
  const [loading, setLoading] = useState({ districts: false, counties: false, subCounties: false, parishes: false, villages: false })
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(s => ({ ...s, districts: true }))
    Promise.all([readUnits(API + '/api/districts'), readUnits(API + '/api/cities')]).then(([districtRows, cityRows]) => { if (active) setDistricts([...districtRows, ...cityRows].sort((a, b) => a.name.localeCompare(b.name))) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(s => ({ ...s, districts: false })) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!value.district_id) { setCounties([]); return }
    let active = true
    const district = districts.find(x => x.id === value.district_id)
    if (!district) return
    if (district.id.startsWith('city:')) { setCounties([]); setLoading(s => ({ ...s, counties: false })); return }
    setLoading(s => ({ ...s, counties: true }))
    readUnits(API + '/api/districts/' + encodeURIComponent(district.slug || district.id.split(':').pop() || '') + '/counties')
      .then(rows => { if (active) setCounties(rows) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(s => ({ ...s, counties: false })) })
    return () => { active = false }
  }, [value.district_id, districts])

  useEffect(() => {
    if (loading.counties) return
    if (!value.county_id) {
      if (!value.district_id || counties.length > 0) { setSubCounties([]); return }
      let active = true
      setLoading(s => ({ ...s, subCounties: true }))
      readUnits(API + '/api/units?level=subcounty&districtId=' + encodeURIComponent(value.district_id) + '&pageSize=500')
        .then(rows => { if (active) setSubCounties(rows) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(s => ({ ...s, subCounties: false })) })
      return () => { active = false }
    }
    let active = true
    const county = counties.find(x => x.id === value.county_id)
    if (!county) return
    setLoading(s => ({ ...s, subCounties: true }))
    readUnits(API + '/api/counties/' + encodeURIComponent(county.slug || county.id.split(':').pop() || '') + '/subcounties')
      .then(rows => { if (active) setSubCounties(rows) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(s => ({ ...s, subCounties: false })) })
    return () => { active = false }
  }, [value.county_id, value.district_id, counties, loading.counties])

  useEffect(() => {
    if (!value.sub_county_id) { setParishes([]); return }
    let active = true
    const subcounty = subCounties.find(x => x.id === value.sub_county_id)
    if (!subcounty) return
    setLoading(s => ({ ...s, parishes: true }))
    readUnits(API + '/api/subcounties/' + encodeURIComponent(subcounty.slug || subcounty.id.split(':').pop() || '') + '/parishes')
      .then(rows => { if (active) setParishes(rows) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(s => ({ ...s, parishes: false })) })
    return () => { active = false }
  }, [value.sub_county_id, subCounties])

  useEffect(() => {
    if (!value.parish_id) { setVillages([]); return }
    let active = true
    setLoading(s => ({ ...s, villages: true }))
    readUnits(API + '/api/units?level=village&parishId=' + encodeURIComponent(value.parish_id) + '&pageSize=500')
      .then(rows => { if (active) setVillages(rows) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(s => ({ ...s, villages: false })) })
    return () => { active = false }
  }, [value.parish_id])

  const update = (patch: Partial<UgandaLocationValue>) => onChange({ ...EMPTY, ...value, ...patch })
  const chooseDistrict = (unit: Unit | null) => update({ district: unit?.name || '', district_id: unit?.id, county: '', county_id: undefined, sub_county: '', sub_county_id: undefined, parish: '', parish_id: undefined, village: '', village_id: undefined })
  const chooseCounty = (unit: Unit | null) => update({ county: unit?.name || '', county_id: unit?.id, sub_county: '', sub_county_id: undefined, parish: '', parish_id: undefined, village: '', village_id: undefined })
  const chooseSubCounty = (unit: Unit | null) => update({ sub_county: unit?.name || '', sub_county_id: unit?.id, parish: '', parish_id: undefined, village: '', village_id: undefined })
  const chooseParish = (unit: Unit | null) => update({ parish: unit?.name || '', parish_id: unit?.id, village: '', village_id: undefined })
  const chooseVillage = (unit: Unit | null) => update({ village: unit?.name || '', village_id: unit?.id })

  return <fieldset className="space-y-3 rounded-2xl border border-slate-200 p-4">
    <legend className="px-2 text-sm font-extrabold text-slate-800">{title}</legend>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <label className="block text-xs font-bold text-slate-600">Country
        <input readOnly value="Uganda" className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-700" />
      </label>
      <SearchSelect label="District / City" value={value.district} options={districts} loading={loading.districts} onChange={chooseDistrict} />
      <SearchSelect label="County / Municipality (where applicable)" value={value.county} options={counties} disabled={!value.district_id || (!loading.counties && counties.length === 0)} loading={loading.counties} onChange={chooseCounty} placeholder={counties.length === 0 && value.district_id ? "No county tier — select division below" : "Search or select…"} />
      <SearchSelect label="Sub-county / Division" value={value.sub_county} options={subCounties} disabled={!value.district_id || (!value.county_id && (loading.counties || counties.length > 0))} loading={loading.subCounties} onChange={chooseSubCounty} />
      <SearchSelect label="Parish / Ward" value={value.parish} options={parishes} disabled={!value.sub_county_id} loading={loading.parishes} onChange={chooseParish} />
      <SearchSelect label="Village / Cell" value={value.village} options={villages} disabled={!value.parish_id} loading={loading.villages} onChange={chooseVillage} />
      <label className="block text-xs font-bold text-slate-600 sm:col-span-2 lg:col-span-3">Plot, street, landmark or physical address
        <input className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-blue-400" value={value.address_line || ''} onChange={e => update({ address_line: e.target.value })} placeholder="Optional additional directions or landmark" />
      </label>
    </div>
    {error && <p role="alert" className="text-xs text-red-600">{error} Please retry after checking your connection.</p>}
    <p className="flex items-center gap-1 text-[11px] text-slate-400"><MapPin size={12}/> Uganda administrative data from the uganda-locale project, compiling UBOS and Electoral Commission records · CC BY 4.0</p>
  </fieldset>
}
