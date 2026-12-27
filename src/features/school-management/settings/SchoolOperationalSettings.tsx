import { useCallback, useEffect, useState } from 'react'
import { Check, Globe2, Save, Settings2, ShieldCheck, ChevronDown } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import TenantBrandingSettings from '../../../components/TenantBrandingSettings'

type DomainRecord = { id: string; domain_type: string; hostname: string | null; is_primary: boolean; status: string; verified_at: string | null }
type SectionKey = 'school_profile' | 'academics' | 'finance' | 'attendance' | 'timetable' | 'boarding' | 'transport' | 'staff' | 'modules' | 'ai' | 'notes' | 'website' | 'branding' | 'integrations'
type FieldDef = { path: string; label: string; type?: 'text' | 'number' | 'textarea' | 'list' | 'select'; options?: string[]; hint?: string }

const sectionLabels: Record<SectionKey, string> = {
  school_profile: 'School profile', academics: 'Academics & curriculum', finance: 'Fees & finance',
  attendance: 'Attendance', timetable: 'Timetable', boarding: 'Boarding', transport: 'Transport',
  staff: 'Staff structure', modules: 'Modules & preferences', ai: 'AI assistants', notes: 'Notes',
  website: 'Website', branding: 'Branding & appearance', integrations: 'Integrations',
}
const defaults: Record<string, any> = {
  schema_version: 1, locale: { country_code: 'UG', timezone: 'Africa/Kampala', currency: 'UGX', language: 'en' },
  school_profile: { school_type: '', ownership_type: '', curriculum_profiles: [], levels: [], streams: [], address: '', district: '', phone: '', email: '' },
  academics: { academic_years: [], terms: [], subjects: [], subject_selection: {}, grading: {}, promotion: {}, candidate_assessment_policy: { p7: 'normal', s4: 'normal', s6: 'normal' } },
  finance: { fee_categories: [], fee_structures: [], payment_policies: { currency: 'UGX', payment_frequency: 'per_term' } },
  attendance: { policies: { attendance_unit: 'daily', late_after_minutes: 0, minimum_attendance_percent: 75 }, registers: {} },
  timetable: { periods: [], breaks: [], schedules: [], settings: { school_start: '08:00', school_end: '16:00', period_minutes: 40 } },
  boarding: { enabled: false, settings: { boarding_types: ['Boarding', 'Day'] } },
  transport: { enabled: false, settings: { routes: [], vehicles: [] } },
  staff: { departments: [], positions: [], appointment_policies: {} },
  modules: { enabled: [], disabled: [], preferences: {} }, ai: { assistants: {}, instructions: {}, knowledge_source_ids: [] },
  notes: { categories: [], templates: [], permissions: {}, retention: {} }, website: { branding: {}, theme: {}, publishing: {} },
  integrations: { providers: {}, credential_references: {} },
}
const fields: Partial<Record<SectionKey, FieldDef[]>> = {
  school_profile: [
    { path: 'school_type', label: 'School type', type: 'select', options: ['Nursery & Primary', 'O-Level & A-Level', 'Mixed / Other'] },
    { path: 'ownership_type', label: 'Ownership', type: 'select', options: ['Government', 'Private', 'Community', 'Faith-based', 'Other'] },
    { path: 'address', label: 'Physical address' }, { path: 'district', label: 'District' },
    { path: 'phone', label: 'Official telephone' }, { path: 'email', label: 'Official email' },
    { path: 'levels', label: 'Classes / levels offered', type: 'list', hint: 'One class or level per line. Use the levels this school actually offers.' },
    { path: 'streams', label: 'Streams', type: 'list', hint: 'One stream per line, e.g. East, West, Red, Blue.' },
    { path: 'curriculum_profiles', label: 'Curriculum profiles', type: 'list', hint: 'One curriculum or examination framework per line.' },
  ],
  academics: [
    { path: 'academic_years', label: 'Academic years', type: 'list', hint: 'One year per line, e.g. 2026.' },
    { path: 'terms', label: 'Terms / learning periods', type: 'list', hint: 'One term or period per line. Schools may use different calendars.' },
    { path: 'subjects', label: 'Subjects offered', type: 'list', hint: 'One subject per line. This is the school subject catalogue.' },
    { path: 'subject_selection.selection_start_level', label: 'Subject selection begins', type: 'select', options: ['S3', 'S4'] },
    { path: 'subject_selection.compulsory_subject_count', label: 'Compulsory subjects', type: 'number' },
    { path: 'subject_selection.elective_subject_count', label: 'Electives per learner', type: 'number' },
    { path: 'subject_selection', label: 'Additional subject advisory rules', type: 'textarea', hint: 'Optional JSON object for voting windows, eligibility and advisory workflow. The fields above control the subject counts and starting level.' },
    { path: 'grading', label: 'Grading rules', type: 'textarea' }, { path: 'promotion', label: 'Promotion rules', type: 'textarea' },
    { path: 'candidate_assessment_policy.p7', label: 'P7 · Term Three assessment', type: 'select', options: ['normal', 'mock_only'], hint: 'Choose whether P7 completes normal end-of-term examinations or ends at mocks in Term Three.' },
    { path: 'candidate_assessment_policy.s4', label: 'S4 · Term Three assessment', type: 'select', options: ['normal', 'mock_only'], hint: 'Choose whether S4 completes normal end-of-term examinations or ends at mocks in Term Three.' },
    { path: 'candidate_assessment_policy.s6', label: 'S6 · Term Three assessment', type: 'select', options: ['normal', 'mock_only'], hint: 'Choose whether S6 completes normal end-of-term examinations or ends at mocks in Term Three.' },
  ],
  finance: [
    { path: 'fee_categories', label: 'Fee categories', type: 'list', hint: 'One fee category per line.' },
    { path: 'fee_structures', label: 'Fee structures', type: 'textarea', hint: 'Enter fee structures as JSON. Include class, stream, boarding status and amount where applicable.' },
    { path: 'payment_policies', label: 'Payment policies', type: 'textarea', hint: 'JSON settings for due dates, instalments, discounts and payment rules.' },
  ],
  attendance: [
    { path: 'policies.attendance_unit', label: 'Attendance register frequency', type: 'select', options: ['daily', 'lesson', 'morning_and_afternoon'] },
    { path: 'policies.late_after_minutes', label: 'Mark late after (minutes)', type: 'number' },
    { path: 'policies.minimum_attendance_percent', label: 'Minimum attendance target (%)', type: 'number' },
    { path: 'sessions', label: 'Attendance sessions', type: 'list', hint: 'Use school_day, winter and prep. Boarder-only sessions are hidden when boarding is disabled.' },
    { path: 'registers', label: 'Register configuration', type: 'textarea', hint: 'Optional JSON for register layouts and lock periods.' },
  ],
  timetable: [
    { path: 'settings.school_start', label: 'School day starts' }, { path: 'settings.school_end', label: 'School day ends' },
    { path: 'settings.period_minutes', label: 'Period length (minutes)', type: 'number' },
    { path: 'periods', label: 'Periods', type: 'textarea', hint: 'JSON array of periods with start and end times.' },
    { path: 'breaks', label: 'Breaks and lunch', type: 'textarea', hint: 'JSON array of break intervals.' },
    { path: 'schedules', label: 'Class timetable schedules', type: 'textarea' },
  ],
  boarding: [
    { path: 'enabled', label: 'Does this school offer boarding?', type: 'select', options: ['true', 'false'] },
    { path: 'settings.boarding_types', label: 'Boarding categories', type: 'list' },
    { path: 'settings.policies', label: 'Other boarding arrangements', type: 'textarea', hint: 'JSON for dormitories, routines, supervision and boarding policies.' },
  ],
  transport: [
    { path: 'enabled', label: 'Does this school provide transport?', type: 'select', options: ['true', 'false'] },
    { path: 'settings.routes', label: 'Transport routes', type: 'textarea', hint: 'JSON array of routes and stops.' },
    { path: 'settings.vehicles', label: 'Vehicles', type: 'textarea', hint: 'JSON array of vehicle records. Do not store driver passwords or secrets here.' },
  ],
  staff: [
    { path: 'departments', label: 'Departments', type: 'list' }, { path: 'positions', label: 'Staff positions / designations', type: 'list' },
    { path: 'appointment_policies', label: 'Appointment policies', type: 'textarea', hint: 'JSON rules for who can appoint staff and role restrictions.' },
  ],
}
Object.assign(fields, {
  modules: [
    { path: 'enabled', label: 'Enabled modules', type: 'list', hint: 'One module identifier per line.' },
    { path: 'disabled', label: 'Disabled modules', type: 'list' },
    { path: 'preferences', label: 'Module preferences', type: 'textarea', hint: 'JSON object for school-specific module behaviour.' },
  ],
  ai: [
    { path: 'assistants', label: 'AI assistant availability', type: 'textarea', hint: 'JSON object to enable or disable the available school assistants.' },
    { path: 'instructions', label: 'School-specific AI instructions', type: 'textarea', hint: 'JSON object of instructions by assistant. Do not put passwords or private learner records here.' },
    { path: 'knowledge_source_ids', label: 'Connected knowledge source IDs', type: 'list', hint: 'Use tenant-scoped source IDs only; documents stay in secure storage.' },
  ],
  notes: [
    { path: 'categories', label: 'Note categories', type: 'list' },
    { path: 'templates', label: 'Note templates', type: 'textarea', hint: 'JSON array of reusable note templates.' },
    { path: 'permissions', label: 'Note permissions', type: 'textarea', hint: 'JSON rules for who can view, create and edit each note category.' },
    { path: 'retention', label: 'Retention rules', type: 'textarea', hint: 'JSON retention and archival policy.' },
  ],
  website: [
    { path: 'branding', label: 'Website branding', type: 'textarea', hint: 'JSON for school logo references, colours and identity.' },
    { path: 'theme', label: 'Website theme', type: 'textarea', hint: 'JSON for layout and theme preferences.' },
    { path: 'publishing.public_enabled', label: 'Public website visibility', type: 'select', options: ['true', 'false'], hint: 'Turn off public visitor access without deleting pages or their published snapshots. Private preview remains available to authorised users.' },
    { path: 'publishing', label: 'Additional publishing preferences', type: 'textarea', hint: 'JSON for future publishing and approval preferences. Do not assume approval rules are active unless a workflow is provided.' },
  ],
  integrations: [
    { path: 'providers', label: 'Connected service providers', type: 'textarea', hint: 'JSON list of enabled provider names and non-secret configuration.' },
    { path: 'credential_references', label: 'Secure credential references', type: 'textarea', hint: 'Store secret-manager reference names only. Never paste API keys, passwords or tokens.' },
  ],
})
const getPath = (obj: any, path: string) => path.split('.').reduce((v, k) => v?.[k], obj)
const setPath = (obj: any, path: string, value: any) => {
  const copy = structuredClone(obj ?? {})
  const keys = path.split('.'); let cursor = copy
  keys.slice(0, -1).forEach(key => { cursor[key] = cursor[key] && typeof cursor[key] === 'object' ? cursor[key] : {}; cursor = cursor[key] })
  cursor[keys[keys.length - 1]] = value
  return copy
}
const pretty = (value: unknown) => JSON.stringify(value ?? {}, null, 2)
const toLines = (value: unknown) => Array.isArray(value) ? value.join('\n') : ''
const parseJson = (value: string, label: string) => { try { return JSON.parse(value) } catch { throw new Error(label + ' must contain valid JSON.') } }

