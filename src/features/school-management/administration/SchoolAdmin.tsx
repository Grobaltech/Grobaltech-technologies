import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ExternalLink, ShieldCheck, X, Trash2 } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Tenant = Record<string, any>

type Application = {
  id: string
  school_name: string
  school_category: 'nursery_primary' | 'secondary'
  school_slug: string
  contact_name: string
  contact_email: string
  contact_phone: string
  country: string
  district: string | null
  domain_type: 'subdomain' | 'custom'
  desired_subdomain: string | null
  custom_domain: string | null
  created_at: string
}

export default function SchoolAdmin() {
  const navigate = useNavigate()
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [applications, setApplications] = useState<Application[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null)
  const [statusDraft, setStatusDraft] = useState('active')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [repositoryBusyId, setRepositoryBusyId] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) {
      setAuthorized(false)
      setLoading(false)
      return
    }
    const { data: adminRecord, error: adminError } = await supabase
      .from('platform_admins')
      .select('role,active')
      .eq('user_id', auth.user.id)
      .maybeSingle()
    if (adminError || !adminRecord?.active || adminRecord.role !== 'super_admin') {
      setAuthorized(false)
      setLoading(false)
      return
    }
    setAuthorized(true)
    const { data, error: listError } = await supabase
      .from('school_applications')
      .select('id,school_name,school_category,school_slug,contact_name,contact_email,contact_phone,country,district,domain_type,desired_subdomain,custom_domain,created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
    if (listError) setError(listError.message)
    else setApplications((data || []) as Application[])

    const { data: tenantData, error: tenantError } = await supabase
      .from('schools')
      .select('*')
      .is('deleted_at', null)
      .limit(250)
    if (tenantError) setError(current => current ? current + ' · Tenant list: ' + tenantError.message : tenantError.message)
    else setTenants((tenantData || []) as Tenant[])
    setLoading(false)
  }

  useEffect(() => { void load() }, [])

  async function approve(id: string) {
    setBusyId(id)
    setError('')
    setNotice('')
    const { data: approvedSchoolId, error: actionError } = await supabase.rpc('approve_school_application', { p_application_id: id })
    if (actionError) {
      setError(actionError.message)
    } else {
      const { data: provisionResult, error: provisionError } = await supabase.functions.invoke('provision-school-github', {
        body: { school_id: approvedSchoolId },
      })
      const { data: centralApplication } = await supabase.from('grobaltech_applications')
        .select('id,status').eq('source_table', 'school_applications').eq('source_record_id', id).maybeSingle()
      let companyFolderMessage = 'Shared company folder is awaiting central application synchronisation.'
      if (centralApplication?.status === 'approved') {
        const { data: companyResult, error: companyError } = await supabase.functions.invoke('provision-company-github', {
          body: { application_id: centralApplication.id },
        })
        companyFolderMessage = companyError || companyResult?.error
          ? 'Shared company folder needs attention: ' + (companyResult?.error || companyError?.message || 'Provisioning failed.')
          : 'Shared company folder created at ' + companyResult.path + '.'
      }
      if (provisionError || provisionResult?.error) {
        const reason = provisionError?.message || provisionResult?.error || 'School website folder provisioning is pending.'
        setNotice(`School approved and tenant created. School website folder needs attention: ${reason} ${companyFolderMessage}`)
      } else {
        setNotice(`School approved. School website folder: ${provisionResult.path}. ${companyFolderMessage}`)
      }
      await load()
    }
    setBusyId('')
  }

  async function changeTenantStatus(nextStatus: string) {
    if (!selectedTenant?.id) return
    if (nextStatus === 'deleted' && !window.confirm('Delete this school tenant? It will be soft-deleted and hidden from public access. Its records will be retained for audit and recovery.')) return
    setBusyId(String(selectedTenant.id)); setError(''); setNotice('')
    const { error: statusError } = await supabase.rpc('platform_set_school_status', { p_school_id: selectedTenant.id, p_status: nextStatus })
    if (statusError) setError(statusError.message)
    else {
      const label = nextStatus === 'pending_setup' ? 'Pending' : nextStatus === 'inactive' ? 'Deactivated' : nextStatus === 'deleted' ? 'Deleted' : nextStatus[0].toUpperCase()+nextStatus.slice(1)
      setNotice(`${selectedTenant.name || 'School'} status changed to ${label}.`)
      setSelectedTenant(null)
      await load()
    }
    setBusyId('')
  }

  async function reject(id: string) {
    setBusyId(id)
    setError('')
    setNotice('')
    const { error: actionError } = await supabase.rpc('reject_school_application', {
      p_application_id: id,
      p_reason: reasons[id] || 'Please contact Grobaltech for further information.',
    })
    if (actionError) setError(actionError.message)
    else { setNotice('Application rejected. The applicant can see the decision and review note on their status page.'); await load() }
    setBusyId('')
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-primary-600">Grobaltech platform</p><h1 className="mt-2 text-3xl font-extrabold text-dark-900">School administration</h1><p className="mt-1 text-sm text-slate-500">Manage registered school tenants first, then review new applications.</p></div>
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 hover:underline">Corporate website <ExternalLink size={15} /></Link>
        </div>
        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary-600">Tenant directory</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Registered school tenants</h2><p className="mt-1 text-sm text-slate-500">Open any school to inspect its saved tenant information and configuration.</p></div>
            <span className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600">{tenants.length} schools loaded</span>
          </div>
          {tenants.length === 0 ? <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No registered school tenants were found.</div> : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {tenants.map((tenant,index) => {
                const schoolName = tenant.name || tenant.school_name || tenant.school || 'Unnamed school'
                const identifier = tenant.slug || tenant.school_slug || tenant.id || '—'
                return <button key={tenant.id || identifier || index} type="button" onClick={() => { setSelectedTenant(tenant); setStatusDraft(tenant.status || 'pending_setup') }} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md">
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate text-base font-extrabold text-slate-900">{schoolName}</h3><p className="mt-1 break-all text-xs text-slate-400">{identifier}</p><p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Status: {tenant.deleted_at ? 'Deleted' : tenant.status === 'pending_setup' ? 'Pending' : tenant.status === 'inactive' ? 'Deactivated' : tenant.status || 'Unknown'}</p></div><span className="shrink-0 rounded-full bg-primary-50 px-3 py-1 text-[10px] font-bold uppercase text-primary-700">Open details</span></div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs"><div><p className="text-slate-400">Country</p><p className="mt-1 font-semibold text-slate-700">{tenant.country || '—'}</p></div><div><p className="text-slate-400">Created</p><p className="mt-1 font-semibold text-slate-700">{tenant.created_at ? new Date(tenant.created_at).toLocaleDateString() : '—'}</p></div></div>
                </button>
              })}
            </div>
          )}
        </section>

        {loading ? <p className="py-16 text-center text-slate-500">Loading approval desk…</p> : authorized === false ? (
          <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <ShieldCheck className="mx-auto text-primary-600" size={36} />
            <h2 className="mt-4 text-xl font-bold text-dark-900">Platform administrator access required</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">Sign in with your Grobaltech account. Your user must also be explicitly provisioned in the platform_admins table by a trusted database administrator. School accounts cannot grant themselves platform privileges.</p>
            <button onClick={() => navigate('/schools/login?next=/platform/schools')} className="mt-6 rounded-full bg-primary-600 px-6 py-3 font-semibold text-white">Sign in</button>
          </section>
        ) : applications.length === 0 ? (
          <section id="applications" className="mt-8 rounded-3xl border border-slate-200 bg-white p-10 text-center"><Check className="mx-auto text-emerald-600" size={32} /><h2 className="mt-3 text-xl font-bold text-dark-900">All caught up</h2><p className="mt-1 text-sm text-slate-500">There are no pending school applications.</p></section>
        ) : (
          <div id="applications" className="mt-8 grid gap-5">
            {applications.map(app => <article key={app.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="text-xl font-bold text-dark-900">{app.school_name}</h2><p className="mt-1 text-xs text-slate-400">Submitted {new Date(app.created_at).toLocaleString()}</p><p className="mt-2 inline-flex rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-700">{app.school_category === 'secondary' ? 'O-Level & A-Level' : 'Nursery & Primary'}</p></div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase text-amber-800">Pending review</span>
              </div>
              <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <p><span className="block text-xs text-slate-400">Responsible person</span><strong>{app.contact_name}</strong></p>
                <p><span className="block text-xs text-slate-400">Email</span><strong>{app.contact_email}</strong></p>
                <p><span className="block text-xs text-slate-400">Phone</span><strong>{app.contact_phone}</strong></p>
                <p><span className="block text-xs text-slate-400">Location</span><strong>{[app.district, app.country].filter(Boolean).join(', ')}</strong></p>
                <p><span className="block text-xs text-slate-400">School identifier</span><strong>{app.school_slug}</strong></p>
                <p><span className="block text-xs text-slate-400">Domain request</span><strong>{app.domain_type === 'subdomain' ? `Subdomain: ${app.desired_subdomain}` : `Custom: ${app.custom_domain}`}</strong></p>
              </div>
              <label className="mt-5 block text-sm font-medium text-slate-700">Rejection note (only used if rejecting)<textarea value={reasons[app.id] || ''} onChange={e => setReasons(current => ({ ...current, [app.id]: e.target.value }))} className="mt-1.5 min-h-20 w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-primary-500" placeholder="Explain what needs clarification or correction." /></label>
              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <button disabled={busyId === app.id} onClick={() => void reject(app.id)} className="inline-flex items-center gap-2 rounded-full border border-red-200 px-5 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"><X size={16} /> Reject</button>
                <button disabled={busyId === app.id} onClick={() => void approve(app.id)} className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-700 disabled:opacity-50"><Check size={16} /> {busyId === app.id ? 'Processing…' : 'Approve Director & school'}</button>
              </div>
            </article>)}
          </div>
        )}



        {selectedTenant && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="School tenant details" onClick={() => setSelectedTenant(null)}>
          <section className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8" onClick={event => event.stopPropagation()}>
            <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-primary-600">School tenant record</p><h2 className="mt-2 text-2xl font-extrabold text-slate-900">{selectedTenant.name || selectedTenant.school_name || 'School details'}</h2><p className="mt-1 text-xs text-slate-400">Complete fields currently stored in the schools table</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => navigate(`/schools/dashboard?schoolId=${encodeURIComponent(String(selectedTenant.id))}`)} className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-700">Open school CRM</button><button type="button" onClick={() => setSelectedTenant(null)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50">Close</button></div></div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">{Object.entries(selectedTenant).map(([field,value]) => <div key={field} className="min-w-0 rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{field.replaceAll('_',' ')}</p><p className="mt-1 break-words text-sm font-medium text-slate-800">{value === null || value === '' ? '—' : typeof value === 'object' ? JSON.stringify(value,null,2) : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : field.endsWith('_at') ? new Date(String(value)).toLocaleString() : String(value)}</p></div>)}</div>
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-sm font-bold text-slate-900">School operating status</p><p className="mt-1 text-xs text-slate-600">Only the Grobaltech Super Admin can change a tenant's status.</p></div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold uppercase text-slate-700">{selectedTenant.deleted_at ? 'Deleted' : selectedTenant.status === 'pending_setup' ? 'Pending' : selectedTenant.status === 'inactive' ? 'Deactivated' : selectedTenant.status}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <select value={statusDraft} onChange={e=>setStatusDraft(e.target.value)} disabled={Boolean(selectedTenant.deleted_at)} className="min-w-[180px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary-500">
                  <option value="active">Active</option>
                  <option value="pending_setup">Pending</option>
                  <option value="suspended">Suspended</option>
                  <option value="inactive">Deactivated</option>
                </select>
                <button type="button" disabled={busyId===String(selectedTenant.id)||Boolean(selectedTenant.deleted_at)||statusDraft===selectedTenant.status} onClick={()=>void changeTenantStatus(statusDraft)} className="rounded-xl bg-primary-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{busyId===String(selectedTenant.id)?'Saving…':'Save status'}</button>
                <button type="button" disabled={busyId===String(selectedTenant.id)||Boolean(selectedTenant.deleted_at)} onClick={()=>void changeTenantStatus('deleted')} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 size={14}/> Delete school</button>
              </div>
              <p className="mt-3 text-[11px] leading-5 text-slate-500">Pending pauses normal operations without deleting records. Suspended blocks the school website and access. Deactivated takes the school offline. Delete hides the tenant and retains its records for audit.</p>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div><p className="text-sm font-bold text-slate-800">GitHub website folder</p><p className="mt-1 text-xs text-slate-500">Create or refresh this school's version-controlled website snapshot.</p></div>
              <button type="button" disabled={repositoryBusyId === String(selectedTenant.id)} onClick={async () => {
                const schoolId = String(selectedTenant.id)
                setRepositoryBusyId(schoolId)
                const { data, error: syncError } = await supabase.functions.invoke('provision-school-github', { body: { school_id: schoolId } })
                if (syncError || data?.error) {
                  let detail = data?.error || syncError?.message || 'Unable to synchronise the school folder.'
                  const context = (syncError as any)?.context
                  if (context && typeof context.json === 'function') {
                    const body = await context.clone().json().catch(() => null)
                    if (body?.error) detail = body.error
                  }
                  setError(detail)
                } else setNotice(`GitHub folder synchronised: ${data.path} (${data.files_written} files).`)
                setRepositoryBusyId('')
              }} className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{repositoryBusyId === String(selectedTenant.id) ? 'Synchronising…' : 'Create / sync GitHub folder'}</button>
            </div>
          </section>
        </div>}
      </div>
    </main>
  )
}
