import { useState, type FormEvent } from 'react'
import PasswordInput from '../components/PasswordInput'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Building2, LogIn, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function PlatformLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (authError || !data.user) {
      setError(authError?.message || 'Unable to sign in.')
      setBusy(false)
      return
    }
    const { data: admin, error: adminError } = await supabase
      .from('platform_admins').select('role,active').eq('user_id', data.user.id).maybeSingle()
    if (adminError || !admin?.active) {
      await supabase.auth.signOut()
      setError('This account is not authorised for Grobaltech Technologies administration. School accounts must use their school portal sign-in.')
      setBusy(false)
      return
    }
    navigate('/platform', { replace: true })
  }

  return <main className="relative grid min-h-screen place-items-center overflow-hidden bg-slate-50 px-4 py-12">
    <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary-100 blur-3xl"/>
    <div className="pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-indigo-100 blur-3xl"/>
    <form onSubmit={submit} className="relative w-full max-w-md rounded-[30px] border border-slate-200 bg-white p-8 shadow-2xl shadow-slate-900/10 sm:p-10">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-700"><Building2 size={28}/></div>
      <p className="text-[10px] font-black uppercase tracking-[.22em] text-primary-700">Grobaltech Technologies</p>
      <h1 className="mt-2 text-3xl font-black text-slate-950">Staff & administrator login</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">Sign in to the Grobaltech corporate control centre. Access is limited to accounts provisioned by an authorised platform administrator.</p>
      {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-6 space-y-4">
        <label className="block text-sm font-bold text-slate-700">Work email<input className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-primary-500 focus:ring-4 focus:ring-primary-100" type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username"/></label>
        <label className="block text-sm font-bold text-slate-700">Password<PasswordInput className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-primary-500 focus:ring-4 focus:ring-primary-100" value={password} onChange={setPassword} required autoComplete="current-password" /></label>
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary-600 px-5 py-3.5 font-extrabold text-white transition hover:bg-primary-700 disabled:opacity-60">{busy?'Signing in…':'Sign in to Grobaltech'} <LogIn size={17}/></button>
      </div>
      <div className="mt-6 flex items-center justify-between gap-3 text-xs font-bold text-slate-500"><Link to="/" className="inline-flex items-center gap-1 hover:text-primary-700"><ArrowLeft size={14}/> Corporate home</Link><span className="inline-flex items-center gap-1 text-slate-400"><ShieldCheck size={14}/> Restricted access</span></div>
      <p className="mt-6 text-center text-[11px] leading-5 text-slate-400">Need a Grobaltech staff account? Contact the platform administrator. School directors, staff, parents and learners should use their school's portal login.</p>
    </form>
  </main>
}
