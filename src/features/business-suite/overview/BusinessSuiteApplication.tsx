import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, ShieldCheck } from 'lucide-react'
import FeatureBreadcrumbs from '../../../components/FeatureBreadcrumbs'
import { supabase } from '../../../lib/supabase'
import { businessSuiteCategories, type BusinessCategory } from './businessSuiteCategories'

type FormValues = {
  company_name: string
  business_category: BusinessCategory['key']
  contact_name: string
  phone: string
  country: string
  district: string
  address: string
  registration_number: string
  notes: string
}
type ExistingApplication = {
  id: string
  application_name: string
  status: string
  provisioning_status: string
  tenant_slug: string | null
  access_url: string | null
}
const initial: FormValues = {
  company_name: '',
  business_category: 'retail',
  contact_name: '',
  phone: '',
  country: 'Uganda',
  district: '',
  address: '',
  registration_number: '',
  notes: '',
}
const field = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-primary-500'

export default function BusinessSuiteApplication() {
  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [form, setForm] = useState<FormValues>(initial)
  const [existing, setExisting] = useState<ExistingApplication | null>(null)
  const [checking, setChecking] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const { data, error: authError } = await supabase.auth.getUser()
      if (!active) return
      const user = data.user
      setUserId(user?.id ?? null)
      setEmail(user?.email ?? '')
      if (user && !authError) {
        const { data: application, error: applicationError } = await supabase
          .from('grobaltech_applications')
          .select('id,application_name,status,provisioning_status,tenant_slug,access_url')
          .eq('user_id', user.id)
          .eq('feature_key', 'business_suite')
          .in('status', ['pending', 'under_review', 'approved'])
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (!active) return
        if (applicationError) setError('We could not check your existing applications. Please refresh and try again.')
        else setExisting(application as ExistingApplication | null)
      }
      setChecking(false)
    })()
    return () => { active = false }
  }, [])

  const update = (key: keyof FormValues, value: string) => setForm(current => ({ ...current, [key]: value }))

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (!userId) {
      setError('Sign in with your Grobaltech account before submitting.')
      return
    }
    if (form.company_name.trim().length < 2 || form.contact_name.trim().length < 2) {
      setError('Enter the registered business name and the authorised contact person.')
      return
    }

    setBusy(true)
    const category = businessSuiteCategories.find(item => item.key === form.business_category)
    const { error: insertError } = await supabase.from('grobaltech_applications').insert({
      user_id: userId,
      feature_key: 'business_suite',
      application_name: form.company_name.trim(),
      status: 'pending',
      details: {
        company_name: form.company_name.trim(),
        business_category: form.business_category,
        business_category_name: category?.name ?? form.business_category,
        contact_name: form.contact_name.trim(),
        contact_email: email,
        phone: form.phone.trim(),
        country: form.country.trim(),
        district: form.district.trim(),
        address: form.address.trim(),
        registration_number: form.registration_number.trim() || null,
        notes: form.notes.trim() || null,
      },
    })

    if (insertError) {
      setError(insertError.code === '23505'
        ? 'An active Business Suite application already exists for this business. You can track it from My Account.'
        : insertError.message)
    } else {
      setSuccess('Your application has been submitted. You can follow its review and workspace setup from My Account.')
      setForm(initial)
      const { data: application } = await supabase
        .from('grobaltech_applications')
        .select('id,application_name,status,provisioning_status,tenant_slug,access_url')
        .eq('user_id', userId)
        .eq('feature_key', 'business_suite')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      setExisting(application as ExistingApplication | null)
    }
    setBusy(false)
  }

  return (
    <>
      <FeatureBreadcrumbs />
      <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <Link to="/features/business-suite" className="text-sm font-bold text-primary-600">← Business Suite</Link>
          <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
            <div className="flex items-start gap-4">
              <span className="rounded-2xl bg-primary-50 p-3 text-primary-700"><BriefcaseBusiness size={25} /></span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary-700">Business onboarding</p>
                <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Apply for a Business Suite workspace</h1>
                <p className="mt-2 text-sm leading-6 text-slate-500">Submit your organisation details for Grobaltech review. Workspace access is activated only after approval and successful setup.</p>
              </div>
            </div>
            <div className="mt-5 flex gap-3 rounded-2xl bg-primary-50 p-4 text-sm leading-6 text-primary-800">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
              <p>Each approved organisation receives its own tenant workspace. Your business records remain isolated from other organisations.</p>
            </div>
            {checking ? (
              <p className="mt-7 text-sm text-slate-500">Checking your Grobaltech account…</p>
            ) : !userId ? (
              <div className="mt-7 rounded-2xl border border-slate-200 p-5">
                <p className="font-bold text-slate-900">A Grobaltech account is required</p>
                <p className="mt-2 text-sm text-slate-500">Sign in or create an account, then return here to submit your application.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link to="/account/login?next=/features/business-suite/apply" className="rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Sign in</Link>
                  <Link to="/account/register" className="rounded-full border border-primary-200 px-5 py-3 text-sm font-bold text-primary-700">Create account</Link>
                </div>
              </div>
            ) : existing ? (
              <div className="mt-7 rounded-2xl border border-primary-200 bg-primary-50/60 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-primary-700">You already have an active application</p>
                <h2 className="mt-2 text-lg font-extrabold text-slate-900">{existing.application_name}</h2>
                <p className="mt-1 text-sm capitalize text-slate-600">Application status: {existing.status.replaceAll('_', ' ')}</p>
                {existing.status === 'approved' && <p className="mt-1 text-sm capitalize text-slate-600">Workspace setup: {existing.provisioning_status.replaceAll('_', ' ')}</p>}
                <Link to="/my-account" className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Track application <ArrowRight size={16} /></Link>
                {existing.status === 'approved' && existing.tenant_slug && <Link to={`/features/business-suite/${existing.tenant_slug}/dashboard`} className="ml-3 mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary-700">Open workspace <ArrowRight size={16} /></Link>}
              </div>
            ) : (
              <form onSubmit={submit} className="mt-7 space-y-4">
                <p className="text-sm text-slate-500">Signed in as <strong className="text-slate-800">{email}</strong></p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-xs font-bold text-slate-700 sm:col-span-2">Business / organisation name *<input required minLength={2} maxLength={160} className={field} value={form.company_name} onChange={e => update('company_name', e.target.value)} /></label>
                  <label className="text-xs font-bold text-slate-700">Business category *
                    <select required className={field} value={form.business_category} onChange={e => update('business_category', e.target.value)}>
                      {businessSuiteCategories.map(category => <option key={category.key} value={category.key}>{category.name}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-bold text-slate-700">Authorised contact person *<input required minLength={2} maxLength={120} className={field} value={form.contact_name} onChange={e => update('contact_name', e.target.value)} /></label>
                  <label className="text-xs font-bold text-slate-700">Contact phone *<input required type="tel" maxLength={40} className={field} value={form.phone} onChange={e => update('phone', e.target.value)} /></label>
                  <label className="text-xs font-bold text-slate-700">Country *<input required maxLength={80} className={field} value={form.country} onChange={e => update('country', e.target.value)} /></label>
                  <label className="text-xs font-bold text-slate-700">District / region<input maxLength={100} className={field} value={form.district} onChange={e => update('district', e.target.value)} /></label>
                  <label className="text-xs font-bold text-slate-700">Physical address<input maxLength={240} className={field} value={form.address} onChange={e => update('address', e.target.value)} /></label>
                  <label className="text-xs font-bold text-slate-700">Business registration number (optional)<input maxLength={100} className={field} value={form.registration_number} onChange={e => update('registration_number', e.target.value)} /></label>
                </div>
                <label className="block text-xs font-bold text-slate-700">Additional information<textarea rows={4} maxLength={2000} className={field} value={form.notes} onChange={e => update('notes', e.target.value)} placeholder="Tell us about your business, branches or operational requirements." /></label>
                {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
                {success && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}
                <button disabled={busy || Boolean(success)} className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-7 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Submitting…' : 'Submit Business Suite application'}<ArrowRight size={16} /></button>
              </form>
            )}
            {error && !existing && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          </section>
        </div>
      </main>
    </>
  )
}
