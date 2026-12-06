import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, UserRound } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

export default function AccountRegister() {
  const navigate = useNavigate()
  const [fullName,setFullName]=useState('')
  const [email,setEmail]=useState('')
  const [phone,setPhone]=useState('')
  const [password,setPassword]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError('');setMessage('')
    if(!isSupabaseConfigured){setError('The Grobaltech account service is not configured. Please contact support.');setBusy(false);return}
    const {data,error}=await supabase.auth.signUp({email:email.trim().toLowerCase(),password,options:{data:{full_name:fullName.trim(),phone:phone.trim(),account_type:'grobaltech_customer'},emailRedirectTo:window.location.origin+'/auth/complete?next=/my-account'}})
    if(error){setError(error.message);setBusy(false);return}
    if(data.user && !data.user.identities?.length){setError('An account already exists with this email. Please sign in instead.');setBusy(false);return}
    if(data.session){navigate('/my-account',{replace:true});return}
    setMessage('Your account has been created. Check your email to confirm your address, then sign in to manage your applications.')
    setBusy(false)
  }
  return <main className="grid min-h-[75vh] place-items-center bg-slate-50 px-4 py-12"><form onSubmit={submit} className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-xl sm:p-9"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary-50 text-primary-700"><UserRound size={27}/></span><p className="mt-6 text-xs font-black uppercase tracking-[.2em] text-primary-700">Grobaltech account</p><h1 className="mt-2 text-3xl font-black text-slate-950">Create your account</h1><p className="mt-2 text-sm leading-6 text-slate-500">One account to apply for and manage all Grobaltech services.</p>{error&&<p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message&&<p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}<div className="mt-6 space-y-4"><label className="block text-sm font-semibold text-slate-700">Full name<input required autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label><label className="block text-sm font-semibold text-slate-700">Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label><label className="block text-sm font-semibold text-slate-700">Phone number<input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label><label className="block text-sm font-semibold text-slate-700">Password<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label><button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary-600 px-5 py-3.5 font-bold text-white hover:bg-primary-700 disabled:opacity-60">{busy?'Creating account…':'Create Grobaltech account'} <ArrowRight size={17}/></button></div><p className="mt-6 text-center text-sm text-slate-500">Already have an account? <Link to="/account/login" className="font-bold text-primary-700">Sign in</Link></p><p className="mt-4 text-center text-xs text-slate-400">Grobaltech customer accounts are separate from school portal and platform administrator accounts.</p></form></main>
}
