import { useEffect, useState, type FormEvent } from 'react'
import PasswordInput from '../../components/PasswordInput'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import FeatureBreadcrumbs from '../../components/FeatureBreadcrumbs'
import LendingOperations from './LendingOperations'
import { loadLendingWorkspaceIdentity } from './shared/services/institutionService'
import { ArrowRight, BadgeCheck, Building2, CircleDollarSign, ClipboardList, CreditCard, Loader2, ShieldCheck, Users } from 'lucide-react'

const field='mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100'
const panel='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'
function Notice({error,success}:{error:string;success:string}){if(error)return <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>;if(success)return <p role="status" className="mb-4 rounded-xl bg-primary-50 p-3 text-sm text-primary-700">{success}</p>;return null}

function Landing(){return <main className="min-h-screen bg-slate-50"><section className="overflow-hidden bg-dark-900 text-white"><div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-28"><div><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-primary-200"><CircleDollarSign size={17}/> GROBALTECH FINANCIAL TECHNOLOGY</span><h1 className="mt-7 text-4xl font-extrabold tracking-tight sm:text-6xl">Lending operations, <span className="text-primary-300">connected.</span></h1><div className="mt-5 h-1.5 w-20 rounded-full bg-primary-400"/><p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">Money Lending brings borrower records, loan applications, inspections, approvals, disbursements and repayments into one secure workspace for your lending institution.</p><div className="mt-9 flex flex-wrap gap-3"><Link to="/features/money-lending/register" className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-7 py-3.5 font-bold text-white shadow-lg shadow-primary-950/20 hover:bg-primary-500">Register institution <ArrowRight size={17}/></Link><Link to="/features/money-lending/login" className="rounded-full border border-white/20 px-7 py-3.5 font-semibold hover:bg-white/10">Sign in</Link></div><p className="mt-5 text-sm text-slate-400">Access is subject to Grobaltech review and activation.</p></div><div className="rounded-3xl border border-white/10 bg-white/[.07] p-5"><div className="rounded-2xl bg-white p-6 text-slate-900"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-primary-700">Money Lending workspace</p><h2 className="mt-1 text-xl font-extrabold">Lending overview</h2></div><span className="rounded-xl bg-primary-50 p-3 text-primary-700"><Building2 size={24}/></span></div><div className="mt-6 grid grid-cols-2 gap-3">{[['Borrowers','Verified customer records'],['Loan portfolio','Applications and balances'],['Repayments','Collections and receipts'],['Branches','Multi-branch operations']].map(([a,b])=><div key={a} className="rounded-xl bg-slate-50 p-4"><p className="font-bold">{a}</p><p className="mt-1 text-xs text-slate-500">{b}</p></div>)}</div><div className="mt-4 flex items-center gap-2 rounded-xl bg-primary-50 p-3 text-xs font-semibold text-primary-800"><ShieldCheck size={16}/> Tenant-isolated institution workspaces</div></div></div></div></section><section className="mx-auto grid max-w-7xl gap-4 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">{[[Users,'Borrower management','KYC, contact details and customer history'],[ClipboardList,'Loan lifecycle','Applications, inspection and decisions'],[CreditCard,'Collections','Disbursement and repayment records'],[BadgeCheck,'Controlled access','Institution approval and staff roles']].map(([Icon,title,body])=>{const I=Icon as typeof Users;return <article key={String(title)} className={panel}><I className="text-primary-600"/><h3 className="mt-3 font-bold">{String(title)}</h3><p className="mt-1 text-sm leading-6 text-slate-500">{String(body)}</p></article>})}</section></main>}

function Register(){
  const [v,setV]=useState({institution_name:'',contact_name:'',email:'',phone:'',country:'Uganda',district:'',physical_address:''});
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [success,setSuccess]=useState('');
  const [signedInUser,setSignedInUser]=useState<{id:string;email:string|null}|null>(null);
  useEffect(()=>{void supabase.auth.getUser().then(({data})=>{if(data.user){setSignedInUser({id:data.user.id,email:data.user.email||null});setV(o=>({...o,email:o.email||data.user.email||''}))}})},[]);
  const set=(k:keyof typeof v,x:string)=>setV(o=>({...o,[k]:x}));
  async function submit(e:FormEvent){
    e.preventDefault();setBusy(true);setError('');setSuccess('');
    if(!signedInUser){window.location.assign('/features/money-lending/login?next=/features/money-lending/register');return}
    const slug=v.institution_name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    const {data:existing,error:lookupError}=await supabase.from('lending_applications').select('id,status').eq('applicant_user_id',signedInUser.id).eq('institution_name',v.institution_name.trim()).maybeSingle();
    if(lookupError){setError(lookupError.message);setBusy(false);return}
    if(existing){setSuccess('Your institution application is already on record. Current status: '+existing.status.replaceAll('_',' ')+'.');setBusy(false);return}
    const {error:insertError}=await supabase.from('lending_applications').insert({
      applicant_user_id:signedInUser.id,institution_name:v.institution_name.trim(),institution_type:'money_lender',
      contact_name:v.contact_name.trim(),email:(signedInUser.email||v.email).trim().toLowerCase(),
      phone:v.phone.trim(),country:v.country.trim()||'Uganda',district:v.district.trim()||null,
      physical_address:v.physical_address.trim()||null,desired_subdomain:slug||null,status:'pending'
    }).select('id').single();
    if(insertError){setError(insertError.message);setBusy(false);return}
    setSuccess('Your institution application has been submitted. Grobaltech will review it before workspace access is activated.');
    setBusy(false);
  }
  return <main className="min-h-screen bg-slate-50 py-12"><div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[.8fr_1.2fr]"><section><Link to="/features/money-lending" className="text-sm font-bold text-primary-600">← Money Lending</Link><h1 className="mt-5 text-4xl font-extrabold text-slate-900">Register your lending institution</h1><p className="mt-4 leading-7 text-slate-600">Use your Grobaltech account to submit the proposed institution and director for review. Grobaltech reviews the details and activates the institution before its staff can use the workspace.</p><ul className="mt-7 space-y-3 text-sm text-slate-600"><li className="flex gap-2"><ShieldCheck className="shrink-0 text-primary-600"/> Separate data and workspace for every lender.</li><li className="flex gap-2"><BadgeCheck className="shrink-0 text-primary-600"/> Director access is assigned only after approval.</li><li className="flex gap-2"><Building2 className="shrink-0 text-primary-600"/> Branches and staff can be configured after activation.</li></ul></section><form onSubmit={submit} className={panel+' p-6 sm:p-8'}><h2 className="text-xl font-extrabold">Institution application</h2><p className="mb-5 mt-1 text-sm text-slate-500">{signedInUser?'You are signed in. Submit the institution application using this account.':'Sign in with your Grobaltech account before submitting this application.'}</p><Notice error={error} success={success}/><fieldset disabled={busy||Boolean(success)} className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-bold sm:col-span-2">Institution / company name *<input required className={field} value={v.institution_name} onChange={e=>set('institution_name',e.target.value)}/></label><label className="text-xs font-bold">Proposed director's name *<input required className={field} value={v.contact_name} onChange={e=>set('contact_name',e.target.value)}/></label><label className="text-xs font-bold">Email address *<input required type="email" readOnly={Boolean(signedInUser)} className={field} value={v.email} onChange={e=>set('email',e.target.value)}/></label><label className="text-xs font-bold">Phone / WhatsApp *<input required className={field} value={v.phone} onChange={e=>set('phone',e.target.value)}/></label><label className="text-xs font-bold">Country<input required className={field} value={v.country} onChange={e=>set('country',e.target.value)}/></label><label className="text-xs font-bold">District / region<input className={field} value={v.district} onChange={e=>set('district',e.target.value)}/></label><label className="text-xs font-bold">Physical address<input className={field} value={v.physical_address} onChange={e=>set('physical_address',e.target.value)}/></label></fieldset><button disabled={busy||Boolean(success)} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 font-bold text-white disabled:opacity-60">{busy?<Loader2 className="animate-spin" size={17}/>:<ArrowRight size={17}/>} Submit institution application</button><p className="mt-4 text-center text-xs text-slate-400">By submitting, you request review and activation by Grobaltech Technologies.</p>{!signedInUser&&<p className="mt-3 text-center text-sm text-slate-500">Need a Grobaltech account? <Link className="font-bold text-primary-600" to="/account/register">Create one</Link> · <Link className="font-bold text-primary-600" to="/features/money-lending/login?next=/features/money-lending/register">Sign in</Link></p>}</form></div></main>
}

function Login(){
  const navigate=useNavigate()
  const nextPath=new URLSearchParams(window.location.search).get('next')==='/features/money-lending/register'?'/features/money-lending/register':''
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [checking,setChecking]=useState(true)
  const [signedIn,setSignedIn]=useState(false)

  useEffect(()=>{
    let alive=true
    void supabase.auth.getSession().then(async ({data,error:sessionError})=>{
      if(!alive)return
      if(sessionError){setError(sessionError.message);setChecking(false);return}
      if(!data.session){setChecking(false);return}
      setEmail(data.session.user.email||'')
      const identity=await loadLendingWorkspaceIdentity()
      if(!alive)return
      if(identity.institution&&!identity.error){navigate('/features/money-lending/workspace',{replace:true});return}
      if(nextPath==='/features/money-lending/register'){navigate(nextPath,{replace:true});return}
      setSignedIn(true)
      setError('You are signed in, but this account is not yet assigned to an active Money Lending institution. Submit an institution application or ask your institution director to invite you.')
      setChecking(false)
    })
    return ()=>{alive=false}
  },[navigate])

  async function submit(e:FormEvent){
    e.preventDefault()
    setBusy(true);setError('')
    const {error:signInError}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password})
    if(signInError){setError(signInError.message);setBusy(false);return}
    const identity=await loadLendingWorkspaceIdentity()
    if(identity.institution&&!identity.error){navigate('/features/money-lending/workspace',{replace:true});return}
    if(nextPath==='/features/money-lending/register'){navigate(nextPath,{replace:true});return}
    setSignedIn(true)
    setError(identity.error||'Your account does not yet have access to an active Money Lending institution. Submit an institution application or ask your institution director to invite you.')
    setBusy(false)
  }

  return <main className="grid min-h-[75vh] place-items-center bg-slate-50 px-4 py-12">
    <div className="w-full max-w-md">
      <form onSubmit={submit} className={panel+' p-7 sm:p-8'}>
        <Link to="/features/money-lending" className="text-sm font-bold text-primary-600">← Money Lending</Link>
        <div className="mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-primary-50 text-primary-700"><Building2 size={27}/></div>
        <p className="mt-5 text-xs font-black uppercase tracking-[.18em] text-primary-700">Money Lending workspace</p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-950">Sign in to your institution</h1>
        <p className="mb-5 mt-2 text-sm leading-6 text-slate-500">Use the same Grobaltech account registered or invited by your lending institution.</p>
        {checking&&<p role="status" className="mb-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-500">Checking your existing session…</p>}
        <Notice error={error} success=""/>
        <fieldset disabled={busy||checking||signedIn} className="space-y-4">
          <label className="block text-xs font-bold text-slate-700">Email address<input required type="email" autoComplete="username" className={field} value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
          <label className="block text-xs font-bold text-slate-700">Password<PasswordInput required autoComplete="current-password" className={field} value={password} onChange={setPassword} placeholder="Enter your password"/></label>
          <button disabled={busy||checking||signedIn} className="w-full rounded-xl bg-primary-600 px-5 py-3 font-bold text-white transition hover:bg-primary-700 disabled:opacity-60">{busy?'Signing in…':'Sign in to Money Lending'}</button>
        </fieldset>
        {signedIn&&<Link to="/features/money-lending/register" className="mt-4 block w-full rounded-xl bg-primary-50 px-4 py-3 text-center text-sm font-bold text-primary-800 hover:bg-primary-100">Apply for a lending institution</Link>}
        <div className="mt-6 border-t border-slate-100 pt-5 text-center">
          <p className="text-sm text-slate-500">Don't have a Grobaltech account? <Link className="font-bold text-primary-700" to="/account/register">Create one</Link></p>
          <p className="mt-3 text-sm text-slate-500">Need to apply for a lending institution? <Link className="font-bold text-primary-700" to="/features/money-lending/register">Start an application</Link></p>
          <p className="mt-3 text-xs text-slate-400"><Link className="underline" to="/account/login?next=/features/money-lending/workspace">Use the main Grobaltech sign-in</Link></p>
        </div>
      </form>
    </div>
  </main>
}

