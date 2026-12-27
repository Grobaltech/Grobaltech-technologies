import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, Clock3, LogOut, XCircle } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Application = {
  id: string
  school_name: string
  status: 'pending' | 'approved' | 'rejected'
  review_notes: string | null
  created_at: string
  school_id: string | null
  school_slug: string
  domain_type: 'subdomain' | 'custom'
  desired_subdomain: string | null
  custom_domain: string | null
  tenant_status?: string | null
}

export default function SchoolStatus() {
  const navigate = useNavigate()
  const [application, setApplication] = useState<Application | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) {
        navigate('/schools/login')
        return
      }
      const { data, error: queryError } = await supabase
        .from('school_applications')
        .select('id,school_name,status,review_notes,created_at,school_id,school_slug,domain_type,desired_subdomain,custom_domain')
        .eq('applicant_user_id', auth.user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (!active) return
      if (queryError) setError(queryError.message)
      else if (data) {
        let tenantStatus: string | null = null
        if (data.school_id) {
          const { data: tenant, error: tenantError } = await supabase
            .from('schools')
            .select('status')
            .eq('id', data.school_id)
            .maybeSingle()
          if (tenantError) setError(tenantError.message)
          tenantStatus = tenant?.status || null
        }
        setApplication({ ...(data as Application), tenant_status: tenantStatus })
      } else setApplication(null)
      setLoading(false)
    }
    void load()
    return () => { active = false }
  }, [navigate])

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/schools/login')
  }

  const applicationApproved = application?.status === 'approved'
  const approved = applicationApproved && application?.tenant_status === 'active'
  const awaitingDirector = applicationApproved && !approved
  const rejected = application?.status === 'rejected'

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-16">
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-primary-600">School application</p>
          <button onClick={signOut} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"><LogOut size={16} /> Sign out</button>
        </div>
        {loading ? <p className="py-12 text-center text-slate-500">Loading your application…</p> : error ? <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p> : !application ? (
          <div className="py-10 text-center"><h1 className="text-2xl font-bold text-dark-900">No school application found</h1><p className="mt-2 text-slate-500">Submit your institution details to begin the approval process.</p><Link to="/schools/register" className="mt-6 inline-flex rounded-full bg-primary-600 px-6 py-3 font-semibold text-white">Register a school</Link></div>
        ) : (
          <>
            <div className={`mt-7 flex h-14 w-14 items-center justify-center rounded-2xl ${approved ? 'bg-emerald-100 text-emerald-700' : rejected ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
              {approved ? <CheckCircle2 size={28} /> : rejected ? <XCircle size={28} /> : <Clock3 size={28} />}
            </div>
            <h1 className="mt-5 text-3xl font-extrabold text-dark-900">{application.school_name}</h1>
            <p className="mt-2 text-slate-600">{approved ? 'Your Director account and school have been approved. Your school tenant is now Active and you can access its workspace.' : awaitingDirector ? 'The school application has been approved, but the tenant remains Pending because it does not currently have an active approved School Director. Once an approved Director is active, the school will activate automatically.' : rejected ? 'Your application was not approved. Review the notes below and contact Grobaltech if you need clarification.' : 'Your application has been received. The school tenant remains Pending while Grobaltech reviews and approves the Director and school.'}</p>
            <div className="mt-7 rounded-2xl bg-slate-50 p-5">
              <div className="flex items-center justify-between gap-3"><span className="text-sm text-slate-500">Application status</span><span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${approved ? 'bg-emerald-100 text-emerald-700' : rejected ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{application.status === 'approved' ? (approved ? 'Active' : 'Pending — Director approval required') : application.status}</span></div>
              <div className="mt-4 flex items-center justify-between gap-3 text-sm"><span className="text-slate-500">Domain preference</span><span className="font-semibold text-slate-800">{application.domain_type === 'subdomain' ? 'Grobaltech subdomain' : 'Custom domain'}</span></div>
              <div className="mt-2 flex items-center justify-between gap-3 text-sm"><span className="text-slate-500">Requested address</span><span className="max-w-[60%] break-all text-right font-semibold text-slate-800">{application.domain_type === 'subdomain' ? application.desired_subdomain : application.custom_domain}</span></div>
              {application.review_notes && <p className="mt-4 border-t border-slate-200 pt-4 text-sm text-slate-600"><strong>Review notes:</strong> {application.review_notes}</p>}
            </div>
            {approved && <div className="mt-6 flex flex-wrap gap-3"><Link to={'/features/schools/'+application.school_slug} className="rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">View school website</Link><Link to={'/features/schools/'+application.school_slug+'/login'} className="rounded-full border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">Open school login</Link></div>}
            <p className="mt-6 text-xs leading-5 text-slate-400">A school can be Active only while it has an approved active School Director. If its last active Director is removed or deactivated, the tenant automatically returns to Pending.</p>
          </>
        )}
      </section>
    </main>
  )
}
