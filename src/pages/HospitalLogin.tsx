import { useEffect, useState, type FormEvent } from 'react'
import PasswordInput from '../components/PasswordInput'
import FeatureBreadcrumbs from '../components/FeatureBreadcrumbs'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Hospital, LogIn, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function HospitalLogin() {
  const navigate = useNavigate()
  const nextPath = new URLSearchParams(window.location.search).get('next') === '/features/hospital-management-system/apply' ? '/features/hospital-management-system/apply' : '/hospital-access'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError) setError(sessionError.message)
      if (data.session) {
        navigate(nextPath, { replace: true })
        return
      }
      setChecking(false)
    })
    return () => { active = false }
  }, [navigate])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (authError) {
      setError(authError.message)
      setBusy(false)
      return
    }
    navigate(nextPath, { replace: true })
  }

  async function resetPassword() {
    if (!email.trim()) {
      setError('Enter your account email first.')
      return
    }
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: window.location.origin + '/auth/complete',
    })
    setError(resetError?.message || 'If the account exists, a secure password reset link has been sent.')
  }

  return <>
    <FeatureBreadcrumbs />
    <main className="relative grid min-h-[75vh] place-items-center overflow-hidden bg-[#fbf8f3] px-4 py-12">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-amber-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-orange-100/60 blur-3xl" />
      <form onSubmit={submit} className="relative w-full max-w-md rounded-3xl border border-[#eadfce] bg-white p-7 shadow-xl sm:p-9">
        <Link to="/features/hospital-management-system/" className="inline-flex items-center gap-2 text-sm font-bold text-[#8a6547]"><ArrowLeft size={15}/> Hospital Management</Link>
        <div className="mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-[#f7f1e8] text-[#8a6547]"><Hospital size={28}/></div>
        <p className="mt-5 text-[10px] font-black uppercase tracking-[.22em] text-[#9b7654]">Grobaltech healthcare</p>
        <h1 className="mt-2 text-3xl font-black text-slate-950">Hospital staff sign in</h1>
        <p className="mt-2 text-sm leading-6 text-[#766453]">Use your Grobaltech account to access the hospital workspaces assigned to you. Your active hospital membership determines which records you can open.</p>
        {checking && <p role="status" className="mt-5 rounded-xl bg-[#fbf8f3] p-3 text-sm text-[#766453]">Checking your existing session…</p>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 space-y-4">
          <label className="block text-sm font-bold text-slate-700">Email address<input required type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-[#e4d7c8] px-4 py-3 outline-none focus:border-[#9b7654] focus:ring-2 focus:ring-[#9b7654]/15" /></label>
          <label className="block text-sm font-bold text-slate-700">Password<PasswordInput required autoComplete="current-password" value={password} onChange={setPassword} className="mt-1.5 w-full rounded-xl border border-[#e4d7c8] px-4 py-3 outline-none focus:border-[#9b7654] focus:ring-2 focus:ring-[#9b7654]/15" /></label>
          <button disabled={busy || checking} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#8a6547] px-5 py-3.5 font-extrabold text-white transition hover:bg-[#725239] disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in to Hospital Management'} <LogIn size={17}/></button>
        </div>
        <button type="button" onClick={() => void resetPassword()} disabled={checking} className="mt-4 w-full text-xs font-bold text-[#8a6547] hover:underline">Forgot your password?</button>
        <div className="mt-6 flex gap-3 rounded-xl bg-[#f7f1e8] p-3 text-xs leading-5 text-[#76583e]"><ShieldCheck size={17} className="mt-0.5 shrink-0"/><p>Signing in does not automatically grant access to every hospital. Only active memberships assigned to your account are shown.</p></div>
        <p className="mt-5 text-center text-sm text-slate-500">New to Grobaltech? <Link to="/account/register" className="font-bold text-[#8a6547]">Create an account</Link></p>
        <p className="mt-2 text-center text-xs text-slate-400"><Link to="/features/hospital-management-system/apply" className="underline">Apply for hospital onboarding</Link> · <Link to="/account/login?next=/hospital-access" className="underline">Main account sign in</Link></p>
      </form>
    </main>
  </>
}
