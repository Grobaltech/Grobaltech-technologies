import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Clock3, RefreshCw, X } from 'lucide-react'
import { supabase } from '../lib/supabase'

type FeatureKey = 'social' | 'lending' | 'hospital'
type ApplicationRow = Record<string, any>
const tabs: { key: FeatureKey; label: string; table: string }[] = [
  { key: 'social', label: 'Social Publisher', table: 'social_applications' },
  { key: 'lending', label: 'Money Lending', table: 'lending_applications' },
  { key: 'hospital', label: 'Hospital Management', table: 'hospital_applications' },
]

export default function PlatformApprovals() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedFeature = searchParams.get('feature')
  const initialFeature: FeatureKey = tabs.some(tab => tab.key === requestedFeature) ? requestedFeature as FeatureKey : 'social'
  const [active, setActive] = useState<FeatureKey>(initialFeature)
  const [rows, setRows] = useState<ApplicationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [notes, setNotes] = useState<Record<string,string>>({})

  const load = useCallback(async () => {
    setLoading(true); setError('')
    const selected = tabs.find(tab=>tab.key===active)!
    const { data, error } = await supabase.from(selected.table).select('*').order('created_at',{ascending:false})
    if (error) setError(error.message)
    else setRows(data || [])
    setLoading(false)
  }, [active])

  useEffect(()=>{ void load() },[load])

  useEffect(() => {
    const requested = searchParams.get('feature')
    if (tabs.some(tab => tab.key === requested) && requested !== active) setActive(requested as FeatureKey)
  }, [searchParams, active])

  function selectFeature(feature: FeatureKey) {
    setActive(feature)
    setSearchParams({ feature }, { replace: true })
  }

  async function provisionCompany(row: ApplicationRow) {
    const sourceTable = tabs.find(tab => tab.key === active)!.table
    const { data: application, error: lookupError } = await supabase.from('grobaltech_applications')
      .select('id,status').eq('source_table', sourceTable).eq('source_record_id', String(row.id)).maybeSingle()
    if (lookupError || !application) {
      setNotice('Application decision was saved, but its central Grobaltech record was not found. Refresh the desk and retry provisioning.')
      return
    }
    if (application.status !== 'approved') {
      setNotice('Application decision was saved. The central application status is still synchronising; refresh and retry tenant provisioning shortly.')
      return
    }
    const { data, error } = await supabase.functions.invoke('provision-company-github', { body: { application_id: application.id } })
    if (error || data?.error) setNotice('Application approved. Tenant folder provisioning needs attention: ' + (data?.error || error?.message || 'Unknown error'))
    else setNotice('Application approved and company tenant provisioned: ' + data.path + ' · ' + data.access_url)
  }

  async function decide(row: ApplicationRow, decision: 'approved'|'rejected') {
    setBusy(row.id); setError(''); setNotice('')
    let failure: string | null = null
    if (active === 'lending' && decision === 'approved') {
      const { error } = await supabase.rpc('approve_lending_application',{p_application_id:row.id})
      failure = error?.message || null
    } else if (active === 'hospital') {
      const { error } = await supabase.rpc('review_hospital_application',{
        p_application_id:row.id,p_decision:decision,p_review_notes:notes[row.id] || null,
      })
      failure = error?.message || null
    } else {
      const { data: auth } = await supabase.auth.getUser()
      const patch = { status: decision, reviewed_by: auth.user?.id, reviewed_at: new Date().toISOString(), review_notes: notes[row.id] || null }
      const { error } = await supabase.from(tabs.find(tab=>tab.key===active)!.table).update(patch).eq('id',row.id)
      failure = error?.message || null
    }
    if (failure) setError(failure)
    else { setNotice(`${decision==='approved'?'Approved':'Rejected'}: ${row.institution_name || row.organisation_name || 'application'}`); if (decision === 'approved') await provisionCompany(row); await load() }
    setBusy('')
  }

  async function markReviewing(row: ApplicationRow) {
    setBusy(row.id); setError(''); setNotice('')
    let failure: string | null = null
    if (active === 'hospital') {
      const { error } = await supabase.rpc('review_hospital_application', {
        p_application_id: row.id, p_decision: 'under_review', p_review_notes: notes[row.id] || null,
      })
      failure = error?.message || null
    } else {
      const { data: auth } = await supabase.auth.getUser()
      const patch = { status:'reviewing', reviewed_by:auth.user?.id, reviewed_at:new Date().toISOString(), review_notes:notes[row.id] || null }
      const { error } = await supabase.from(tabs.find(tab=>tab.key===active)!.table).update(patch).eq('id',row.id)
      failure = error?.message || null
    }
    if(failure) setError(failure)
    else { setNotice('Application moved to review.'); await load() }
    setBusy('')
  }

  const title = tabs.find(tab=>tab.key===active)!.label
  return <div>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary-600">Service access control</p><h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Feature applications & approvals</h1><p className="mt-2 text-sm text-slate-500">Review access requests for Grobaltech services. School Management applications remain in their separate approval desk.</p></div><button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"><RefreshCw size={15}/> Refresh</button></div>
    <div className="mt-6 flex flex-wrap gap-2">{tabs.map(tab=><button key={tab.key} onClick={()=>selectFeature(tab.key)} className={`rounded-full px-4 py-2.5 text-xs font-bold transition ${active===tab.key?'bg-primary-600 text-white shadow-sm':'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>{tab.label}</button>)}</div>
    {error&&<p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {notice&&<p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
    <div className="mt-5 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-bold text-slate-900">{title} requests</h2><p className="mt-1 text-xs text-slate-400">{rows.length} applications loaded</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase text-amber-700"><Clock3 size={13}/> Review queue</span></div>
      {loading?<p className="p-10 text-center text-sm text-slate-500">Loading applications…</p>:rows.length===0?<div className="p-10 text-center"><p className="text-sm font-semibold text-slate-700">No {title} applications found.</p>{active==='lending'&&<p className="mx-auto mt-2 max-w-xl text-xs leading-6 text-slate-500">A Money Lending application is created when registration is completed. If the applicant already had a Grobaltech account, they should sign in first and submit the institution form again so it is linked to their account.</p>}</div>:<div className="divide-y divide-slate-100">{rows.map(row=>{const label=row.institution_name||row.organisation_name||'Unnamed organisation';const status=row.status||'pending';const closed=['approved','rejected'].includes(status);return <article key={row.id} className="p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-extrabold text-slate-900">{label}</h3><p className="mt-1 text-xs text-slate-500">{row.contact_name||'Contact not supplied'} · {row.contact_email||row.email||'No email'} · {row.contact_phone||row.phone||'No phone'}</p><p className="mt-1 text-xs text-slate-400">{[row.country,row.district,row.physical_address||row.address].filter(Boolean).join(' · ')}</p></div><span className={`rounded-full px-3 py-1.5 text-[10px] font-bold uppercase ${status==='approved'?'bg-emerald-50 text-emerald-700':status==='rejected'?'bg-rose-50 text-rose-700':'bg-amber-50 text-amber-700'}`}>{status.replaceAll('_',' ')}</span></div>
        {active==='social'&&<div className="mt-3 grid gap-2 text-xs text-slate-500 sm:grid-cols-2"><p>Channels: {(row.channels||[]).join(', ')||'Not specified'}</p><p>Monthly volume: {row.monthly_volume||'Not specified'}</p>{row.website_url&&<a href={row.website_url} target="_blank" rel="noreferrer" className="text-primary-600 underline">Website</a>}{row.message&&<p className="sm:col-span-2">{row.message}</p>}</div>}
        {active==='lending'&&<div className="mt-3 text-xs text-slate-500">Institution type: {row.institution_type||'Money lender'} · Requested workspace: {row.desired_subdomain||'Auto generated'}</div>}
        {active==='hospital'&&<div className="mt-3 text-xs text-slate-500">Requested workspace: {row.requested_slug} · Submitted: {row.created_at?new Date(row.created_at).toLocaleString():'—'} · {row.notes||'No additional notes'}</div>}
        {row.review_notes&&<p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">Review note: {row.review_notes}</p>}
        {!closed&&<><label className="mt-4 block text-xs font-semibold text-slate-600">Internal review note<textarea value={notes[row.id]||''} onChange={e=>setNotes(current=>({...current,[row.id]:e.target.value}))} rows={2} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-primary-400" placeholder="Optional note for this applicant"/></label><div className="mt-4 flex flex-wrap justify-end gap-2"><button disabled={busy===row.id} onClick={()=>void markReviewing(row)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Mark reviewing</button><button disabled={busy===row.id} onClick={()=>void decide(row,'rejected')} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"><X size={14}/> Reject</button><button disabled={busy===row.id} onClick={()=>void decide(row,'approved')} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700 disabled:opacity-50"><Check size={14}/>{busy===row.id?'Processing…':'Approve & activate'}</button></div></>}
      {status==='approved'&&<button disabled={busy===row.id} onClick={()=>void provisionCompany(row)} className="mt-4 rounded-full border border-primary-200 px-4 py-2 text-xs font-bold text-primary-700 disabled:opacity-50">Create / retry company GitHub folder</button>}</article>})}</div>}
    </div>
  </div>
}
