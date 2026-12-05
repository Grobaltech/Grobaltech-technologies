import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, RefreshCw, Plus, ReceiptText, Wallet, BadgeCheck, XCircle } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Hospital = { id: string; name: string; slug: string }
type Patient = { id: string; patient_number: string; first_name: string; middle_name: string | null; last_name: string }
type Department = { id: string; name: string }
type Encounter = { id: string; patient_id: string; encounter_type: string; status: string }
type Admission = { id: string; patient_id: string; admission_number: string; status: string }
type Service = { id: string; service_code: string; name: string; category: string; department_id: string | null; unit_price: number; tax_rate: number; active: boolean }
type Invoice = { id: string; invoice_number: string; patient_id: string; encounter_id: string | null; admission_id: string | null; status: string; subtotal: number; discount_total: number; tax_total: number; total: number; amount_paid: number; balance_due: number; due_date: string | null; notes: string | null; created_at: string }
type InvoiceItem = { id: string; invoice_id: string; service_id: string; description: string; quantity: number; unit_price: number; discount_amount: number; line_total: number }
type Payment = { id: string; payment_number: string; invoice_id: string; payment_method: string; amount: number; reference: string | null; status: string; paid_at: string; reversal_reason: string | null }
const input='w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a17b5a]'
const button='inline-flex items-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50'
const label='grid gap-1 text-xs font-semibold text-stone-600'
const money=(v:number)=>'UGX '+Number(v||0).toLocaleString('en-UG',{minimumFractionDigits:0,maximumFractionDigits:2})
const pretty=(v:string)=>v.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())
const makeCode=(prefix:string)=>prefix+'-'+new Date().toISOString().slice(0,10).replaceAll('-','')+'-'+Math.random().toString(36).slice(2,7).toUpperCase()

