import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Clock3, RefreshCw, X, GraduationCap, Share2, CircleDollarSign, HeartPulse, Store } from 'lucide-react'
import { supabase } from '../lib/supabase'

type FeatureKey = 'school' | 'social' | 'lending' | 'hospital' | 'business'
type ApplicationRow = Record<string, any>
type FeatureTab = { key: FeatureKey; label: string; table?: string; central?: boolean; Icon: typeof GraduationCap }
const tabs: FeatureTab[] = [
  { key: 'school', label: 'School Management System', table: 'school_applications', Icon: GraduationCap },
  { key: 'business', label: 'Business Suite', central: true, Icon: Store },
  { key: 'lending', label: 'Money Lending', table: 'lending_applications', Icon: CircleDollarSign },
  { key: 'social', label: 'Social Publisher', table: 'social_applications', Icon: Share2 },
  { key: 'hospital', label: 'Hospital Management System', table: 'hospital_applications', Icon: HeartPulse },
]
const statusLabel = (value: string) => value.replaceAll('_', ' ')

export default function PlatformApprovals() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedFeature = searchParams.get('feature')
  const initialFeature = tabs.some(tab => tab.key === requestedFeature) ? requestedFeature as FeatureKey : 'school'
  const [active, setActive] = useState<FeatureKey>(initialFeature)
  const [rows, setRows] = useState<ApplicationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [notes, setNotes] = useState<Record<string,string>>({})

  const load = useCallback(async () => {
    setLoading(true); setError('')
    const selected = tabs.find(tab => tab.key === active)!
    let query: any
    if (selected.central) {
      query = supabase.from('grobaltech_applications').select('*').eq('feature_key', 'business_suite').order('created_at', { ascending: false })
    } else {
      query = supabase.from(selected.table!).select('*').order('created_at', { ascending: false })
    }
    const { data, error } = await query
    if (error) setError(error.message)
    else setRows(data || [])
    setLoading(false)
  }, [active])

  useEffect(() => { void load() }, [load])
  useEffect(() => {
    const requested = searchParams.get('feature')
    if (tabs.some(tab => tab.key === requested) && requested !== active) setActive(requested as FeatureKey)
  }, [searchParams, active])

  function selectFeature(feature: FeatureKey) {
    setActive(feature)
    setSearchParams({ feature }, { replace: true })
  }

  async function provisionCentral(applicationId: string) {
    const { data, error } = await supabase.functions.invoke('provision-company-github', { body: { application_id: applicationId } })
    if (error || data?.error) setNotice('Application approved, but workspace provisioning needs attention: ' + (data?.error || error?.message || 'Unknown error'))
    else setNotice('Application approved and workspace provisioned: ' + (data.path || 'GitHub folder') + (data.access_url ? ' · ' + data.access_url : ''))
  }

  async function provisionFromSource(sourceTable: string, row: ApplicationRow) {
    const { data: application, error: lookupError } = await supabase.from('grobaltech_applications')
      .select('id,status').eq('source_table', sourceTable).eq('source_record_id', String(row.id)).maybeSingle()
    if (lookupError || !application) {
      setNotice('Application decision was saved, but its central Grobaltech record was not found. Refresh and retry provisioning.')
      return
    }
    if (application.status !== 'approved') {
      setNotice('Application decision was saved. Central application status is still synchronising; refresh and retry provisioning shortly.')
      return
    }
    await provisionCentral(application.id)
  }

  async function decide(row: ApplicationRow, decision: 'approved'|'rejected') {
    setBusy(String(row.id)); setError(''); setNotice('')
    let failure: string | null = null
    if (active === 'school') {
      if (decision === 'approved') {
        const { data: schoolId, error: actionError } = await supabase.rpc('approve_school_application', { p_application_id: row.id })
        failure = actionError?.message || null
        if (!failure) {
          const { data: provision, error: provisionError } = await supabase.functions.invoke('provision-school-github', { body: { school_id: schoolId } })
          if (provisionError || provision?.error) setNotice('School approved and tenant created. Website folder provisioning needs attention: ' + (provision?.error || provisionError?.message || 'Unknown error'))
          else setNotice('School application approved. School website folder: ' + (provision?.path || 'provisioned'))
          await provisionFromSource('school_applications', row)
        }
      } else {
        const { error: actionError } = await supabase.rpc('reject_school_application', { p_application_id: row.id, p_reason: notes[row.id] || 'Please contact Grobaltech for further information.' })
        failure = actionError?.message || null
      }
    } else if (active === 'lending') {
      if (decision === 'approved') {
        const { error } = await supabase.rpc('approve_lending_application', { p_application_id: row.id })
        failure = error?.message || null
        if (!failure) await provisionFromSource('lending_applications', row)
      } else {
        const { data: auth } = await supabase.auth.getUser()
        const { error } = await supabase.from('lending_applications').update({
          status: 'rejected', review_notes: notes[row.id] || null, reviewed_by: auth.user?.id, reviewed_at: new Date().toISOString(),
        }).eq('id', row.id)
        failure = error?.message || null
      }
    } else if (active === 'hospital') {
      const { error } = await supabase.rpc('review_hospital_application', { p_application_id: row.id, p_decision: decision, p_review_notes: notes[row.id] || null })
      failure = error?.message || null
      if (!failure && decision === 'approved') await provisionFromSource('hospital_applications', row)
    } else if (active === 'business') {
      const { data: auth } = await supabase.auth.getUser()
      const { error } = await supabase.from('grobaltech_applications').update({
        status: decision, details: { ...(row.details || {}), review_notes: notes[row.id] || null, reviewed_by: auth.user?.id || null, reviewed_at: new Date().toISOString() }, updated_at: new Date().toISOString(),
      }).eq('id', row.id)
      failure = error?.message || null
      if (!failure && decision === 'approved') await provisionCentral(row.id)
    } else {
      const { data: auth } = await supabase.auth.getUser()
      const patch = { status: decision, reviewed_by: auth.user?.id, reviewed_at: new Date().toISOString(), review_notes: notes[row.id] || null }
      const { error } = await supabase.from('social_applications').update(patch).eq('id', row.id)
      failure = error?.message || null
      if (!failure && decision === 'approved') await provisionFromSource('social_applications', row)
    }
    if (failure) setError(failure)
    else {
      if (active === 'business' && decision === 'rejected') setNotice('Business Suite application rejected.')
      else if (active === 'school' && decision === 'rejected') setNotice('School application rejected.')
      else if (active !== 'school' && active !== 'business' && decision === 'rejected') setNotice('Application rejected.')
      else if (active !== 'school' && active !== 'business' && active !== 'lending' && active !== 'hospital' && decision === 'approved') setNotice('Application approved.')
      await load()
    }
    setBusy('')
  }

  async function markReviewing(row: ApplicationRow) {
    setBusy(String(row.id)); setError(''); setNotice('')
    let failure: string | null = null
    if (active === 'hospital') {
      const { error } = await supabase.rpc('review_hospital_application', { p_application_id: row.id, p_decision: 'under_review', p_review_notes: notes[row.id] || null })
      failure = error?.message || null
    } else if (active === 'business') {
      const { data: auth } = await supabase.auth.getUser()
      const { error } = await supabase.from('grobaltech_applications').update({
        status: 'under_review', details: { ...(row.details || {}), review_notes: notes[row.id] || null, reviewed_by: auth.user?.id || null, reviewed_at: new Date().toISOString() }, updated_at: new Date().toISOString(),
      }).eq('id', row.id)
      failure = error?.message || null
    } else {
      const { data: auth } = await supabase.auth.getUser()
      const patch = { status: 'reviewing', reviewed_by: auth.user?.id, reviewed_at: new Date().toISOString(), review_notes: notes[row.id] || null }
      const { error } = await supabase.from(tabs.find(tab => tab.key === active)!.table!).update(patch).eq('id', row.id)
      failure = error?.message || null
    }
    if (failure) setError(failure)
    else { setNotice('Application moved to review.'); await load() }
    setBusy('')
  }

  const selected = tabs.find(tab => tab.key === active)!
  const title = selected.label
  const isClosed = (status: string) => ['approved', 'rejected'].includes(status)
  return <div>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary-600">Service access control</p><h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Feature applications & approvals</h1><p className="mt-2 text-sm text-slate-500">All five Grobaltech platforms are managed here. Each feature retains its own approval and activation workflow.</p></div><button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"><RefreshCw size={15}/> Refresh</button></div>
    <div className="mt-6 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">{tabs.map(tab => { const Icon = tab.Icon; return <button key={tab.key} onClick={() => selectFeature(tab.key)} className={`flex min-h-16 items-center gap-3 rounded-2xl px-4 py-3 text-left text-xs font-bold transition ${active === tab.key ? 'bg-primary-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:border-primary-200 hover:bg-slate-50'}`}><Icon size={19}/><span>{tab.label}</span></button> })}</div>
    {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
    <div className="mt-5 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-bold text-slate-900">{title} applications</h2><p className="mt-1 text-xs text-slate-400">{rows.length} applications loaded</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase text-amber-700"><Clock3 size={13}/> Review queue</span></div>
      {loading ? <p className="p-10 text-center text-sm text-slate-500">Loading applications…</p> : rows.length === 0 ? <div className="p-10 text-center"><p className="text-sm font-semibold text-slate-700">No {title} applications found.</p>{active === 'business' && <p className="mx-auto mt-2 max-w-xl text-xs leading-6 text-slate-500">Business Suite applications are read from the central Grobaltech application registry. New applications submitted through the Business Suite onboarding flow will appear here.</p>}</div> : <div className="divide-y divide-slate-100">{rows.map(row => {
        const status = String(row.status || 'pending').toLowerCase()
        const closed = isClosed(status)
        const details = row.details || {}
        const label = row.institution_name || row.organisation_name || row.school_name || row.application_name || 'Unnamed application'
        const email = row.contact_email || row.email || details.contact_email || details.email || 'No email'
        const phone = row.contact_phone || row.phone || details.contact_phone || details.phone || 'No phone'
        const name = row.contact_name || details.contact_name || 'Contact not supplied'
        const location = [row.district || details.district, row.country || details.country, row.physical_address || row.address || details.physical_address || details.address].filter(Boolean).join(' · ')
        return <article key={row.id} className="p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-extrabold text-slate-900">{label}</h3><p className="mt-1 text-xs text-slate-500">{name} · {email} · {phone}</p><p className="mt-1 text-xs text-slate-400">{location || (row.created_at ? 'Submitted ' + new Date(row.created_at).toLocaleString() : 'Location not supplied')}</p></div><span className={`rounded-full px-3 py-1.5 text-[10px] font-bold uppercase ${status === 'approved' ? 'bg-emerald-50 text-emerald-700' : status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{statusLabel(status)}</span></div>
          {active === 'school' && <div className="mt-3 grid gap-2 text-xs text-slate-500 sm:grid-cols-2"><p>Category: {row.school_category === 'secondary' ? 'O-Level & A-Level' : 'Nursery & Primary'}</p><p>School identifier: {row.school_slug || '—'}</p><p>Domain: {row.domain_type === 'custom' ? row.custom_domain : row.desired_subdomain || 'Automatic'}</p></div>}
          {active === 'social' && <div className="mt-3 grid gap-2 text-xs text-slate-500 sm:grid-cols-2"><p>Channels: {(row.channels || []).join(', ') || 'Not specified'}</p><p>Monthly volume: {row.monthly_volume || 'Not specified'}</p>{row.website_url && <a href={row.website_url} target="_blank" rel="noreferrer" className="text-primary-600 underline">Website</a>}{row.message && <p className="sm:col-span-2">{row.message}</p>}</div>}
          {active === 'lending' && <div className="mt-3 text-xs text-slate-500">Institution type: {row.institution_type || 'Money lender'} · Requested workspace: {row.desired_subdomain || 'Auto generated'}</div>}
          {active === 'hospital' && <div className="mt-3 text-xs text-slate-500">Requested workspace: {row.requested_slug} · {row.notes || 'No additional notes'}</div>}
          {active === 'business' && <div className="mt-3 grid gap-1 text-xs text-slate-500 sm:grid-cols-2"><p>Category: {details.business_category_name || details.business_category || 'Not specified'}</p><p>Registration: {details.registration_number || 'Not supplied'}</p><p className="sm:col-span-2">Application ID: {row.id}</p>{row.provisioning_status && <p className="sm:col-span-2">Workspace provisioning: {statusLabel(row.provisioning_status)}</p>}{row.provisioning_error && <p className="sm:col-span-2 text-rose-700">Provisioning issue: {row.provisioning_error}</p>}</div>}
          {(row.review_notes || details.review_notes) && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">Review note: {row.review_notes || details.review_notes}</p>}
          {!closed && <><label className="mt-4 block text-xs font-semibold text-slate-600">Internal review note<textarea value={notes[row.id] || ''} onChange={e => setNotes(current => ({ ...current, [row.id]: e.target.value }))} rows={2} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-primary-400" placeholder="Optional note for this applicant"/></label><div className="mt-4 flex flex-wrap justify-end gap-2"><button disabled={busy === String(row.id)} onClick={() => void markReviewing(row)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Mark reviewing</button><button disabled={busy === String(row.id)} onClick={() => void decide(row, 'rejected')} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"><X size={14}/> Reject</button><button disabled={busy === String(row.id)} onClick={() => void decide(row, 'approved')} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700 disabled:opacity-50"><Check size={14}/>{busy === String(row.id) ? 'Processing…' : active === 'business' ? 'Approve & provision' : 'Approve & activate'}</button></div></>}
          {status === 'approved' && active === 'business' && <button disabled={busy === String(row.id)} onClick={() => void provisionCentral(row.id)} className="mt-4 rounded-full border border-primary-200 px-4 py-2 text-xs font-bold text-primary-700 disabled:opacity-50">Create / retry company workspace</button>}
        </article>
      })}</div>}
    </div>
  </div>
}
