import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Hospital, LoaderCircle, ShieldCheck } from 'lucide-react'
import FeatureBreadcrumbs from '../components/FeatureBreadcrumbs'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

type ExistingApplication = { id:string; institution_name:string; requested_slug:string; status:string; review_notes:string | null; created_at:string }

type ApplicationForm = {
  institution_name: string
  requested_slug: string
  contact_name: string
  contact_email: string
  contact_phone: string
  country: string
  district: string
  address: string
  notes: string
}

const initialForm: ApplicationForm = {
  institution_name: '', requested_slug: '', contact_name: '', contact_email: '',
  contact_phone: '', country: 'Uganda', district: '', address: '', notes: '',
}

export default function HospitalApplication() {
  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [form, setForm] = useState(initialForm)
  const [applications, setApplications] = useState<ExistingApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const { data, error: authError } = await supabase.auth.getUser()
        if (!active) return
        if (authError) throw authError
        const user = data.user
        setUserId(user?.id ?? null)
        setEmail(user?.email ?? '')
        if (user) {
          const { data: existing, error: applicationsError } = await supabase
            .from('hospital_applications')
            .select('id,institution_name,requested_slug,status,review_notes,created_at')
            .eq('submitted_by', user.id)
            .order('created_at', { ascending: false })
          if (applicationsError) throw applicationsError
          if (!active) return
          setApplications((existing || []) as ExistingApplication[])
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Your hospital application status could not be loaded.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [])

  const update = (key: keyof ApplicationForm, value: string) => {
    setForm(current => {
      const next = { ...current, [key]: value }
      if (key === 'institution_name') {
        next.requested_slug = value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      }
      return next
    })
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!userId) {
      window.location.assign('/features/hospital-management-system/login?next=/features/hospital-management-system/apply')
      return
    }
    setSubmitting(true)
    try {
      const { data: submitted, error: insertError } = await supabase.from('hospital_applications').insert({
        ...form,
        submitted_by: userId,
        contact_email: form.contact_email.trim().toLowerCase(),
      }).select('id,institution_name,requested_slug,status,review_notes,created_at').single()
      if (insertError) {
        setError(insertError.code === '23505' ? 'That requested hospital web address is already reserved. Change the hospital name or contact support.' : insertError.message)
        return
      }
      if (submitted) setApplications(current => [submitted as ExistingApplication, ...current])
      setMessage('Your hospital application has been received and saved. Grobaltech will review it before creating the hospital workspace.')
      setForm(initialForm)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The hospital application could not be submitted. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const field = 'mt-2 w-full rounded-xl border border-[#e4d7c8] bg-white px-4 py-3 text-sm text-[#392c23] outline-none transition placeholder:text-[#b2a292] focus:border-[#9b7654] focus:ring-2 focus:ring-[#9b7654]/15'
  const label = 'block text-sm font-semibold text-[#594536]'

  return (
    <>
      <FeatureBreadcrumbs />
      <main className="min-h-[70vh] bg-[#fbf8f3] px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <Link to="/features/hospital-management-system/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#8a6547]"><ArrowLeft className="h-4 w-4" /> Back to hospital management</Link>
          <div className="mt-7 rounded-3xl border border-[#eadfce] bg-white p-6 shadow-sm sm:p-9">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f7f1e8] text-[#8a6547]"><Hospital className="h-6 w-6" /></span>
              <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9b7654]">Hospital onboarding</p><h1 className="mt-2 text-2xl font-bold text-[#392c23] sm:text-3xl">Apply for a hospital workspace</h1><p className="mt-2 text-sm leading-6 text-[#766453]">Submit your institution details. Grobaltech reviews every application before activating a hospital account.</p></div>
            </div>
            <div className="mt-6 flex gap-3 rounded-2xl bg-[#f7f1e8] p-4 text-sm leading-6 text-[#76583e]"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" /><p>Hospital workspaces are created only after verification. Submitting this form does not grant access to patient records.</p></div>
            {!isSupabaseConfigured && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">Grobaltech account service is not configured. Please contact support.</p>}
            {loading ? <div className="mt-8 flex items-center gap-2 text-sm text-[#766453]"><LoaderCircle className="h-4 w-4 animate-spin" /> Checking your account…</div> : !userId ? (
              <div className="mt-8">
                <h2 className="font-bold text-[#392c23]">Your Grobaltech account is required</h2>
                <p className="mt-2 text-sm leading-6 text-[#766453]">Create a Grobaltech account or sign in to submit and track this hospital application.</p>
                <div className="mt-4 flex flex-wrap gap-3"><Link to="/features/hospital-management-system/login?next=/features/hospital-management-system/apply" className="rounded-full bg-primary-600 px-6 py-3 text-sm font-bold text-white">Sign in</Link><Link to="/account/register" className="rounded-full border border-primary-200 px-6 py-3 text-sm font-bold text-primary-700">Create account</Link></div>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-8 space-y-5">
                <p className="text-sm text-[#766453]">Signed in as <strong className="text-[#392c23]">{email}</strong></p>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={label}>Hospital / institution name<input className={field} value={form.institution_name} onChange={e => update('institution_name', e.target.value)} required minLength={2} /></label>
                  <label className={label}>Requested workspace address<input className={field} value={form.requested_slug} onChange={e => update('requested_slug', e.target.value)} pattern="[a-z0-9]+(-[a-z0-9]+)*" required /><span className="mt-1 block text-xs font-normal text-[#988574]">Your initial Grobaltech address will use this name.</span></label>
                  <label className={label}>Authorised contact person<input className={field} value={form.contact_name} onChange={e => update('contact_name', e.target.value)} required /></label>
                  <label className={label}>Contact email<input className={field} type="email" value={form.contact_email} onChange={e => update('contact_email', e.target.value)} required /></label>
                  <label className={label}>Contact phone<input className={field} type="tel" value={form.contact_phone} onChange={e => update('contact_phone', e.target.value)} required /></label>
                  <label className={label}>Country<input className={field} value={form.country} onChange={e => update('country', e.target.value)} required /></label>
                  <label className={label}>District / region<input className={field} value={form.district} onChange={e => update('district', e.target.value)} /></label>
                  <label className={label}>Physical address<input className={field} value={form.address} onChange={e => update('address', e.target.value)} /></label>
                </div>
                <label className={label}>Additional information<textarea className={field} rows={4} value={form.notes} onChange={e => update('notes', e.target.value)} placeholder="Tell us about the hospital and the services you need." /></label>
                <button type="submit" disabled={submitting || !isSupabaseConfigured} className="inline-flex items-center gap-2 rounded-full bg-[#8a6547] px-7 py-3 text-sm font-bold text-white disabled:opacity-50">{submitting && <LoaderCircle className="h-4 w-4 animate-spin" />} Submit hospital application</button>
              </form>
            )}
            {applications.length > 0 && <section className="mt-8 border-t border-[#eee5da] pt-6"><h2 className="font-bold text-[#392c23]">Your hospital applications</h2><div className="mt-3 space-y-3">{applications.map(application => <article key={application.id} className="rounded-2xl border border-[#eadfce] bg-[#fffdfa] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold text-[#392c23]">{application.institution_name}</p><p className="mt-1 text-xs text-[#988574]">Requested address: /hospital/{application.requested_slug}</p></div><span className={`rounded-full px-3 py-1.5 text-[10px] font-bold uppercase ${application.status==='approved'?'bg-emerald-50 text-emerald-700':application.status==='rejected'?'bg-rose-50 text-rose-700':'bg-amber-50 text-amber-700'}`}>{application.status.replaceAll('_',' ')}</span></div>{application.review_notes&&<p className="mt-2 text-xs leading-5 text-[#766453]">Review note: {application.review_notes}</p>}{application.status==='approved'&&<Link to={`/hospital/${application.requested_slug}`} className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#8a6547] px-4 py-2 text-xs font-bold text-white">Open hospital workspace <ArrowLeft className="h-3.5 w-3.5 rotate-180"/></Link>}</article>)}</div></section>}
            {message && <p role="status" className="mt-6 flex items-start gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 className="h-5 w-5 shrink-0" />{message}</p>}
            {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
          </div>
        </div>
      </main>
    </>
  )
}