export default function HospitalBilling(){
 const {slug=''}=useParams()
 const [hospital,setHospital]=useState<Hospital|null>(null)
 const [role,setRole]=useState('')
 const [patients,setPatients]=useState<Patient[]>([])
 const [departments,setDepartments]=useState<Department[]>([])
 const [encounters,setEncounters]=useState<Encounter[]>([])
 const [admissions,setAdmissions]=useState<Admission[]>([])
 const [services,setServices]=useState<Service[]>([])
 const [invoices,setInvoices]=useState<Invoice[]>([])
 const [invoiceItems,setInvoiceItems]=useState<InvoiceItem[]>([])
 const [payments,setPayments]=useState<Payment[]>([])
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [showService,setShowService]=useState(false)
 const [showInvoice,setShowInvoice]=useState(false)
 const [payInvoiceId,setPayInvoiceId]=useState('')
 const [detailsInvoiceId,setDetailsInvoiceId]=useState('')
 const [serviceForm,setServiceForm]=useState({service_code:'',name:'',category:'consultation',department_id:'',unit_price:'0',tax_rate:'0'})
 const [invoiceForm,setInvoiceForm]=useState({patient_id:'',encounter_id:'',admission_id:'',due_date:'',notes:''})
 const [lines,setLines]=useState([{service_id:'',quantity:'1',discount_amount:'0'}])
 const [paymentForm,setPaymentForm]=useState({amount:'',payment_method:'cash',reference:'',notes:''})
 const canBill=['hospital_owner','hospital_admin','accountant','receptionist'].includes(role)
 const canReceivePayment=['hospital_owner','hospital_admin','accountant'].includes(role)
 const canManageServices=['hospital_owner','hospital_admin','accountant'].includes(role)
 const canReverse=['hospital_owner','hospital_admin','accountant'].includes(role)
 const patientMap=useMemo(()=>new Map(patients.map(p=>[p.id,p.patient_number+' · '+[p.first_name,p.middle_name,p.last_name].filter(Boolean).join(' ')])),[patients])
 const serviceMap=useMemo(()=>new Map(services.map(s=>[s.id,s.name])),[services])
 const departmentMap=useMemo(()=>new Map(departments.map(d=>[d.id,d.name])),[departments])
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  const {data:u}=await supabase.auth.getUser()
  if(!u.user){setError('Sign in through your hospital account.');setLoading(false);return}
  const {data:h,error:he}=await supabase.from('hospitals').select('id,name,slug').eq('slug',slug).maybeSingle()
  if(he||!h){setError(he?.message||'Hospital not found.');setLoading(false);return}
  const {data:m,error:me}=await supabase.from('hospital_memberships').select('role').eq('hospital_id',h.id).eq('user_id',u.user.id).eq('active',true).maybeSingle()
  if(me||!m){setError(me?.message||'No active hospital membership.');setLoading(false);return}
  setHospital(h);setRole(m.role)
  const mayReadClinical=['hospital_owner','hospital_admin','doctor','nurse','records_officer','auditor'].includes(m.role)
  const mayReadAdmissions=['hospital_owner','hospital_admin','doctor','nurse','receptionist','records_officer','auditor'].includes(m.role)
  const canReadPayments=['hospital_owner','hospital_admin','accountant','auditor','receptionist'].includes(m.role)
  const [p,d,e,a,s,iv,ii,pa]=await Promise.all([
   supabase.from('hospital_patients').select('id,patient_number,first_name,middle_name,last_name').eq('hospital_id',h.id).eq('is_active',true).order('created_at',{ascending:false}).limit(1000),
   supabase.from('hospital_departments').select('id,name').eq('hospital_id',h.id).eq('active',true).order('name'),
   mayReadClinical?supabase.from('hospital_encounters').select('id,patient_id,encounter_type,status').eq('hospital_id',h.id).order('recorded_at',{ascending:false}).limit(1000):Promise.resolve({data:[] as Encounter[],error:null}),
   mayReadAdmissions?supabase.from('hospital_admissions').select('id,patient_id,admission_number,status').eq('hospital_id',h.id).order('admitted_at',{ascending:false}).limit(1000):Promise.resolve({data:[] as Admission[],error:null}),
   supabase.from('hospital_billing_services').select('*').eq('hospital_id',h.id).order('name').limit(1000),
   supabase.from('hospital_invoices').select('*').eq('hospital_id',h.id).order('created_at',{ascending:false}).limit(1000),
   supabase.from('hospital_invoice_items').select('*').eq('hospital_id',h.id).limit(5000),
   canReadPayments?supabase.from('hospital_payments').select('*').eq('hospital_id',h.id).order('paid_at',{ascending:false}).limit(3000):Promise.resolve({data:[] as Payment[],error:null})
  ])
  const fail=p.error||d.error||e.error||a.error||s.error||iv.error||ii.error||pa.error
  if(fail)setError(fail.message)
  else{setPatients(p.data||[]);setDepartments(d.data||[]);setEncounters(e.data||[]);setAdmissions(a.data||[]);setServices(s.data||[]);setInvoices(iv.data||[]);setInvoiceItems(ii.data||[]);setPayments(pa.data||[])}
  setLoading(false)
 },[slug])
 useEffect(()=>{void load()},[load])
 const run=async(action:()=>PromiseLike<{error:{message:string}|null}>,success:string)=>{
  setBusy(true);setError('');setNotice('')
  const result=await action()
  setBusy(false)
  if(result.error)setError(result.error.message);else{setNotice(success);await load()}
 }
 const createService=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!canManageServices)return
  await run(()=>supabase.from('hospital_billing_services').insert({hospital_id:hospital.id,...serviceForm,department_id:serviceForm.department_id||null,unit_price:Number(serviceForm.unit_price),tax_rate:Number(serviceForm.tax_rate)}),'Billing service saved.')
  setShowService(false);setServiceForm({service_code:'',name:'',category:'consultation',department_id:'',unit_price:'0',tax_rate:'0'})
 }
 const addLine=()=>setLines(v=>[...v,{service_id:'',quantity:'1',discount_amount:'0'}])
 const updateLine=(index:number,key:'service_id'|'quantity'|'discount_amount',value:string)=>setLines(v=>v.map((line,i)=>i===index?{...line,[key]:value}:line))
 const createInvoice=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!canBill)return
  if(!lines.length||lines.some(line=>!line.service_id||Number(line.quantity)<=0)){setError('Select a service and valid quantity for every invoice line.');return}
  setBusy(true);setError('');setNotice('')
  const {data,error:rpcError}=await supabase.rpc('hospital_create_invoice',{p_hospital_id:hospital.id,p_patient_id:invoiceForm.patient_id,p_encounter_id:invoiceForm.encounter_id||null,p_admission_id:invoiceForm.admission_id||null,p_due_date:invoiceForm.due_date||null,p_notes:invoiceForm.notes||null,p_lines:lines.map(line=>({service_id:line.service_id,quantity:Number(line.quantity),discount_amount:Number(line.discount_amount||0)}))})
  setBusy(false);if(rpcError){setError(rpcError.message);return}
  setNotice('Invoice '+String(data).slice(0,8)+' created.');setShowInvoice(false);setLines([{service_id:'',quantity:'1',discount_amount:'0'}]);await load()
 }
 const postPayment=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!payInvoiceId||!canReceivePayment)return
  await run(()=>supabase.rpc('hospital_post_invoice_payment',{p_hospital_id:hospital.id,p_invoice_id:payInvoiceId,p_amount:Number(paymentForm.amount),p_payment_method:paymentForm.payment_method,p_reference:paymentForm.reference||null,p_notes:paymentForm.notes||null}),'Payment posted and invoice balance updated.')
  setPayInvoiceId('');setPaymentForm({amount:'',payment_method:'cash',reference:'',notes:''})
 }
 const voidInvoice=async(inv:Invoice)=>{
  if(!hospital||!canReverse||!window.confirm('Void '+inv.invoice_number+'? This is allowed only before any payment is posted.'))return
  const reason=window.prompt('Enter the reason for voiding this invoice:');if(!reason?.trim())return
  await run(()=>supabase.rpc('hospital_void_invoice',{p_hospital_id:hospital.id,p_invoice_id:inv.id,p_reason:reason.trim()}),'Invoice voided.')
 }
 const reversePayment=async(payment:Payment)=>{
  if(!hospital||!canReverse||!window.confirm('Reverse payment '+payment.payment_number+'?'))return
  const reason=window.prompt('Enter the reason for reversing this payment:');if(!reason?.trim())return
  await run(()=>supabase.rpc('hospital_reverse_invoice_payment',{p_hospital_id:hospital.id,p_payment_id:payment.id,p_reason:reason.trim()}),'Payment reversed and invoice balance recalculated.')
 }
 if(loading)return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] text-sm text-stone-500">Loading hospital billing…</main>
 if(!hospital)return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-bold">Billing unavailable</h1><p className="mt-3 text-sm text-rose-700">{error}</p><Link to="/hospital-access" className="mt-5 inline-block text-sm font-bold">Hospital access</Link></main>
 const billedTotal=invoices.filter(i=>i.status!=='void').reduce((sum,i)=>sum+Number(i.total),0)
 const outstandingTotal=invoices.filter(i=>i.status!=='void').reduce((sum,i)=>sum+Number(i.balance_due),0)
 const collectedTotal=payments.filter(p=>p.status==='posted').reduce((sum,p)=>sum+Number(p.amount),0)
 const selectedInvoice=invoices.find(i=>i.id===detailsInvoiceId)
 const selectedItems=invoiceItems.filter(i=>i.invoice_id===detailsInvoiceId)
 const selectedPayments=payments.filter(p=>p.invoice_id===detailsInvoiceId)
 return <main className="min-h-screen bg-[#f8f6f2] px-4 py-6 text-stone-800 sm:px-7"><div className="mx-auto max-w-7xl">
  <Link to={'/hospital/'+slug} className="inline-flex items-center gap-2 text-xs font-bold text-[#79583e]"><ArrowLeft size={14}/> Hospital dashboard</Link>
  <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#9b7654]">{hospital.name}</p><h1 className="mt-1 text-3xl font-extrabold">Billing & Invoicing</h1><p className="mt-1 text-xs text-stone-500">{pretty(role)} · Patient charges, invoices, receipts and reversals · UGX</p></div><div className="flex flex-wrap gap-2"><button onClick={()=>void load()} className="rounded-xl border border-stone-200 bg-white p-2.5"><RefreshCw size={16}/></button>{canManageServices&&<button onClick={()=>setShowService(true)} className={button}><Plus size={14}/> Service</button>}{canBill&&<button onClick={()=>setShowInvoice(true)} className={button}><ReceiptText size={14}/> New invoice</button>}</div></div>
  {error&&<p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice&&<p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
  <div className="mt-6 grid gap-3 sm:grid-cols-3"><article className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">Invoices issued</p><p className="mt-2 text-2xl font-extrabold">{invoices.filter(i=>i.status!=='void').length}</p></article><article className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">Gross billed</p><p className="mt-2 text-xl font-extrabold">{money(billedTotal)}</p></article><article className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">Outstanding balance</p><p className="mt-2 text-xl font-extrabold">{money(outstandingTotal)}</p></article><article className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">Payments collected (posted)</p><p className="mt-2 text-xl font-extrabold">{money(collectedTotal)}</p></article><article className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">Active billing services</p><p className="mt-2 text-2xl font-extrabold">{services.filter(s=>s.active).length}</p></article><article className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">Part-paid invoices</p><p className="mt-2 text-2xl font-extrabold">{invoices.filter(i=>i.status==='part_paid').length}</p></article></div>
  <div className="mt-6 grid gap-5 xl:grid-cols-2">
   <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-5"><h2 className="font-extrabold">Invoices</h2><p className="mt-1 text-xs text-stone-500">Invoice balances are recalculated by database transactions</p></div>{invoices.length===0?<p className="p-8 text-center text-sm text-stone-400">No invoices recorded yet.</p>:invoices.map(inv=><article key={inv.id} className="border-b border-stone-100 p-4 last:border-0"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-bold">{inv.invoice_number} · {patientMap.get(inv.patient_id)||'Patient record'}</p><p className="mt-1 text-xs text-stone-500">{new Date(inv.created_at).toLocaleString()} · {pretty(inv.status)}{inv.due_date?' · Due '+inv.due_date:''}</p><p className="mt-1 text-sm font-bold">{money(inv.total)} <span className="text-xs font-normal text-stone-500">Paid {money(inv.amount_paid)} · Balance {money(inv.balance_due)}</span></p></div><div className="flex flex-wrap gap-2"><button onClick={()=>setDetailsInvoiceId(inv.id)} className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold">Details</button>{canReceivePayment&&inv.status!=='paid'&&inv.status!=='void'&&<button onClick={()=>{setPayInvoiceId(inv.id);setPaymentForm(v=>({...v,amount:String(inv.balance_due)}))}} className={button}><Wallet size={14}/> Receive payment</button>}{canReverse&&inv.status!=='void'&&<button onClick={()=>void voidInvoice(inv)} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">Void</button>}</div></div></article>)}</section>
   <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-5"><h2 className="font-extrabold">Billing service catalogue</h2><p className="mt-1 text-xs text-stone-500">Configured charges by department and service category</p></div>{services.length===0?<p className="p-8 text-center text-sm text-stone-400">No billing services configured.</p>:services.map(service=><article key={service.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4 last:border-0"><div><p className="font-bold">{service.name}</p><p className="mt-1 text-xs text-stone-500">{service.service_code} · {pretty(service.category)} · {departmentMap.get(service.department_id||'')||'General'} · Tax {service.tax_rate}%</p></div><div className="text-right"><p className="font-extrabold">{money(service.unit_price)}</p><p className="text-[10px] text-stone-500">{service.active?'Active':'Inactive'}</p></div></article>)}</section>
  </div>
  <section className="mt-5 overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-5"><h2 className="font-extrabold">Payment register</h2><p className="mt-1 text-xs text-stone-500">Receipt history and controlled reversals</p></div>{payments.length===0?<p className="p-8 text-center text-sm text-stone-400">No payments have been received.</p>:payments.map(payment=><article key={payment.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4 last:border-0"><div><p className="font-bold">{payment.payment_number} · {money(payment.amount)} · {pretty(payment.payment_method)}</p><p className="mt-1 text-xs text-stone-500">{invoices.find(i=>i.id===payment.invoice_id)?.invoice_number||'Invoice'} · {new Date(payment.paid_at).toLocaleString()} · {pretty(payment.status)}{payment.reference?' · '+payment.reference:''}</p>{payment.reversal_reason&&<p className="mt-1 text-xs text-rose-600">{payment.reversal_reason}</p>}</div>{canReverse&&payment.status==='posted'&&<button onClick={()=>void reversePayment(payment)} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">Reverse payment</button>}</article>)}</section>
  <footer className="mt-10 border-t border-stone-200 pt-5 text-[10px] text-stone-400">Grobaltech Technologies · Hospital Billing · UGX · Tenant-isolated financial records</footer>
 </div>
 {showService&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={createService} className="my-6 grid w-full max-w-lg gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex justify-between"><h2 className="font-extrabold">Billing service</h2><button type="button" onClick={()=>setShowService(false)}>×</button></div><label className={label}>Service code *<input required className={input} value={serviceForm.service_code} onChange={e=>setServiceForm({...serviceForm,service_code:e.target.value})}/></label><label className={label}>Service name *<input required className={input} value={serviceForm.name} onChange={e=>setServiceForm({...serviceForm,name:e.target.value})}/></label><div className="grid grid-cols-2 gap-3"><label className={label}>Category<select className={input} value={serviceForm.category} onChange={e=>setServiceForm({...serviceForm,category:e.target.value})}>{['consultation','procedure','laboratory','radiology','bed','nursing','pharmacy','theatre','other'].map(x=><option key={x}>{x}</option>)}</select></label><label className={label}>Department<select className={input} value={serviceForm.department_id} onChange={e=>setServiceForm({...serviceForm,department_id:e.target.value})}><option value="">General</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label></div><div className="grid grid-cols-2 gap-3"><label className={label}>Unit price (UGX) *<input required type="number" min="0" step="0.01" className={input} value={serviceForm.unit_price} onChange={e=>setServiceForm({...serviceForm,unit_price:e.target.value})}/></label><label className={label}>Tax rate %<input type="number" min="0" max="100" step="0.01" className={input} value={serviceForm.tax_rate} onChange={e=>setServiceForm({...serviceForm,tax_rate:e.target.value})}/></label></div><div className="flex justify-end"><button disabled={busy} className={button}>Save service</button></div></form></div>}
 {showInvoice&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={createInvoice} className="my-6 grid w-full max-w-2xl gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex justify-between"><h2 className="font-extrabold">Create patient invoice</h2><button type="button" onClick={()=>setShowInvoice(false)}>×</button></div><label className={label}>Patient *<select required className={input} value={invoiceForm.patient_id} onChange={e=>setInvoiceForm({...invoiceForm,patient_id:e.target.value,encounter_id:'',admission_id:''})}><option value="">Select patient</option>{patients.map(p=><option key={p.id} value={p.id}>{patientMap.get(p.id)}</option>)}</select></label>{encounters.filter(e=>e.patient_id===invoiceForm.patient_id).length>0&&<label className={label}>Related encounter<select className={input} value={invoiceForm.encounter_id} onChange={e=>setInvoiceForm({...invoiceForm,encounter_id:e.target.value})}><option value="">No encounter</option>{encounters.filter(e=>e.patient_id===invoiceForm.patient_id).map(e=><option key={e.id} value={e.id}>{pretty(e.encounter_type)} · {pretty(e.status)}</option>)}</select></label>}{admissions.filter(a=>a.patient_id===invoiceForm.patient_id).length>0&&<label className={label}>Related admission<select className={input} value={invoiceForm.admission_id} onChange={e=>setInvoiceForm({...invoiceForm,admission_id:e.target.value})}><option value="">No admission</option>{admissions.filter(a=>a.patient_id===invoiceForm.patient_id).map(a=><option key={a.id} value={a.id}>{a.admission_number} · {pretty(a.status)}</option>)}</select></label>}<div className="flex items-center justify-between"><h3 className="text-sm font-extrabold">Invoice lines</h3><button type="button" onClick={addLine} className="rounded-lg border border-stone-200 px-3 py-2 text-xs font-bold">Add line</button></div>{lines.map((line,i)=><div key={i} className="grid gap-2 rounded-xl bg-stone-50 p-3 sm:grid-cols-[1fr_100px_120px_auto]"><label className={label}>Service<select required className={input} value={line.service_id} onChange={e=>updateLine(i,'service_id',e.target.value)}><option value="">Select service</option>{services.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name} · {money(s.unit_price)}</option>)}</select></label><label className={label}>Quantity<input required type="number" min="0.001" step="0.001" className={input} value={line.quantity} onChange={e=>updateLine(i,'quantity',e.target.value)}/></label><label className={label}>Discount (UGX)<input type="number" min="0" step="0.01" className={input} value={line.discount_amount} onChange={e=>updateLine(i,'discount_amount',e.target.value)}/></label><button type="button" onClick={()=>setLines(v=>v.length===1?v:v.filter((_,n)=>n!==i))} className="self-end rounded-lg border border-stone-200 p-2 text-stone-500"><X size={16}/></button></div>)}<div className="grid grid-cols-2 gap-3"><label className={label}>Due date<input type="date" className={input} value={invoiceForm.due_date} onChange={e=>setInvoiceForm({...invoiceForm,due_date:e.target.value})}/></label><label className={label}>Notes<input className={input} value={invoiceForm.notes} onChange={e=>setInvoiceForm({...invoiceForm,notes:e.target.value})}/></label></div><div className="flex justify-end"><button disabled={busy||!services.some(s=>s.active)} className={button}>Create invoice</button></div></form></div>}
 {payInvoiceId&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={postPayment} className="my-6 grid w-full max-w-lg gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex justify-between"><h2 className="font-extrabold">Receive invoice payment</h2><button type="button" onClick={()=>setPayInvoiceId('')}>×</button></div><p className="text-sm text-stone-500">{invoices.find(i=>i.id===payInvoiceId)?.invoice_number} · Outstanding {money(invoices.find(i=>i.id===payInvoiceId)?.balance_due||0)}</p><label className={label}>Amount (UGX) *<input required type="number" min="0.01" step="0.01" className={input} value={paymentForm.amount} onChange={e=>setPaymentForm({...paymentForm,amount:e.target.value})}/></label><label className={label}>Method<select className={input} value={paymentForm.payment_method} onChange={e=>setPaymentForm({...paymentForm,payment_method:e.target.value})}>{['cash','mobile_money','bank_transfer','card','insurance','other'].map(x=><option key={x}>{x}</option>)}</select></label><label className={label}>Reference / transaction ID<input className={input} value={paymentForm.reference} onChange={e=>setPaymentForm({...paymentForm,reference:e.target.value})}/></label><label className={label}>Notes<input className={input} value={paymentForm.notes} onChange={e=>setPaymentForm({...paymentForm,notes:e.target.value})}/></label><div className="flex justify-end"><button disabled={busy} className={button}>Post payment</button></div></form></div>}
 {selectedInvoice&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><section className="my-6 grid w-full max-w-2xl gap-4 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[#9b7654]">{hospital.name}</p><h2 className="text-xl font-extrabold">{selectedInvoice.invoice_number}</h2><p className="text-xs text-stone-500">{patientMap.get(selectedInvoice.patient_id)||'Patient'} · {pretty(selectedInvoice.status)}</p></div><button onClick={()=>setDetailsInvoiceId('')} className="rounded-lg p-2 text-stone-500"><X size={18}/></button></div><div className="divide-y divide-stone-100">{selectedItems.map(line=><div key={line.id} className="flex justify-between gap-3 py-3 text-sm"><div><p className="font-bold">{line.description}</p><p className="mt-1 text-xs text-stone-500">{line.quantity} × {money(line.unit_price)} · Discount {money(line.discount_amount)}</p></div><strong>{money(line.line_total)}</strong></div>)}</div><div className="border-t border-stone-200 pt-3 text-sm"><p className="flex justify-between"><span>Subtotal</span><strong>{money(selectedInvoice.subtotal)}</strong></p><p className="mt-1 flex justify-between"><span>Discount</span><strong>{money(selectedInvoice.discount_total)}</strong></p><p className="mt-1 flex justify-between"><span>Tax</span><strong>{money(selectedInvoice.tax_total)}</strong></p><p className="mt-2 flex justify-between text-base"><span>Total</span><strong>{money(selectedInvoice.total)}</strong></p><p className="mt-1 flex justify-between"><span>Paid / balance</span><strong>{money(selectedInvoice.amount_paid)} / {money(selectedInvoice.balance_due)}</strong></p></div><div><h3 className="font-bold">Receipts</h3>{selectedPayments.map(p=><p key={p.id} className="mt-2 text-xs text-stone-600">{p.payment_number} · {money(p.amount)} · {pretty(p.payment_method)} · {pretty(p.status)}</p>)}</div><div className="flex justify-end"><button onClick={()=>setDetailsInvoiceId('')} className={button}>Close</button></div></section></div>}
 </main>
}