function Workspace(){return <LendingOperations/>}

function PlatformAdmin(){
  const [rows,setRows]=useState<any[]>([]);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState('');
  const [loading,setLoading]=useState(true);
  async function load(){
    setLoading(true);setError('');
    const {data,error}=await supabase.from('grobaltech_applications')
      .select('id,user_id,feature_key,application_name,status,details,source_record_id,source_table,created_at,provisioning_status,tenant_slug,access_url,github_folder_path,provisioning_error')
      .eq('feature_key','money_lending').order('created_at',{ascending:false});
    if(error)setError(error.message);else setRows(data||[]);
    setLoading(false);
  }
  useEffect(()=>{void load()},[]);
  async function provision(row:any){
    setBusy(row.id);setError('');setNotice('');
    const {data,error}=await supabase.functions.invoke('provision-company-github',{body:{application_id:row.id}});
    let failure=data?.error||'';
    if(error){
      failure=error.message||'Request failed';
      const context=(error as any).context;
      if(context&&typeof context.json==='function'){
        try{const payload=await context.json();failure=[payload.error,payload.diagnostic,payload.project_host&&('Function project: '+payload.project_host)].filter(Boolean).join(' · ')||failure}catch{}
      }
    }
    await load();
    if(error||data?.error)setError('Application is approved, but company provisioning failed: '+(failure||'Unknown error'));
    else setNotice('Company workspace provisioned successfully: '+(data?.path||row.github_folder_path||'GitHub folder')+' · '+(data?.access_url||row.access_url||''));
    setBusy('');
  }
  async function approve(row:any){
    if(row.source_table!=='lending_applications'||!row.source_record_id){setError('This application is missing its linked lending record. Please contact platform support.');return}
    setBusy(row.id);setError('');setNotice('');
    const {error}=await supabase.rpc('approve_lending_application',{p_application_id:row.source_record_id});
    if(error){setError(error.message);setBusy('');return}
    const {data:central,error:lookupError}=await supabase.from('grobaltech_applications').select('id,status').eq('id',row.id).maybeSingle();
    let approvalError='';
    if(lookupError||central?.status!=='approved'){
      approvalError='Lender approved. Grobaltech status is still synchronising; refresh and use the provisioning retry action shortly.';
    }else{
      const {data,error:provisionError}=await supabase.functions.invoke('provision-company-github',{body:{application_id:row.id}});
      if(provisionError||data?.error)approvalError='Lender approved, but company provisioning failed: '+(data?.error||provisionError?.message||'Unknown error');
      else setNotice('Lender approved and company workspace provisioned: '+(data?.path||'GitHub folder')+' · '+(data?.access_url||''));
    }
    await load();
    if(approvalError)setError(approvalError);
    setBusy('');
  }
  return <main className="min-h-screen bg-slate-50 p-4 sm:p-8"><div className="mx-auto max-w-6xl"><Link to="/platform" className="text-sm font-bold text-primary-600">← Platform dashboard</Link><div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-extrabold">Money Lending institution applications</h1><p className="mt-2 text-sm text-slate-500">Central Grobaltech application queue · {rows.length} request(s)</p></div><button onClick={()=>void load()} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700">Refresh applications</button></div>
  <Notice error={error} success={notice}/>
  <section className={panel+' mt-6'}>{loading?<p className="py-8 text-center text-sm text-slate-500">Loading applications…</p>:rows.map(a=>{const d=a.details||{};const status=String(a.status||'pending').toLowerCase();const provisioning=String(a.provisioning_status||'not_started').replaceAll('_',' ');return <article key={a.id} className="border-b border-slate-100 py-5 last:border-0"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><p className="font-bold">{a.application_name||d.institution_name||'Money lending application'}</p><p className="mt-1 text-xs text-slate-500">{d.contact_name||'Contact not supplied'} · {d.email||'No email'} · {d.phone||'No phone'}</p><p className="mt-1 text-xs text-slate-500">{[d.country,d.district,d.physical_address].filter(Boolean).join(' · ')||'Location not supplied'}</p><p className="mt-2 text-xs text-slate-400">Submitted {a.created_at?new Date(a.created_at).toLocaleString():'—'} · {status.replaceAll('_',' ')}</p>{status==='approved'&&<div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><p><strong>Company provisioning:</strong> {provisioning}</p>{a.tenant_slug&&<p className="mt-1"><strong>Tenant:</strong> {a.tenant_slug}</p>}{a.access_url&&<p className="mt-1 break-all"><strong>Workspace URL:</strong> {a.access_url}</p>}{a.github_folder_path&&<p className="mt-1 break-all"><strong>GitHub folder:</strong> {a.github_folder_path}</p>}{a.provisioning_error&&<p className="mt-1 text-rose-700"><strong>Provisioning error:</strong> {a.provisioning_error}</p>}</div>}</div><div className="flex shrink-0 flex-wrap gap-2">{status!=='approved'&&status!=='rejected'&&<button disabled={busy===a.id} onClick={()=>void approve(a)} className="rounded-lg bg-primary-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{busy===a.id?'Approving…':'Approve & activate'}</button>}{status==='approved'&&<button disabled={busy===a.id} onClick={()=>void provision(a)} className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-2 text-xs font-bold text-primary-700 disabled:opacity-50">{busy===a.id?'Provisioning…':'Create / retry company workspace'}</button>}</div></div></article>})}{!loading&&!rows.length&&<p className="py-8 text-center text-sm text-slate-500">No Money Lending applications yet.</p>}</section><p className="mt-4 text-xs text-slate-400">Approval activates the lender record. Company workspace provisioning is tracked separately and can be safely retried without approving the application again.</p></div></main>
}

export default function MoneyLending(){
  const { pathname } = useLocation()
  const rawPath = pathname.replace(/\/+$/,'') || '/'
  const path = rawPath.replace(/^\/money-lending(?=\/|$)/, '/features/money-lending')
  if(path==='/platform/money-lending') return <PlatformAdmin/>
  if(path==='/features/money-lending/register') return <><FeatureBreadcrumbs/><Register/></>
  if(path==='/features/money-lending/login') return <><FeatureBreadcrumbs/><Login/></>
  if(path==='/features/money-lending/workspace'||path.startsWith('/features/money-lending/workspace/')) return <Workspace/>
  return <><FeatureBreadcrumbs/><Landing/></>
}