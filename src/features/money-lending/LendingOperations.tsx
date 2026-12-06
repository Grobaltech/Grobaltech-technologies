import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Users, FilePlus2, Search, ArrowLeft, Loader2 } from 'lucide-react'

type Institution={id:string;name:string;slug:string;status:string}
type Borrower={id:string;borrower_number:string|null;full_name:string;phone:string;email:string|null;district:string|null;kyc_status:string}
type Product={id:string;name:string;min_amount:number;max_amount:number;currency_code:string;term_days:number;interest_method:string;interest_rate:number}
const input='mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary-500'
const card='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'
const money=(n:number,c='UGX')=>new Intl.NumberFormat('en-UG',{style:'currency',currency:c,maximumFractionDigits:0}).format(n)
export default function LendingOperations(){
 const navigate=useNavigate()
 const [institution,setInstitution]=useState<Institution|null>(null)
 const [userId,setUserId]=useState('')
 const [borrowers,setBorrowers]=useState<Borrower[]>([])
 const [products,setProducts]=useState<Product[]>([])
 const [tab,setTab]=useState<'borrowers'|'applications'>('borrowers')
 const [search,setSearch]=useState('')
 const [showBorrower,setShowBorrower]=useState(false)
 const [showLoan,setShowLoan]=useState(false)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const [b,setB]=useState({full_name:'',phone:'',email:'',national_id:'',date_of_birth:'',sex:'',occupation:'',employer:'',monthly_income:'',district:'',address:'',next_name:'',next_phone:'',next_relation:''})
 const [l,setL]=useState({borrower_id:'',product_id:'',principal:'',purpose:'',applied_on:new Date().toISOString().slice(0,10)})
 async function load(){
  setError('')
  const {data:auth}=await supabase.auth.getUser()
  if(!auth.user){navigate('/features/money-lending/login',{replace:true});return}
  setUserId(auth.user.id)
  const {data:member,error:memberError}=await supabase.from('lending_members').select('institution_id,role').eq('user_id',auth.user.id).eq('active',true).limit(1).maybeSingle()
  if(memberError){setError(memberError.message);return}
  if(!member){setError('This account is not assigned to an active lending institution.');return}
  const {data:inst,error:instError}=await supabase.from('lending_institutions').select('id,name,slug,status').eq('id',member.institution_id).maybeSingle()
  if(instError||!inst){setError(instError?.message||'Institution not found');return}
  setInstitution(inst as Institution)
  const [br,pr]=await Promise.all([
   supabase.from('lending_borrowers').select('id,borrower_number,full_name,phone,email,district,kyc_status').eq('institution_id',inst.id).order('created_at',{ascending:false}),
   supabase.from('lending_loan_products').select('id,name,min_amount,max_amount,currency_code,term_days,interest_method,interest_rate').eq('institution_id',inst.id).eq('active',true).order('name')
  ])
  if(br.error)setError(br.error.message);else setBorrowers((br.data||[]) as Borrower[])
  if(pr.error)setError(pr.error.message);else setProducts((pr.data||[]) as Product[])
 }
 useEffect(()=>{void load()},[])
 const visible=useMemo(()=>borrowers.filter(x=>(x.full_name+' '+x.phone+' '+(x.borrower_number||'')).toLowerCase().includes(search.toLowerCase())),[borrowers,search])
 async function saveBorrower(e:FormEvent){
  e.preventDefault();if(!institution)return
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_borrowers').insert({institution_id:institution.id,full_name:b.full_name.trim(),phone:b.phone.trim(),email:b.email.trim()||null,national_id:b.national_id.trim()||null,date_of_birth:b.date_of_birth||null,sex:b.sex||null,occupation:b.occupation.trim()||null,employer:b.employer.trim()||null,monthly_income:b.monthly_income?Number(b.monthly_income):null,district:b.district.trim()||null,address:b.address.trim()||null,next_of_kin:b.next_name?{name:b.next_name,phone:b.next_phone,relationship:b.next_relation}: {},kyc_status:'pending',created_by:userId})
  if(error)setError(error.message);else{setMessage('Borrower registered successfully.');setShowBorrower(false);setB({full_name:'',phone:'',email:'',national_id:'',date_of_birth:'',sex:'',occupation:'',employer:'',monthly_income:'',district:'',address:'',next_name:'',next_phone:'',next_relation:''});await load()}
  setBusy(false)
 }
 async function saveLoan(e:FormEvent){
  e.preventDefault();if(!institution)return
  const p=products.find(x=>x.id===l.product_id)
  const amount=Number(l.principal)
  if(!p||amount<p.min_amount||amount>p.max_amount){setError('Choose a loan product and enter an amount within its approved range.');return}
  const interest=p.interest_method==='flat'?amount*Number(p.interest_rate)/100:amount*Number(p.interest_rate)/100
  const total=amount+interest
  const due=new Date(l.applied_on+'T12:00:00');due.setDate(due.getDate()+p.term_days)
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_loans').insert({institution_id:institution.id,borrower_id:l.borrower_id,product_id:p.id,principal:amount,currency_code:p.currency_code,interest_amount:interest,fees_amount:0,total_due:total,amount_paid:0,outstanding_balance:total,applied_on:l.applied_on,due_date:due.toISOString().slice(0,10),status:'pending',channel:'manual',purpose:l.purpose.trim()||null,application_data:{submitted_from:'institution_workspace'},created_by:userId})
  if(error)setError(error.message);else{setMessage('Loan application recorded and queued for review.');setShowLoan(false);setTab('applications');await load()}
  setBusy(false)
 }
 if(!institution&&!error)return <main className="min-h-screen grid place-items-center text-slate-500"><Loader2 className="animate-spin mr-2"/>Loading lending operations…</main>
 return <main className="min-h-screen bg-slate-50"><header className="border-b bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5"><div><Link to="/features/money-lending/workspace" className="text-xs font-bold text-primary-600">MONEY LENDING</Link><h1 className="mt-1 text-xl font-extrabold">{institution?.name||'Lending workspace'}</h1></div><button onClick={()=>void supabase.auth.signOut().then(()=>navigate('/features/money-lending'))} className="text-sm font-semibold">Sign out</button></div></header>
 <div className="mx-auto max-w-7xl px-4 py-7"><Link to="/features/money-lending/workspace" className="inline-flex items-center gap-2 text-sm text-primary-700"><ArrowLeft size={16}/> Overview</Link>
 {error&&<p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{message&&<p role="status" className="mt-4 rounded-xl bg-primary-50 p-3 text-sm text-primary-700">{message}</p>}
 {institution&&<><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-slate-500">Operations</p><h2 className="text-3xl font-extrabold">Borrowers & loan applications</h2><p className="mt-1 text-sm text-slate-500">Records are restricted to your lending institution.</p></div><div className="flex gap-2"><button onClick={()=>{setShowBorrower(true);setShowLoan(false)}} className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white">+ Register borrower</button><button onClick={()=>{setShowLoan(true);setShowBorrower(false)}} disabled={!borrowers.length||!products.length} className="rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-sm font-bold text-primary-700 disabled:opacity-40">+ New loan application</button></div></div>
 <div className="mt-6 flex gap-2 border-b"><button onClick={()=>setTab('borrowers')} className={'px-4 py-3 text-sm font-bold '+(tab==='borrowers'?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>Borrowers ({borrowers.length})</button><button onClick={()=>setTab('applications')} className={'px-4 py-3 text-sm font-bold '+(tab==='applications'?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>Loan applications</button></div>
 {showBorrower&&<form onSubmit={saveBorrower} className={card+' mt-5'}><h3 className="text-lg font-extrabold">Register a loan applicant / borrower</h3><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[['Full name *','full_name'],['Phone number *','phone'],['Email','email'],['National ID / NIN','national_id'],['Date of birth','date_of_birth'],['Occupation','occupation'],['Employer / business','employer'],['Monthly income (UGX)','monthly_income'],['District','district'],['Residential address','address']].map(([label,key])=><label key={key} className="text-xs font-bold">{label}<input required={key==='full_name'||key==='phone'} type={key==='date_of_birth'?'date':key==='monthly_income'?'number':'text'} min={key==='monthly_income'?'0':undefined} className={input} value={(b as any)[key]} onChange={e=>setB(v=>({...v,[key]:e.target.value}))}/></label>)}<label className="text-xs font-bold">Sex<select className={input} value={b.sex} onChange={e=>setB(v=>({...v,sex:e.target.value}))}><option value="">Select</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></label><label className="text-xs font-bold">Next of kin name<input className={input} value={b.next_name} onChange={e=>setB(v=>({...v,next_name:e.target.value}))}/></label><label className="text-xs font-bold">Next of kin phone<input className={input} value={b.next_phone} onChange={e=>setB(v=>({...v,next_phone:e.target.value}))}/></label><label className="text-xs font-bold">Relationship<input className={input} value={b.next_relation} onChange={e=>setB(v=>({...v,next_relation:e.target.value}))}/></label></div><div className="mt-4 flex gap-2"><button disabled={busy} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy?'Saving…':'Save borrower'}</button><button type="button" onClick={()=>setShowBorrower(false)} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div></form>}
 {showLoan&&<form onSubmit={saveLoan} className={card+' mt-5'}><h3 className="text-lg font-extrabold">Create loan application</h3><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold">Borrower *<select required className={input} value={l.borrower_id} onChange={e=>setL(v=>({...v,borrower_id:e.target.value}))}><option value="">Select borrower</option>{borrowers.map(x=><option key={x.id} value={x.id}>{x.full_name} · {x.phone}</option>)}</select></label><label className="text-xs font-bold">Loan product *<select required className={input} value={l.product_id} onChange={e=>setL(v=>({...v,product_id:e.target.value}))}><option value="">Select product</option>{products.map(x=><option key={x.id} value={x.id}>{x.name} ({money(x.min_amount,x.currency_code)}–{money(x.max_amount,x.currency_code)})</option>)}</select></label><label className="text-xs font-bold">Amount requested *<input required type="number" min="1" className={input} value={l.principal} onChange={e=>setL(v=>({...v,principal:e.target.value}))}/></label><label className="text-xs font-bold">Application date *<input required type="date" className={input} value={l.applied_on} onChange={e=>setL(v=>({...v,applied_on:e.target.value}))}/></label><label className="text-xs font-bold sm:col-span-2">Loan purpose<textarea className={input} rows={3} value={l.purpose} onChange={e=>setL(v=>({...v,purpose:e.target.value}))}/></label></div><p className="mt-3 text-xs text-slate-500">Applications are saved as pending. Approval and disbursement are separate controlled steps.</p><div className="mt-4 flex gap-2"><button disabled={busy} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy?'Saving…':'Submit application'}</button><button type="button" onClick={()=>setShowLoan(false)} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div></form>}
 {tab==='borrowers'?<section className={card+' mt-5'}><div className="mb-4 flex items-center justify-between gap-3"><h3 className="font-bold">Registered borrowers</h3><div className="relative"><Search className="absolute left-3 top-2.5 text-slate-400" size={16}/><input className="rounded-xl border py-2 pl-9 pr-3 text-sm" placeholder="Search name or phone" value={search} onChange={e=>setSearch(e.target.value)}/></div></div>{visible.length?<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Borrower no.</th><th className="p-3">Name</th><th className="p-3">Phone</th><th className="p-3">District</th><th className="p-3">KYC</th></tr></thead><tbody>{visible.map(x=><tr key={x.id} className="border-t"><td className="p-3">{x.borrower_number||'—'}</td><td className="p-3 font-semibold">{x.full_name}</td><td className="p-3">{x.phone}</td><td className="p-3">{x.district||'—'}</td><td className="p-3 capitalize">{x.kyc_status}</td></tr>)}</tbody></table></div>:<div className="py-12 text-center"><Users className="mx-auto text-slate-300" size={34}/><p className="mt-3 font-semibold">No borrowers registered yet</p><p className="mt-1 text-sm text-slate-500">Register your first loan applicant to begin building the customer register.</p></div>}</section>:<section className={card+' mt-5'}><h3 className="font-bold">Loan applications</h3><p className="mt-2 text-sm text-slate-500">Applications will appear here once submitted. Loan products available: {products.length}.</p>{!products.length&&<p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Create at least one active loan product before accepting loan applications. Product management is the next screen to add.</p>}</section>}</>}
 </div></main>
}
