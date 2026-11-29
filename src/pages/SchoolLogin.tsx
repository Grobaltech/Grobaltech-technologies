import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, GraduationCap } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { getSchoolApplicationDraft, submitSchoolApplication } from '../features/schools/application'

export default function SchoolLogin() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const { data, error: loginError } = await supabase.auth.signInWithPassword({ email, password })
    if (loginError || !data.user) {
      setError(loginError?.message || 'Unable to sign in.')
      setBusy(false)
      return
    }

    // Platform access is granted only by the protected platform_admins table.
    // Check it before running school-applicant onboarding so platform staff never
    // get redirected to a school status page that does not apply to their account.
    const { data: platformAdmin, error: platformAdminError } = await supabase
      .from('platform_admins')
      .select('active')
      .eq('user_id', data.user.id)
      .maybeSingle()

    if (platformAdminError) {
      setError('Signed in, but platform access could not be verified. Please try again or contact Grobaltech support.')
      setBusy(false)
      return
    }

    if (platformAdmin?.active) {
      navigate('/platform', { replace: true })
      return
    }

    // user_metadata here contains only the applicant's saved form draft, never an authorization role.
    const draft = getSchoolApplicationDraft(data.user)
    if (draft) {
      const result = await submitSchoolApplication(data.user.id, draft)
      if (result.error) {
        setError(result.error.message)
        setBusy(false)
        return
      }
    }

    const next = params.get('next')
    navigate(next && next.startsWith('/') ? next : '/schools/status')
  }

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-16">
      <form onSubmit={submit} className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-100 text-primary-600"><GraduationCap size={28} /></div>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-primary-600">Grobaltech School System</p>
        <h1 className="mt-2 text-3xl font-extrabold text-dark-900">Welcome back</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Sign in to continue your school registration or access your institution workspace.</p>
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-700">Email address<input className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-100" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
          <label className="block text-sm font-medium text-slate-700">Password<input className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-100" type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" /></label>
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary-600 px-5 py-3.5 font-bold text-white transition hover:bg-primary-700 disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={18} /></button>
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">New to the platform? <Link to="/schools/register" className="font-bold text-primary-600 hover:underline">Register your school</Link></p>
        <p className="mt-4 text-center text-xs text-slate-400">Grobaltech platform administrators can open the <Link to="/platform/schools" className="underline">school review desk</Link> after signing in.</p>
      </form>
    </main>
  )
}
