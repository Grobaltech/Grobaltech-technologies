import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, GraduationCap, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { slugifySchoolName, submitSchoolApplication, type SchoolApplicationDraft } from '../features/schools/application'

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-primary-500 focus:ring-4 focus:ring-primary-100'

export default function SchoolRegister() {
  const navigate = useNavigate()
  const [schoolName, setSchoolName] = useState('')
  const [slug, setSlug] = useState('')
  const [contactName, setContactName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [country, setCountry] = useState('Uganda')
  const [district, setDistrict] = useState('')
  const [address, setAddress] = useState('')
  const [domainType, setDomainType] = useState<'subdomain' | 'custom'>('subdomain')
  const [subdomain, setSubdomain] = useState('')
  const [customDomain, setCustomDomain] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function updateSchoolName(value: string) {
    setSchoolName(value)
    const next = slugifySchoolName(value)
    setSlug(next)
    if (!subdomain || subdomain === slug) setSubdomain(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')

    const cleanSlug = slugifySchoolName(slug)
    const draft: SchoolApplicationDraft = {
      school_name: schoolName.trim(),
      school_slug: cleanSlug,
      contact_name: contactName.trim(),
      contact_phone: phone.trim(),
      contact_email: email.trim().toLowerCase(),
      country,
      district: district.trim(),
      address: address.trim(),
      domain_type: domainType,
      desired_subdomain: domainType === 'subdomain' ? slugifySchoolName(subdomain) : null,
      custom_domain: domainType === 'custom' ? customDomain.trim().toLowerCase() : null,
    }

    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
      setError('The school registration service is not configured yet. Please contact Grobaltech.')
      return
    }
    if (!draft.school_slug || (domainType === 'subdomain' && !draft.desired_subdomain)) {
      setError('Please enter a valid school name and subdomain.')
      return
    }
    if (domainType === 'custom' && !draft.custom_domain) {
      setError('Please enter the custom domain your school owns or plans to register.')
      return
    }

    setBusy(true)
    const { data: signUp, error: signUpError } = await supabase.auth.signUp({
      email: draft.contact_email,
      password,
      options: {
        data: { full_name: draft.contact_name, school_application: draft },
        emailRedirectTo: `${window.location.origin}/schools/login`,
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setBusy(false)
      return
    }

    if (signUp.user && signUp.session) {
      const result = await submitSchoolApplication(signUp.user.id, draft)
      if (result.error) {
        setError(result.error.message)
        setBusy(false)
        return
      }
      navigate('/schools/status')
      return
    }

    setMessage('Your account has been created. Check your email to confirm your address, then sign in. Your school application details are saved with your account and will be submitted after confirmation.')
    setBusy(false)
  }

  return (
    <main className="bg-slate-50 py-14 sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[.85fr_1.15fr] lg:px-8">
        <section className="self-start lg:sticky lg:top-32">
          <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-100 text-primary-600"><GraduationCap size={28} /></div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-primary-600">Grobaltech School System</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-dark-900 sm:text-5xl">Give your school a smarter way to run.</h1>
          <p className="mt-5 max-w-lg leading-7 text-slate-600">Create your director account and submit your institution for review. Once approved, Grobaltech will provision your school workspace and help connect its domain.</p>
          <div className="mt-8 space-y-4">
            <div className="flex gap-3"><ShieldCheck className="mt-1 shrink-0 text-primary-600" /><p className="text-sm text-slate-600">Every school gets its own protected workspace and records.</p></div>
            <div className="flex gap-3"><CheckCircle2 className="mt-1 shrink-0 text-primary-600" /><p className="text-sm text-slate-600">Registration is reviewed and approved before activation.</p></div>
            <div className="flex gap-3"><ArrowRight className="mt-1 shrink-0 text-primary-600" /><p className="text-sm text-slate-600">Choose a Grobaltech subdomain or connect your own domain.</p></div>
          </div>
          <p className="mt-8 text-sm text-slate-500">Already registered? <Link className="font-semibold text-primary-600 hover:underline" to="/schools/login">Sign in</Link></p>
        </section>

        <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-8">
          <div className="mb-7"><h2 className="text-2xl font-bold text-dark-900">School registration</h2><p className="mt-1 text-sm text-slate-500">Create your account and submit your school for approval.</p></div>
          {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {message && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{message}<p className="mt-3"><Link to="/schools/login" className="font-bold underline">Continue to sign in</Link></p></div>}
          <fieldset disabled={busy || Boolean(message)} className="space-y-6">
            <div>
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">Responsible person</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">Full name<input className={inputClass + ' mt-1.5'} value={contactName} onChange={e => setContactName(e.target.value)} required autoComplete="name" /></label>
                <label className="text-sm font-medium text-slate-700">Email address<input className={inputClass + ' mt-1.5'} type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
                <label className="text-sm font-medium text-slate-700">Phone number<input className={inputClass + ' mt-1.5'} value={phone} onChange={e => setPhone(e.target.value)} required autoComplete="tel" /></label>
                <label className="text-sm font-medium text-slate-700">Account password<input className={inputClass + ' mt-1.5'} type="password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} required autoComplete="new-password" /></label>
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">Institution details</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">School / institution name<input className={inputClass + ' mt-1.5'} value={schoolName} onChange={e => updateSchoolName(e.target.value)} required /></label>
                <label className="text-sm font-medium text-slate-700">School identifier<input className={inputClass + ' mt-1.5'} value={slug} onChange={e => setSlug(slugifySchoolName(e.target.value))} required /><span className="mt-1 block text-xs text-slate-400">Used internally to identify your school.</span></label>
                <label className="text-sm font-medium text-slate-700">Country<input className={inputClass + ' mt-1.5'} value={country} onChange={e => setCountry(e.target.value)} required /></label>
                <label className="text-sm font-medium text-slate-700">District / region<input className={inputClass + ' mt-1.5'} value={district} onChange={e => setDistrict(e.target.value)} /></label>
                <label className="text-sm font-medium text-slate-700">Physical address<input className={inputClass + ' mt-1.5'} value={address} onChange={e => setAddress(e.target.value)} /></label>
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">School domain preference</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => setDomainType('subdomain')} className={`rounded-2xl border p-4 text-left transition ${domainType === 'subdomain' ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-100' : 'border-slate-200 hover:border-primary-300'}`}>
                  <span className="block font-bold text-slate-900">Grobaltech subdomain</span><span className="mt-1 block text-xs text-slate-500">A school address under Grobaltech's domain.</span>
                </button>
                <button type="button" onClick={() => setDomainType('custom')} className={`rounded-2xl border p-4 text-left transition ${domainType === 'custom' ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-100' : 'border-slate-200 hover:border-primary-300'}`}>
                  <span className="block font-bold text-slate-900">My own domain</span><span className="mt-1 block text-xs text-slate-500">Connect a domain owned or registered by your school.</span>
                </button>
              </div>
              {domainType === 'subdomain' ? (
                <label className="mt-4 block text-sm font-medium text-slate-700">Preferred school name / subdomain label<input className={inputClass + ' mt-1.5'} value={subdomain} onChange={e => setSubdomain(slugifySchoolName(e.target.value))} placeholder="st-marys-college" required /><span className="mt-1 block text-xs text-slate-400">The final web address will be assigned after approval and domain configuration.</span></label>
              ) : (
                <label className="mt-4 block text-sm font-medium text-slate-700">Custom domain<input className={inputClass + ' mt-1.5'} value={customDomain} onChange={e => setCustomDomain(e.target.value)} placeholder="www.stmarys.ac.ug" required /><span className="mt-1 block text-xs text-slate-400">You can connect a domain already owned by your school or request assistance registering one.</span></label>
              )}
            </div>
            <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-full bg-primary-600 px-6 py-3.5 font-bold text-white shadow-lg shadow-primary-600/20 transition hover:bg-primary-700 disabled:cursor-wait disabled:opacity-60">
              {busy ? 'Submitting registration…' : 'Create account & submit application'} <ArrowRight size={18} />
            </button>
          </fieldset>
          <p className="mt-5 text-center text-xs leading-5 text-slate-400">Submitting this form creates a pending application. Your school is not activated until Grobaltech reviews and approves it.</p>
        </form>
      </div>
    </main>
  )
}
