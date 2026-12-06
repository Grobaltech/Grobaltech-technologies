import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Building2, LockKeyhole, LogIn, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { resolveDashboardDestination } from '../lib/dashboard-routing'

export default function CorporateLogin() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void supabase.auth.getUser().then(async ({ data, error: authError }) => {
      if (!active || authError || !data.user) return
      try {
        const destination = await resolveDashboardDestination(data.user.id)
        if (active) navigate(destination.path, { replace: true })
      } catch {
        // Keep the login form available if the account profile cannot be resolved.
      }
    })
    return () => { active = false }
  }, [navigate])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const { data, error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (loginError || !data.user) {
      setError(loginError?.message || 'Unable to sign in. Please check your credentials.')
      setBusy(false)
      return
    }
    try {
      const destination = await resolveDashboardDestination(data.user.id)
      const requested = searchParams.get('next')
      const safeRequested = requested && requested.startsWith('/') && !requested.startsWith('//')
        ? requested
        : null
      // Honour a requested platform URL only for users already authorised as platform admins.
      navigate(destination.kind === 'platform' && safeRequested?.startsWith('/platform')
        ? safeRequested
        : destination.path, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signed in, but your account workspace could not be verified.')
      setBusy(false)
    }
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-slate-50 px-4 py-12">
      <div className="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-blue-100 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-indigo-100 blur-3xl" />
      <form onSubmit={submit} className="relative w-full max-w-md rounded-[30px] border border-slate-200 bg-white p-7 shadow-2xl shadow-slate-900/10 sm:p-9">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
          <Building2 size={28} />
        </div>
        <p className="text-[10px] font-black uppercase tracking-[.22em] text-blue-700">Grobaltech Technologies</p>
        <h1 className="mt-2 text-3xl font-black text-slate-950">Grobaltech account login</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Sign in to your Grobaltech account. We’ll securely direct you to the workspace assigned to your account.</p>
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 space-y-4">
          <label className="block text-sm font-bold text-slate-700">Email address
            <input className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" type="email" value={email} onChange={event => setEmail(event.target.value)} required autoComplete="username" />
          </label>
          <label className="block text-sm font-bold text-slate-700">Password
            <input className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" type="password" value={password} onChange={event => setPassword(event.target.value)} required autoComplete="current-password" />
          </label>
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-blue-700 px-5 py-3.5 font-extrabold text-white transition hover:bg-blue-800 disabled:opacity-60">
            {busy ? 'Signing in…' : 'Sign in securely'} <LogIn size={17} />
          </button>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-500">
          <Link to="/" className="inline-flex items-center gap-1 hover:text-blue-700"><ArrowLeft size={14} /> Back to Grobaltech</Link>
          <Link to="/schools/register" className="text-blue-700 hover:underline">Register a school</Link>
        </div>
        <div className="mt-6 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] leading-5 text-slate-500">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-blue-600" />
          School staff, parents and students should use their school’s own portal login. Platform administration access is granted separately by Grobaltech.
        </div>
        <p className="mt-4 text-center text-[10px] text-slate-400"><LockKeyhole size={11} className="mr-1 inline" /> Secure sign-in powered by Grobaltech</p>
      </form>
    </main>
  )
}
