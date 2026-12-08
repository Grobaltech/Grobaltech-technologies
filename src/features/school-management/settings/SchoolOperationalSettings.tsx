import { useCallback, useEffect, useState } from 'react'
import { Check, Globe2, Save, Settings2, ShieldCheck } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type DomainRecord = {
  id: string
  domain_type: string
  hostname: string | null
  is_primary: boolean
  status: string
  verified_at: string | null
}

type SectionKey = 'school_profile' | 'academics' | 'finance' | 'attendance' | 'timetable' | 'boarding' | 'transport' | 'staff' | 'modules' | 'ai' | 'notes' | 'website' | 'integrations'

const sectionLabels: Record<SectionKey, string> = {
  school_profile: 'School profile',
  academics: 'Academics & curriculum',
  finance: 'Fees & finance',
  attendance: 'Attendance',
  timetable: 'Timetable',
  boarding: 'Boarding',
  transport: 'Transport',
  staff: 'Staff structure',
  modules: 'Modules & preferences',
  ai: 'AI assistants',
  notes: 'Notes',
  website: 'Website',
  integrations: 'Integrations',
}

const defaultSettings: Record<string, any> = {
  schema_version: 1,
  locale: { country_code: 'UG', timezone: 'Africa/Kampala', currency: 'UGX', language: 'en' },
  school_profile: { school_type: null, ownership_type: null, curriculum_profiles: [], levels: [], streams: [] },
  academics: { academic_years: [], terms: [], subjects: [], subject_selection: {}, grading: {}, promotion: {} },
  finance: { fee_categories: [], fee_structures: [], payment_policies: {} },
  attendance: { policies: {}, registers: {} },
  timetable: { periods: [], breaks: [], schedules: [] },
  boarding: { enabled: null, settings: {} },
  transport: { enabled: null, settings: {} },
  staff: { departments: [], positions: [], appointment_policies: {} },
  modules: { enabled: [], disabled: [], preferences: {} },
  ai: { assistants: {}, instructions: {}, knowledge_source_ids: [] },
  notes: { categories: [], templates: [], permissions: {}, retention: {} },
  website: { branding: {}, theme: {}, publishing: {} },
  integrations: { providers: {}, credential_references: {} },
}

const jsonText = (value: unknown) => JSON.stringify(value ?? {}, null, 2)

