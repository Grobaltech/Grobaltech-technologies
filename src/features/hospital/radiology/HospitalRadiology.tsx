import { useCallback,useEffect,useMemo,useState } from 'react'
import { Link,useParams } from 'react-router-dom'
import type { FormEvent } from 'react'
import { ArrowLeft,RefreshCw,Plus,RadioTower,ClipboardCheck } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Hospital={id:string;name:string;slug:string}
type Patient={id:string;patient_number:string;first_name:string;last_name:string}
type ImagingOrder={id:string;patient_id:string;accession_number:string;modality:string;body_region:string;clinical_indication:string|null;priority:string;status:string;requested_at:string}
type ImagingReport={id:string;order_id:string;findings:string;impression:string;recommendations:string|null;technique:string|null;status:string;reported_at:string}
const field='w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a17b5a]'
const button='inline-flex items-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50'
const label='grid gap-1 text-xs font-semibold text-stone-600'
const pretty=(s:string)=>s.replaceAll('_',' ').replace(/\\b\\w/g,c=>c.toUpperCase())
export default function HospitalRadiology(){
 const {slug=''}=useParams()
 const [hospital,setHospital]=useState<Hospital|null>(null),[role,setRole]=useState(''),[patients,setPatients]=useState<Patient[]>([])
 const [orders,setOrders]=useState<ImagingOrder[]>([]),[reports,setReports]=useState<ImagingReport[]>([])
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [showOrder,setShowOrder]=useState(false),[showReport,setShowReport]=useState<ImagingOrder|null>(null)
 const [orderForm,setOrderForm]=useState({patient_id:'',modality:'xray',body_region:'Chest',priority:'routine',clinical_indication:''})
 const [reportForm,setReportForm]=useState({technique:'',findings:'',impression:'',recommendations:''})
 const canRequest=['hospital_owner','hospital_admin','doctor','nurse'].includes(role)
 const canReport=['hospital_owner','hospital_admin','radiologist'].includes(role)
 const patientMap=useMemo(()=>new Map(patients.map(p=>[p.id,p.patient_number+' · '+p.first_name+' '+p.last_name])),[patients])
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  const {data:u}=await supabase.auth.getUser()
  if(!u.user){setError('Sign in through your hospital account to continue.');setLoading(false);return}
  const {data:h,error:he}=await supabase.from('hospitals').select('id,name,slug').eq('slug',slug).maybeSingle()
  if(he||!h){setError(he?.message||'Hospital not found.');setLoading(false);return}
  const {data:m,error:me}=await supabase.from('hospital_memberships').select('role').eq('hospital_id',h.id).eq('user_id',u.user.id).eq('active',true).maybeSingle()
  if(me||!m){setError(me?.message||'Your account is not an active member of this hospital.');setLoading(false);return}
  setHospital(h);setRole(m.role)
  const [p,o,r]=await Promise.all([
   supabase.from('hospital_patients').select('id,patient_number,first_name,last_name').eq('hospital_id',h.id).order('created_at',{ascending:false}).limit(500),
   supabase.from('hospital_imaging_orders').select('*').eq('hospital_id',h.id).order('requested_at',{ascending:false}).limit(500),
   supabase.from('hospital_imaging_reports').select('*').eq('hospital_id',h.id).order('reported_at',{ascending:false}).limit(500)
  ])
  const failure=p.error||o.error||r.error
  if(failure)setError(failure.message);else{setPatients(p.data||[]);setOrders(o.data||[]);setReports(r.data||[])}
  setLoading(false)
 },[slug])
 useEffect(()=>{void load()},[load])
 const createOrder=async(e:FormEvent)=>{e.preventDefault();if(!hospital||!canRequest)return;setBusy(true);setError('');setNotice('')
  const accession='IMG-'+new Date().toISOString().slice(0,10).replaceAll('-','')+'-'+crypto.randomUUID().slice(0,8).toUpperCase()
  const {error:e1}=await supabase.from('hospital_imaging_orders').insert({...orderForm,hospital_id:hospital.id,accession_number:accession,requested_by:(await supabase.auth.getUser()).data.user?.id})
  setBusy(false);if(e1)setError(e1.message);else{setNotice('Imaging request created.');setShowOrder(false);setOrderForm({patient_id:'',modality:'xray',body_region:'Chest',priority:'routine',clinical_indication:''});await load()}
 }
 const saveReport=async(e:React.FormEvent)=>{e.preventDefault();if(!hospital||!showReport||!canReport)return;setBusy(true);setError('')
  const {error:e1}=await supabase.from('hospital_imaging_reports').insert({...reportForm,hospital_id:hospital.id,order_id:showReport.id,reported_by:(await supabase.auth.getUser()).data.user?.id})
  if(!e1)await supabase.from('hospital_imaging_orders').update({status:'performed',performed_at:new Date().toISOString()}).eq('id',showReport.id).eq('hospital_id',hospital.id)
  setBusy(false);if(e1)setError(e1.message);else{setNotice('Radiology report saved as draft pending verification.');setShowReport(null);setReportForm({technique:'',findings:'',impression:'',recommendations:''});await load()}
 }
 const verify=async(id:string)=>{if(!hospital)return;setBusy(true);setError('');const {error:e}=await supabase.rpc('hospital_verify_imaging_report',{p_hospital_id:hospital.id,p_report_id:id});setBusy(false);if(e)setError(e.message);else{setNotice('Radiology report verified.');await load()}}
 if(loading)return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] text-sm text-stone-500">Loading radiology…</main>
 if(!hospital)return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-bold">Radiology unavailable</h1><p className="mt-3 text-sm text-rose-700">{error}</p><Link to="/hospital-access" className="mt-5 inline-block text-sm font-bold">Hospital access</Link></main>
 return <main className="min-h-screen bg-[#f8f6f2] px-4 py-6 text-stone-800 sm:px-7"><div className="mx-auto max-w-7xl">
  <Link to={'/hospital/'+slug} className="inline-flex items-center gap-2 text-xs font-bold text-[#79583e]"><ArrowLeft size={14}/> Hospital dashboard</Link>
  <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#9b7654]">{hospital.name}</p><h1 className="mt-1 text-3xl font-extrabold">Radiology / RIS</h1><p className="mt-1 text-xs text-stone-500">{pretty(role)} · Imaging requests and diagnostic reports</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="rounded-xl border border-stone-200 bg-white p-2.5"><RefreshCw size={16}/></button>{canRequest&&<button onClick={()=>setShowOrder(true)} className={button}><Plus size={14}/> New imaging request</button>}</div></div>
  {error&&<p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice&&<p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
  <div className="mt-6 grid gap-3 sm:grid-cols-3">{[{label:'Open requests',value:orders.filter(o=>!['reported','cancelled'].includes(o.status)).length},{label:'Imaging requests',value:orders.length},{label:'Verified reports',value:reports.filter(r=>r.status==='verified').length}].map(x=><article key={x.label} className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">{x.label}</p><p className="mt-2 text-2xl font-extrabold">{x.value}</p></article>)}</div>
  <section className="mt-6 rounded-2xl border border-stone-200 bg-white"><div className="flex items-center justify-between border-b border-stone-100 p-5"><div><h2 className="font-extrabold">Imaging worklist</h2><p className="mt-1 text-xs text-stone-500">Requests awaiting scheduling, acquisition or reporting</p></div><RadioTower className="text-[#9b7654]"/></div>
   {orders.length===0?<p className="p-10 text-center text-sm text-stone-400">No imaging requests yet.</p>:orders.map(o=>{const report=reports.find(r=>r.order_id===o.id);return <article key={o.id} className="border-b border-stone-100 p-5 last:border-0"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold">{patientMap.get(o.patient_id)||'Patient record'} <span className="ml-2 text-xs font-normal text-stone-400">{o.accession_number}</span></p><p className="mt-1 text-xs text-stone-500">{pretty(o.modality)} · {o.body_region} · {pretty(o.priority)} · {pretty(o.status)}</p><p className="mt-1 text-xs text-stone-500">{o.clinical_indication||'No clinical indication supplied'}</p></div>{canReport&&!report&&o.status!=='cancelled'&&<button onClick={()=>setShowReport(o)} className={button}>Write report</button>}{canReport&&report?.status==='draft'&&<button disabled={busy} onClick={()=>void verify(report.id)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white"><ClipboardCheck size={14}/> Verify report</button>}</div>
   {report&&<div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-4"><div className="flex justify-between gap-2"><b className="text-sm">Radiologist report</b><span className="text-[10px] font-bold uppercase text-stone-500">{pretty(report.status)}</span></div><p className="mt-3 text-xs font-bold uppercase text-stone-400">Findings</p><p className="mt-1 whitespace-pre-wrap text-sm">{report.findings}</p><p className="mt-3 text-xs font-bold uppercase text-stone-400">Impression</p><p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{report.impression}</p>{report.recommendations&&<p className="mt-3 text-xs text-stone-600">Recommendation: {report.recommendations}</p>}</div>}</article>})}
  </section>
  <footer className="mt-10 border-t border-stone-200 pt-5 text-[10px] text-stone-400">Grobaltech Technologies · Radiology Information System · Tenant-isolated records</footer>
 </div>
 {showOrder&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={createOrder} className="my-6 grid w-full max-w-xl gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><h2 className="font-extrabold">New imaging request</h2><button type="button" onClick={()=>setShowOrder(false)}>×</button></div><label className={label}>Patient *<select required className={field} value={orderForm.patient_id} onChange={e=>setOrderForm({...orderForm,patient_id:e.target.value})}><option value="">Select patient</option>{patients.map(p=><option key={p.id} value={p.id}>{p.patient_number} · {p.first_name} {p.last_name}</option>)}</select></label><label className={label}>Modality<select className={field} value={orderForm.modality} onChange={e=>setOrderForm({...orderForm,modality:e.target.value})}>{['xray','ultrasound','ct','mri','mammography','fluoroscopy','ecg','other'].map(x=><option key={x}>{x}</option>)}</select></label><label className={label}>Body region / procedure *<input required className={field} value={orderForm.body_region} onChange={e=>setOrderForm({...orderForm,body_region:e.target.value})}/></label><label className={label}>Priority<select className={field} value={orderForm.priority} onChange={e=>setOrderForm({...orderForm,priority:e.target.value})}>{['routine','urgent','stat'].map(x=><option key={x}>{x}</option>)}</select></label><label className={label}>Clinical indication<textarea rows={3} className={field} value={orderForm.clinical_indication} onChange={e=>setOrderForm({...orderForm,clinical_indication:e.target.value})}/></label><div className="flex justify-end"><button disabled={busy||!orderForm.patient_id} className={button}>Save request</button></div></form></div>}
 {showReport&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={saveReport} className="my-6 grid w-full max-w-xl gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><h2 className="font-extrabold">Radiology report · {showReport.accession_number}</h2><button type="button" onClick={()=>setShowReport(null)}>×</button></div><label className={label}>Technique<input className={field} value={reportForm.technique} onChange={e=>setReportForm({...reportForm,technique:e.target.value})}/></label><label className={label}>Findings *<textarea required rows={5} className={field} value={reportForm.findings} onChange={e=>setReportForm({...reportForm,findings:e.target.value})}/></label><label className={label}>Impression *<textarea required rows={3} className={field} value={reportForm.impression} onChange={e=>setReportForm({...reportForm,impression:e.target.value})}/></label><label className={label}>Recommendations<textarea rows={2} className={field} value={reportForm.recommendations} onChange={e=>setReportForm({...reportForm,recommendations:e.target.value})}/></label><div className="flex justify-end"><button disabled={busy} className={button}>Save draft report</button></div></form></div>}
 </main>
}
