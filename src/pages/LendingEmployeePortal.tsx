import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Building2, LockKeyhole, LogIn, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { loadLendingWorkspaceIdentity } from '../features/money-lending/shared/services/institutionService'
import LendingOperations from '../features/money-lending/LendingOperations'

type Site={slug:string;institution_name:string;logo_url:string|null;primary_color:string|null}
export default function LendingEmployeePortal({slugOverride}:{slugOverride?:string}={}){
  const params=useParams()
  const navigate=useNavigate()
  const slug=slugOverride||params.slug||''
  const [site,setSite]=useState<Site|null>(null)
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [authorised,setAuthorised]=useState(false)
  const [identityLabel,setIdentityLabel]=useState('')
  const [error,setError]=useState('')


  const slugPart=(value:string)=>value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
  const employeePath=(identity:Awaited<ReturnType<typeof loadLendingWorkspaceIdentity>>)=>{
    const name=slugPart(identity.staffProfile?.full_name || 'director')
    if(identity.role==='director') return '/lending/'+slug+'/employee/director/'+name
    return '/lending/'+slug+'/'+slugPart(identity.branchName||'')+'/employee/'+slugPart(identity.staffProfile?.job_title||identity.staffProfile?.role||identity.role)+'/'+name
  }
  useEffect(()=>{const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{if(!session){setAuthorised(false);setIdentityLabel('')}});return()=>subscription.unsubscribe()},[])

  useEffect(()=>{
    let live=true
    void (async()=>{
      const {data}=await supabase.from('lending_public_site_directory').select('slug,institution_name,logo_url,primary_color').eq('slug',slug).maybeSingle()
      if(!live)return
      if(data){
        setSite(data as Site)
        const {data:{user}}=await supabase.auth.getUser()
        if(user){
          setEmail(user.email||'')
          const identity=await loadLendingWorkspaceIdentity(slug)
          if(!live)return

          if(identity.institution&&!identity.error){
            if(identity.role!=='director'&&!identity.branchName)setError('Your branch assignment could not be verified.')
            else {
              setIdentityLabel((identity.staffProfile?.full_name||user.email||'Director')+' · '+(identity.role==='director'?'Director':identity.staffProfile?.job_title||identity.staffProfile?.role||identity.role)+' · '+(identity.role==='director'?'All branches':identity.branchName))
              setAuthorised(true)
              const canonical=employeePath(identity)
              if(window.location.pathname!==canonical) navigate(canonical,{replace:true})
            }
          }
          else setError(identity.error||'This account is not authorised to administer this institution.')
        }
      }
      setLoading(false)
    })()
    return()=>{live=false}
  },[slug])

  async function signIn(event:FormEvent){
    event.preventDefault()
    setBusy(true);setError('')
    const {error:signInError}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password})
    if(signInError){setError(signInError.message);setBusy(false);return}
    const identity=await loadLendingWorkspaceIdentity(slug)
    if(identity.error||!identity.institution){
      setError(identity.error||'This account is not authorised to administer this institution.')
      setBusy(false)
      return
    }

    if(identity.role!=='director'&&!identity.branchName){setError('Your branch assignment could not be verified.');setBusy(false);return}
    setIdentityLabel((identity.staffProfile?.full_name||email)+' · '+(identity.role==='director'?'Director':identity.staffProfile?.job_title||identity.staffProfile?.role||identity.role)+' · '+(identity.role==='director'?'All branches':identity.branchName))
    setAuthorised(true)
    const canonical=employeePath(identity)
    if(window.location.pathname!==canonical) navigate(canonical,{replace:true})
    setBusy(false)
  }

  if(loading)return <main className="grid min-h-screen place-items-center text-sm text-slate-500">Loading employee access…</main>
  if(!site)return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-2xl font-black">Employee portal unavailable</h1><p className="mt-2 text-sm text-slate-500">This institution website could not be found.</p></div></main>
  if(authorised)return <><div className="border-b bg-white px-4 py-2 text-center text-xs font-semibold text-slate-500">{identityLabel}</div><LendingOperations institutionSlug={slug}/></>
  const primary=site.primary_color||'#462396'
  return <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-12"><section className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-sm sm:p-9">
    <Link to={window.location.pathname.startsWith('/lending/')?'/lending/'+slug:'/'} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500">← {site.institution_name}</Link>
    <div className="mt-6 flex items-center gap-3">{site.logo_url?<img src={site.logo_url} alt="" className="h-12 w-12 rounded-xl object-contain"/>:<span className="grid h-12 w-12 place-items-center rounded-xl text-white" style={{background:primary}}><Building2/></span>}<div><p className="text-xs font-bold uppercase tracking-widest" style={{color:primary}}>Secure employee access</p><h1 className="text-2xl font-black">{site.institution_name}</h1></div></div>
    <p className="mt-5 text-sm leading-6 text-slate-500">Sign in to the institution administration portal. Access is granted only to active staff members assigned to this institution.</p>
    {error&&<p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <form onSubmit={signIn} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold">Email address<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3"/></label>
      <label className="block text-sm font-semibold">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3"/></label>
      <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-bold text-white disabled:opacity-60" style={{background:primary}}><LogIn size={17}/>{busy?'Signing in…':'Sign in to administration'}</button>
    </form>
    <div className="mt-5 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500"><LockKeyhole size={15}/><ShieldCheck size={15}/> Institution-specific access and role permissions apply.</div>
  </section></main>
}