export default function SchoolOperationalSettings({ schoolId, schoolName, schoolSlug, primaryColor }: {
  schoolId: string
  schoolName: string
  schoolSlug: string
  primaryColor: string
}) {
  const [settings, setSettings] = useState<Record<string, any>>(defaultSettings)
  const [editors, setEditors] = useState<Record<SectionKey, string>>(() =>
    Object.fromEntries(Object.keys(sectionLabels).map(key => [key, jsonText(defaultSettings[key])])) as Record<SectionKey, string>
  )
  const [domains, setDomains] = useState<DomainRecord[]>([])
  const [activeSection, setActiveSection] = useState<SectionKey>('school_profile')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const [settingsResult, domainsResult] = await Promise.all([
      supabase.from('school_operational_settings').select('schema_version,settings,updated_at').eq('school_id', schoolId).maybeSingle(),
      supabase.from('school_domains').select('id,domain_type,hostname,is_primary,status,verified_at').eq('school_id', schoolId).order('is_primary', { ascending: false }),
    ])
    if (settingsResult.error) setError(settingsResult.error.message)
    else {
      const loaded = { ...defaultSettings, ...(settingsResult.data?.settings || {}) }
      setSettings(loaded)
      setEditors(Object.fromEntries(Object.keys(sectionLabels).map(key => [key, jsonText(loaded[key])])) as Record<SectionKey, string>)
    }
    if (domainsResult.error) setError(current => current ? current + ' · ' + domainsResult.error.message : domainsResult.error.message)
    else setDomains((domainsResult.data || []) as DomainRecord[])
    setLoading(false)
  }, [schoolId])

  useEffect(() => { void load() }, [load])

  function updateLocale(field: string, value: string) {
    setSettings(current => ({ ...current, locale: { ...(current.locale || {}), [field]: value } }))
  }

  async function save() {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const next = { ...settings }
      for (const key of Object.keys(sectionLabels) as SectionKey[]) {
        try {
          next[key] = JSON.parse(editors[key])
        } catch {
          setActiveSection(key)
          throw new Error('The ' + sectionLabels[key] + ' editor contains invalid JSON. Correct it before saving.')
        }
      }
      const { error: saveError } = await supabase.from('school_operational_settings').upsert({
        school_id: schoolId,
        schema_version: 1,
        settings: next,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'school_id' })
      if (saveError) throw saveError
      setSettings(next)
      const { data: syncData, error: syncError } = await supabase.functions.invoke('provision-school-github', {
        body: { school_id: schoolId },
      })
      if (syncError || !syncData?.success) {
        setNotice('Your live settings have been saved in Supabase for ' + schoolName + '. The GitHub operational-folder snapshot could not be updated: ' + (syncError?.message || syncData?.error || 'Please ask Grobaltech to check the repository connection.'))
      } else {
        setNotice('Your school settings have been saved, and the operational folder was synchronised (' + syncData.files_written + ' files).')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save school settings.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <section className="rounded-3xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading this school's operational settings…</section>

  return <div className="space-y-5">
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ backgroundColor: primaryColor + '18', color: primaryColor }}><Settings2 size={23}/></span>
          <div><h2 className="text-lg font-extrabold text-slate-900">School operational settings</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">Configure this institution's own academic, financial, staffing, AI, notes, website and operational preferences. These settings do not change another school's workspace.</p></div>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"><ShieldCheck size={14}/> Tenant-specific</span>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-bold text-slate-600">Country code<input value={settings.locale?.country_code || 'UG'} onChange={e=>updateLocale('country_code',e.target.value.toUpperCase())} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"/></label>
        <label className="text-xs font-bold text-slate-600">Time zone<input value={settings.locale?.timezone || 'Africa/Kampala'} onChange={e=>updateLocale('timezone',e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"/></label>
        <label className="text-xs font-bold text-slate-600">Currency<input value={settings.locale?.currency || 'UGX'} onChange={e=>updateLocale('currency',e.target.value.toUpperCase())} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium"/></label>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">Uganda defaults are pre-filled, but can be changed where a school's approved operations require it. These are locale defaults, not national curriculum or fee rules.</p>
    </section>

    <section className="grid gap-5 xl:grid-cols-[245px_1fr]">
      <nav className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm">
        <p className="px-3 py-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-slate-400">Configuration areas</p>
        {(Object.keys(sectionLabels) as SectionKey[]).map(key=><button key={key} onClick={()=>setActiveSection(key)} className={`mb-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${activeSection===key?'text-white shadow-sm':'text-slate-600 hover:bg-slate-50'}`} style={activeSection===key?{backgroundColor:primaryColor}:undefined}>{sectionLabels[key]}{activeSection===key&&<Check size={15}/>}</button>)}
      </nav>
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="text-base font-extrabold text-slate-900">{sectionLabels[activeSection]}</h3>
        <p className="mt-1 text-sm leading-6 text-slate-500">Edit this school's configuration as JSON. Lists and rules can differ from other schools. Keep private learner/staff records and secret keys in their dedicated secure modules, not here.</p>
        <textarea spellCheck={false} value={editors[activeSection]} onChange={e=>setEditors(current=>({...current,[activeSection]:e.target.value}))} rows={22} className="mt-4 w-full rounded-2xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-6 text-emerald-100 outline-none focus:border-blue-500"/>
        <p className="mt-2 text-[11px] text-slate-400">Valid JSON is required. Existing fields are preserved when you edit other configuration areas.</p>
      </section>
    </section>

    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-3"><Globe2 size={21} style={{color:primaryColor}}/><div><h3 className="font-extrabold text-slate-900">School website domains</h3><p className="text-xs text-slate-500">Domain names are linked to this same school tenant.</p></div></div>
      <div className="mt-4 space-y-2">
        {domains.length ? domains.map(domain=><div key={domain.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3"><div className="min-w-0"><p className="break-all text-sm font-bold text-slate-800">{domain.hostname || 'Generated school address'}</p><p className="mt-1 text-[11px] text-slate-500">{domain.domain_type.replaceAll('_',' ')} · {domain.is_primary?'Primary':'Additional'} · {domain.verified_at?'Verified':'Verification pending'}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${domain.status==='active'?'bg-emerald-100 text-emerald-700':'bg-amber-100 text-amber-700'}`}>{domain.status.replaceAll('_',' ')}</span></div>) : <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">No domain records are registered yet. Your generated Grobaltech school address remains available.</p>}
      </div>
      <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-xs leading-5 text-blue-900"><strong>Custom domain hosting:</strong> Your school may use a domain it owns while Grobaltech hosts the website. Ask Grobaltech to onboard the domain and configure DNS and TLS. We will attach it to this school tenant rather than create another school or duplicate its data.</div>
      <p className="mt-3 break-all text-xs text-slate-500">School workspace: {window.location.origin}/school/{schoolSlug}</p>
    </section>

    {error&&<div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div>}
    {notice&&<div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">{notice}</div>}
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-400">Only authorised school leadership can save these settings.</p><button type="button" onClick={()=>void save()} disabled={saving} className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-sm transition disabled:opacity-50" style={{backgroundColor:primaryColor}}><Save size={16}/>{saving?'Saving…':'Save school settings'}</button></div>
  </div>
}
