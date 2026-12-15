import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, ShieldCheck } from 'lucide-react'
import FeatureBreadcrumbs from '../../../components/FeatureBreadcrumbs'
import { supabase } from '../../../lib/supabase'

type FormValues = { company_name:string; business_category:string; contact_name:string; phone:string; country:string; district:string; address:string; notes:string }
const initial:FormValues={company_name:'',business_category:'Retail / supermarket',contact_name:'',phone:'',country:'Uganda',district:'',address:'',notes:''}
const field='mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-primary-500'

export default function BusinessSuiteApplication(){
 const [userId,setUserId]=useState<string|null>(null)
 const [email,setEmail]=useState('')
 const [form,setForm]=useState<FormValues>(initial)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [success,setSuccess]=useState('')
 useEffect(()=>{void supabase.auth.getUser().then(({data})=>{setUserId(data.user?.id||null);setEmail(data.user?.email||'')})},[])
 const update=(key:keyof FormValues,value:string)=>setForm(current=>({...current,[key]:value}))
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setError('');setSuccess('')
  if(!userId){setError('Sign in with your Grobaltech account before submitting.');return}
  setBusy(true)
  const {error:insertError}=await supabase.from('grobaltech_applications').insert({
   user_id:userId,feature_key:'business_suite',application_name:form.company_name.trim(),status:'pending',
   details:{company_name:form.company_name.trim(),business_category:form.business_category,contact_name:form.contact_name.trim(),contact_email:email,phone:form.phone.trim(),country:form.country.trim(),district:form.district.trim(),address:form.address.trim(),notes:form.notes.trim()}
  })
  if(insertError)setError(insertError.message)
  else{setSuccess('Your Business Suite application has been submitted. Grobaltech will review it before activating your workspace.');setForm(initial)}
  setBusy(false)
 }
 return <><FeatureBreadcrumbs/><main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6"><div className="mx-auto max-w-3xl"><Link to="/features/business-suite" className="text-sm font-bold text-primary-600">← Business Suite</Link><section className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9"><div className="flex items-start gap-4"><span className="rounded-2xl bg-primary-50 p-3 text-primary-700"><BriefcaseBusiness size={25}/></span><div><p className="text-xs font-bold uppercase tracking-wider text-primary-700">Business onboarding</p><h1 className="mt-2 text-3xl font-extrabold text-slate-900">Apply for a Business Suite workspace</h1><p className="mt-2 text-sm leading-6 text-slate-500">Submit your organisation details for Grobaltech review. Workspace access is activated only after approval.</p></div></div><div className="mt-5 flex gap-3 rounded-2xl bg-primary-50 p-4 text-sm leading-6 text-primary-800"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0"/><p>Each approved organisation receives its own tenant workspace. Your business records remain isolated from other organisations.</p></div>{!userId?<div className="mt-7 rounded-2xl border border-slate-200 p-5"><p className="font-bold text-slate-900">A Grobaltech account is required</p><p className="mt-2 text-sm text-slate-500">Sign in or create an account, then return here to submit your application.</p><div className="mt-4 flex flex-wrap gap-3"><Link to="/account/login?next=/features/business-suite/apply" className="rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Sign in</Link><Link to="/account/register" className="rounded-full border border-primary-200 px-5 py-3 text-sm font-bold text-primary-700">Create account</Link></div></div>:<form onSubmit={submit} className="mt-7 space-y-4"><p className="text-sm text-slate-500">Signed in as <strong className="text-slate-800">{email}</strong></p><div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-bold text-slate-700 sm:col-span-2">Business / organisation name *<input required minLength={2} className={field} value={form.company_name} onChange={e=>update('company_name',e.target.value)}/></label><label className="text-xs font-bold text-slate-700">Business category *<select required className={field} value={form.business_category} onChange={e=>update('business_category',e.target.value)}>{['Retail / supermarket','Restaurant / hospitality','Auto service centre / dealership','Wholesale / distribution','Other business'].map(x=><option key={x}>{x}</option>)}</select></label><label className="text-xs font-bold text-slate-700">Authorised contact person *<input required className={field} value={form.contact_name} onChange={e=>update('contact_name',e.target.value)}/></label><label className="text-xs font-bold text-slate-700">Contact phone *<input required type="tel" className={field} value={form.phone} onChange={e=>update('phone',e.target.value)}/></label><label className="text-xs font-bold text-slate-700">Country *<input required className={field} value={form.country} onChange={e=>update('country',e.target.value)}/></label><label className="text-xs font-bold text-slate-700">District / region<input className={field} value={form.district} onChange={e=>update('district',e.target.value)}/></label><label className="text-xs font-bold text-slate-700">Physical address<input className={field} value={form.address} onChange={e=>update('address',e.target.value)}/></label></div><label className="block text-xs font-bold text-slate-700">Additional information<textarea rows={4} className={field} value={form.notes} onChange={e=>update('notes',e.target.value)}/></label>{error&&<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{success&&<p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}<button disabled={busy||Boolean(success)} className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-7 py-3 text-sm font-bold text-white disabled:opacity-50">{busy?'Submitting…':'Submit Business Suite application'}<ArrowRight size={16}/></button></form>}</section></div></main></>
}