export default function SchoolOperationalSettings({ schoolId, schoolName, schoolSlug, primaryColor }: { schoolId: string; schoolName: string; schoolSlug: string; primaryColor: string }) {
  const [settings, setSettings] = useState<Record<string, any>>(defaults)
  const [domains, setDomains] = useState<DomainRecord[]>([])
  const [active, setActive] = useState<SectionKey>('school_profile')
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false)
  const [error, setError] = useState(''); const [notice, setNotice] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const load = useCallback(async () => {
    setLoading(true); setError('')
    const [s, d] = await Promise.all([
      supabase.from('school_operational_settings').select('schema_version,settings,updated_at').eq('school_id', schoolId).maybeSingle(),
      supabase.from('school_domains').select('id,domain_type,hostname,is_primary,status,verified_at').eq('school_id', schoolId).order('is_primary', { ascending: false }),
    ])
    if (s.error) setError(s.error.message); else { const saved=s.data?.settings||{}; setSettings({ ...defaults, ...saved, academics: { ...defaults.academics, ...(saved.academics||{}), candidate_assessment_policy: { ...defaults.academics.candidate_assessment_policy, ...(saved.academics?.candidate_assessment_policy||{}) } } }) }
    if (d.error) setError(v => v ? v + ' · ' + d.error.message : d.error.message); else setDomains((d.data || []) as DomainRecord[])
    setLoading(false)
  }, [schoolId])
  useEffect(() => { void load() }, [load])

  function change(path: string, value: any) {
    setSettings(current => ({ ...current, [active]: setPath(current[active], path, value) }))
    // A nested field edit invalidates any cached full-object JSON draft for this section.
    // Otherwise an older advanced/root JSON draft could overwrite the newer field value.
    setDrafts(current => {
      const next = { ...current }
      Object.keys(next).forEach(key => {
        if (key === 'advanced:' + active || key.startsWith(active + ':')) delete next[key]
      })
      return next
    })
  }
  function fieldValue(field: FieldDef) { return getPath(settings[active] || {}, field.path) }
  function fieldChange(field: FieldDef, raw: string) {
    if (field.type === 'list') change(field.path, raw.split('\n').map(v => v.trim()).filter(Boolean))
    else if (field.type === 'number') change(field.path, raw === '' ? null : Number(raw))
    else if (field.type === 'textarea') change(field.path, parseJson(raw || (field.path === 'payment_policies' ? '{}' : '[]'), field.label))
    else if (field.type === 'select' && field.options?.includes('true') && field.options?.includes('false')) change(field.path, raw === 'true')
    else change(field.path, raw)
  }
  async function save() {
    setSaving(true); setError(''); setNotice('')
    try {
      const { error: saveError } = await supabase.from('school_operational_settings').upsert({
        school_id: schoolId, schema_version: 1, settings, updated_at: new Date().toISOString(),
      }, { onConflict: 'school_id' })
      if (saveError) throw saveError
      const { data, error: syncError } = await supabase.functions.invoke('provision-school-github', { body: { school_id: schoolId } })
      if (syncError || !data?.success) setNotice('Settings saved for ' + schoolName + ' in Supabase. GitHub folder sync needs attention: ' + (syncError?.message || data?.error || 'Please check the repository connection.'))
      else setNotice('Settings saved and this school’s operational folder synchronised (' + data.files_written + ' files).')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save settings.') }
    finally { setSaving(false) }
  }
  if (loading) return <section className="rounded-3xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading this school's operational settings…</section>

  const sectionFields = fields[active] || []
  return <div className="space-y-5">
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ backgroundColor: primaryColor + '18', color: primaryColor }}><Settings2 size={23}/></span>
          <div><h2 className="text-lg font-extrabold text-slate-900">School operational settings</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">Set up {schoolName} independently. These choices do not change another school’s workspace.</p></div>
        </div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"><ShieldCheck size={14}/> Tenant-specific</span>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        {[['country_code','Country code','UG'],['timezone','Time zone','Africa/Kampala'],['currency','Currency','UGX'],['language','Language','en']].map(([key,label,fallback])=><label key={key} className="text-xs font-bold text-slate-600">{label}<input value={settings.locale?.[key] ?? fallback} onChange={e=>setSettings(v=>({...v,locale:{...v.locale,[key]:e.target.value}}))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"/></label>)}
      </div><p className="mt-3 text-xs leading-5 text-slate-500">These are editable starting defaults, not imposed curriculum, fee or timetable rules.</p>
    </section>
    <section className="grid gap-5 xl:grid-cols-[245px_1fr]">
      <nav className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm"><p className="px-3 py-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-slate-400">Configuration areas</p>
        {(Object.keys(sectionLabels) as SectionKey[]).map(key=><button key={key} onClick={()=>setActive(key)} className={`mb-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${active===key?'text-white shadow-sm':'text-slate-600 hover:bg-slate-50'}`} style={active===key?{backgroundColor:primaryColor}:undefined}>{sectionLabels[key]}{active===key&&<Check size={15}/>}</button>)}
      </nav>
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5"><h3 className="text-base font-extrabold text-slate-900">{sectionLabels[active]}</h3><p className="mt-1 text-sm leading-6 text-slate-500">Complete the fields that apply to this school. Leave optional fields blank when they are not relevant.</p></div>
        {active === 'branding' ? <TenantBrandingSettings tenantType="school" tenantId={schoolId} tenantName={schoolName} userRole="" /> : sectionFields.length ? <div className="grid gap-4 sm:grid-cols-2">
          {sectionFields.map(field => {
            const value = fieldValue(field)
            const wide = field.type === 'textarea' || field.type === 'list'
            const display = field.type === 'list' ? toLines(value) : field.type === 'textarea' ? pretty(value) : field.path === 'enabled' ? String(value ?? false) : value ?? ''
            return <label key={field.path} className={`block text-xs font-bold text-slate-700 ${wide?'sm:col-span-2':''}`}>{field.label}
              {field.type === 'select' ? <select value={String(display)} onChange={e=>fieldChange(field,e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium">{(field.options || []).map(o=><option key={o} value={o}>{o === 'true' ? 'Yes' : o === 'false' ? 'No' : o.replaceAll('_',' ')}</option>)}</select>
              : field.type === 'textarea' || field.type === 'list' ? <textarea rows={field.type==='list'?5:7} value={field.type==='list'?display:(drafts[active+':'+field.path] ?? display)} onChange={e=>{if(field.type==='list') fieldChange(field,e.target.value); else setDrafts(v=>({...v,[active+':'+field.path]:e.target.value}))}} onBlur={e=>{if(field.type==='textarea'){try{fieldChange(field,e.target.value);setDrafts(v=>{const n={...v};delete n[active+':'+field.path];return n});setError('')}catch(err){setError(err instanceof Error?err.message:'Invalid JSON')}}}} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 font-mono text-xs leading-5 text-slate-800 outline-none focus:border-blue-500"/>
              : <input type={field.type==='number'?'number':'text'} min={field.type==='number'?0:undefined} value={display} onChange={e=>fieldChange(field,e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium outline-none focus:border-blue-500"/>}
              {field.hint&&<span className="mt-1 block text-[11px] font-normal leading-5 text-slate-500">{field.hint}</span>}
            </label>
          })}
        </div> : <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">This area uses advanced configuration. Expand the editor below to configure it.</p>}
        {active !== 'branding' && <details className="mt-6 rounded-2xl border border-slate-200 p-4"><summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-slate-700"><span className="flex items-center gap-2"><ChevronDown size={16}/> Advanced JSON editor</span><span className="text-xs font-medium text-slate-400">For detailed rules</span></summary>
          <p className="my-3 text-xs leading-5 text-slate-500">Advanced users can edit the full configuration object. Use valid JSON. This editor reflects the structured fields above.</p>
          <textarea spellCheck={false} value={drafts['advanced:'+active] ?? pretty(settings[active] || {})} onChange={e=>setDrafts(v=>({...v,['advanced:'+active]:e.target.value}))} onBlur={e=>{try{setSettings(v=>({...v,[active]:JSON.parse(e.target.value)}));setDrafts(v=>{const n={...v};Object.keys(n).forEach(key=>{if(key==='advanced:'+active||key.startsWith(active+':'))delete n[key]});return n});setError('')}catch{setError('The advanced editor currently contains invalid JSON. Correct it before saving.')}}} rows={18} className="w-full rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-6 text-emerald-100 outline-none focus:border-blue-500"/>
        </details>}
      </section>
    </section>
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-3"><Globe2 size={21} style={{color:primaryColor}}/><div><h3 className="font-extrabold text-slate-900">School website domains</h3><p className="text-xs text-slate-500">Domain names remain linked to this school tenant.</p></div></div>
      <div className="mt-4 space-y-2">{domains.length ? domains.map(d=><div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3"><div className="min-w-0"><p className="break-all text-sm font-bold text-slate-800">{d.hostname || 'Generated school address'}</p><p className="mt-1 text-[11px] text-slate-500">{d.domain_type.replaceAll('_',' ')} · {d.is_primary?'Primary':'Additional'} · {d.verified_at?'Verified':'Verification pending'}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${d.status==='active'?'bg-emerald-100 text-emerald-700':'bg-amber-100 text-amber-700'}`}>{d.status.replaceAll('_',' ')}</span></div>) : <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">No domain records are registered yet. Your generated Grobaltech school address remains available.</p>}</div>
      <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-xs leading-5 text-blue-900"><strong>Custom domain hosting:</strong> Your school may use a domain it owns while Grobaltech hosts the website. Domain onboarding, DNS and TLS activation remain a controlled hosting operation.</div>
      <p className="mt-3 break-all text-xs text-slate-500">School workspace: {window.location.origin}/features/schools/{schoolSlug}</p>
    </section>
    {error&&<div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div>}
    {notice&&<div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">{notice}</div>}
    {active !== 'branding' && <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-400">Only authorised school leadership can save these settings.</p><button type="button" onClick={()=>void save()} disabled={saving||!!error} className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-sm transition disabled:opacity-50" style={{backgroundColor:primaryColor}}><Save size={16}/>{saving?'Saving…':'Save school settings'}</button></div>}
  </div>
}
