import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, FlaskConical, Plus, RefreshCw, CheckCircle2 } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Patient={id:string;patient_number:string;first_name:string;last_name:string}
type Test={id:string;code:string;name:string;category:string;specimen_type:string;unit:string|null;reference_range:string|null;active:boolean}
type Order={id:string;patient_id:string;order_number:string;priority:string;status:string;clinical_notes:string|null;ordered_at:string}
type Item={id:string;order_id:string;test_id:string;status:string}
type Specimen={id:string;order_item_id:string;accession_number:string;specimen_type:string;status:string;collected_at:string}
type Result={id:string;order_item_id:string;specimen_id:string;result_value:string;unit:string|null;reference_range:string|null;abnormal_flag:string;result_notes:string|null;status:string;entered_at:string}
const clinicalRoles=['hospital_owner','hospital_admin','doctor','nurse']
const labRoles=['hospital_owner','hospital_admin','lab_technician']
const pretty=(v:string)=>v.replaceAll('_',' ').replace(/\\b\\w/g,c=>c.toUpperCase())
const field='mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a17b5a]'
const label='block text-xs font-semibold text-stone-600'
const button='inline-flex items-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50'

export default function HospitalLaboratory(){
 const {slug=''}=useParams()
 const [hospital,setHospital]=useState<{id:string;name:string}|null>(null)
 const [role,setRole]=useState('')
 const [patients,setPatients]=useState<Patient[]>([])
 const [tests,setTests]=useState<Test[]>([])
 const [orders,setOrders]=useState<Order[]>([])
 const [items,setItems]=useState<Item[]>([])
 const [specimens,setSpecimens]=useState<Specimen[]>([])
 const [results,setResults]=useState<Result[]>([])
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [showTest,setShowTest]=useState(false)
 const [showOrder,setShowOrder]=useState(false)
 const [collect,setCollect]=useState<Item|null>(null)
 const [enter,setEnter]=useState<{item:Item;specimen:Specimen}|null>(null)
 const [testForm,setTestForm]=useState({code:'',name:'',category:'general',specimen_type:'blood',unit:'',reference_range:'',turnaround_minutes:'1440'})
 const [orderForm,setOrderForm]=useState({patient_id:'',priority:'routine',clinical_notes:'',test_ids:[] as string[]})
 const [specimenType,setSpecimenType]=useState('blood')
 const [resultForm,setResultForm]=useState({result_value:'',unit:'',reference_range:'',abnormal_flag:'normal',result_notes:''})
 const patientMap=useMemo(()=>new Map(patients.map(p=>[p.id,p.patient_number+' · '+p.first_name+' '+p.last_name])),[patients])
 const testMap=useMemo(()=>new Map(tests.map(t=>[t.id,t])),[tests])
 const itemMap=useMemo(()=>new Map(items.map(i=>[i.id,i])),[items])
 const load=useCallback(async(hid:string)=>{
  const [p,t,o,i,s,r]=await Promise.all([
   supabase.from('hospital_patients').select('id,patient_number,first_name,last_name').eq('hospital_id',hid).order('created_at',{ascending:false}).limit(1000),
   supabase.from('hospital_lab_tests').select('*').eq('hospital_id',hid).order('name'),
   supabase.from('hospital_lab_orders').select('*').eq('hospital_id',hid).order('ordered_at',{ascending:false}).limit(500),
   supabase.from('hospital_lab_order_items').select('*').eq('hospital_id',hid).order('created_at',{ascending:false}).limit(1000),
   supabase.from('hospital_lab_specimens').select('*').eq('hospital_id',hid).order('collected_at',{ascending:false}).limit(1000),
   supabase.from('hospital_lab_results').select('*').eq('hospital_id',hid).order('entered_at',{ascending:false}).limit(1000)
  ])
  const failed=[p,t,o,i,s,r].find(x=>x.error)
  if(failed?.error)throw failed.error
  setPatients(p.data||[]);setTests(t.data||[]);setOrders(o.data||[]);setItems(i.data||[]);setSpecimens(s.data||[]);setResults(r.data||[])
 },[])
 useEffect(()=>{void(async()=>{
  try{
   setLoading(true)
   const {data:{user}}=await supabase.auth.getUser()
   if(!user)throw new Error('Sign in through hospital staff access first.')
   const {data:h,error:he}=await supabase.from('hospitals').select('id,name,status').eq('slug',slug).maybeSingle()
   if(he||!h||h.status!=='active')throw new Error(he?.message||'Active hospital not found.')
   const {data:m,error:me}=await supabase.from('hospital_memberships').select('role').eq('hospital_id',h.id).eq('user_id',user.id).eq('active',true).maybeSingle()
   if(me||!m)throw new Error(me?.message||'You do not have active hospital access.')
   if(![...clinicalRoles,'lab_technician','records_officer','auditor'].includes(m.role))throw new Error('Your hospital role does not have laboratory access.')
   setHospital(h);setRole(m.role);await load(h.id)
  }catch(e){setError(e instanceof Error?e.message:'Unable to load laboratory.')}
  finally{setLoading(false)}
 })()},[slug,load])
 const refresh=async()=>{if(!hospital)return;try{setError('');await load(hospital.id)}catch(e){setError(e instanceof Error?e.message:'Refresh failed.')}}
 const run=async(action:()=>PromiseLike<{error:any}>,success:string)=>{
  setBusy(true);setError('');setNotice('')
  try{const {error:e}=await action();if(e)throw e;setNotice(success);if(hospital)await load(hospital.id)}
  catch(e){setError(e instanceof Error?e.message:'The operation failed.')}
  finally{setBusy(false)}
 }
 const canOrder=clinicalRoles.includes(role)
 const canLab=labRoles.includes(role)
 const canManageTests=['hospital_owner','hospital_admin'].includes(role)
 const canVerify=labRoles.includes(role)
 const saveTest=(e:FormEvent)=>{e.preventDefault();if(!hospital)return;void run(()=>supabase.from('hospital_lab_tests').insert({...testForm,hospital_id:hospital.id,turnaround_minutes:Number(testForm.turnaround_minutes),unit:testForm.unit||null,reference_range:testForm.reference_range||null}), 'Test added to catalogue.');setShowTest(false)}
 const saveOrder=(e:FormEvent)=>{e.preventDefault();if(!hospital||!orderForm.test_ids.length)return;void(async()=>{
  setBusy(true);setError('');setNotice('')
  try{
   const orderNumber='LAB-'+new Date().getFullYear()+'-'+Date.now().toString().slice(-7)
   const {data:o,error:oe}=await supabase.from('hospital_lab_orders').insert({hospital_id:hospital.id,patient_id:orderForm.patient_id,order_number:orderNumber,priority:orderForm.priority,clinical_notes:orderForm.clinical_notes||null,ordered_by:(await supabase.auth.getUser()).data.user?.id}).select('id').single()
   if(oe||!o)throw oe||new Error('Order was not created.')
   const {error:ie}=await supabase.from('hospital_lab_order_items').insert(orderForm.test_ids.map(test_id=>({hospital_id:hospital.id,order_id:o.id,test_id})))
   if(ie)throw ie
   setNotice('Laboratory order created.');setShowOrder(false);setOrderForm({patient_id:'',priority:'routine',clinical_notes:'',test_ids:[]});await load(hospital.id)
  }catch(e){setError(e instanceof Error?e.message:'Unable to create order.')}
  finally{setBusy(false)}
 })()}
 const saveSpecimen=(e:FormEvent)=>{e.preventDefault();if(!hospital||!collect)return;void(async()=>{setBusy(true);setError('');setNotice('');try{const accession='SP-'+Date.now().toString().slice(-9);const {error:se}=await supabase.from('hospital_lab_specimens').insert({hospital_id:hospital.id,order_item_id:collect.id,accession_number:accession,specimen_type:specimenType,collected_by:(await supabase.auth.getUser()).data.user?.id});if(se)throw se;const {error:ie}=await supabase.from('hospital_lab_order_items').update({status:'collected'}).eq('id',collect.id).eq('hospital_id',hospital.id);if(ie)throw ie;const orderId=items.find(i=>i.id===collect.id)?.order_id;if(orderId)await supabase.from('hospital_lab_orders').update({status:'collecting'}).eq('id',orderId).eq('hospital_id',hospital.id);setNotice('Specimen collected and accessioned.');setCollect(null);await load(hospital.id)}catch(e){setError(e instanceof Error?e.message:'Specimen collection failed.')}finally{setBusy(false)}})()}
 const saveResult=(e:FormEvent)=>{e.preventDefault();if(!hospital||!enter)return;void(async()=>{setBusy(true);setError('');setNotice('');try{const {error:re}=await supabase.from('hospital_lab_results').insert({hospital_id:hospital.id,order_item_id:enter.item.id,specimen_id:enter.specimen.id,...resultForm,unit:resultForm.unit||null,reference_range:resultForm.reference_range||null,result_notes:resultForm.result_notes||null,entered_by:(await supabase.auth.getUser()).data.user?.id});if(re)throw re;const {error:ie}=await supabase.from('hospital_lab_order_items').update({status:'resulted'}).eq('id',enter.item.id).eq('hospital_id',hospital.id);if(ie)throw ie;const orderId=items.find(i=>i.id===enter.item.id)?.order_id;if(orderId)await supabase.from('hospital_lab_orders').update({status:'in_progress'}).eq('id',orderId).eq('hospital_id',hospital.id);setNotice('Result saved as draft.');setEnter(null);setResultForm({result_value:'',unit:'',reference_range:'',abnormal_flag:'normal',result_notes:''});await load(hospital.id)}catch(e){setError(e instanceof Error?e.message:'Result entry failed.')}finally{setBusy(false)}})()}
 const activeOrders=orders.filter(o=>o.status!=='cancelled')
 if(loading)return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] text-sm text-stone-500">Loading laboratory…</main>
 if(!hospital)return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-bold">Laboratory unavailable</h1><p className="mt-3 text-sm text-rose-700">{error}</p><Link className="mt-5 inline-block text-sm font-bold text-[#79583e]" to="/hospital-access">Return to hospital access</Link></main>
 return <main className="min-h-screen bg-[#f8f6f2] px-4 py-6 text-stone-800 sm:px-7"><div className="mx-auto max-w-7xl">
  <Link to={'/hospital/'+slug} className="inline-flex items-center gap-2 text-xs font-bold text-[#79583e]"><ArrowLeft size={14}/> Hospital dashboard</Link>
  <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#9b7654]">{hospital.name}</p><h1 className="mt-1 text-3xl font-extrabold">Laboratory / LIS</h1><p className="mt-1 text-xs text-stone-500">{pretty(role)} · Test orders, specimen tracking and verified results</p></div><div className="flex gap-2"><button onClick={()=>void refresh()} className="rounded-xl border border-stone-200 bg-white p-2.5"><RefreshCw size={16}/></button>{canManageTests&&<button onClick={()=>setShowTest(true)} className={button}><Plus size={14}/> Add test</button>}{canOrder&&<button onClick={()=>setShowOrder(true)} className={button}><Plus size={14}/> New order</button>}</div></div>
  {error&&<p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice&&<p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
  <div className="mt-6 grid gap-3 sm:grid-cols-4">{[{label:'Active orders',value:activeOrders.length},{label:'Tests in catalogue',value:tests.length},{label:'Specimens',value:specimens.length},{label:'Verified results',value:results.filter(r=>r.status==='verified').length}].map(x=><article key={x.label} className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs text-stone-500">{x.label}</p><p className="mt-2 text-2xl font-extrabold">{x.value}</p></article>)}</div>
  <section className="mt-6 rounded-2xl border border-stone-200 bg-white"><div className="flex items-center justify-between border-b border-stone-100 p-5"><div><h2 className="font-extrabold">Laboratory worklist</h2><p className="mt-1 text-xs text-stone-500">Orders grouped by patient and requested investigations</p></div><FlaskConical className="text-[#9b7654]"/></div>
   {activeOrders.length===0?<p className="p-10 text-center text-sm text-stone-400">No laboratory orders yet.</p>:activeOrders.map(o=><article key={o.id} className="border-b border-stone-100 p-5 last:border-0"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold">{patientMap.get(o.patient_id)||'Patient record'} <span className="ml-2 text-xs font-normal text-stone-400">{o.order_number}</span></p><p className="mt-1 text-xs text-stone-500">{pretty(o.priority)} priority · {new Date(o.ordered_at).toLocaleString()} · {pretty(o.status)}</p>{o.clinical_notes&&<p className="mt-2 text-xs text-stone-600">{o.clinical_notes}</p>}</div></div>
    <div className="mt-4 space-y-3">{items.filter(i=>i.order_id===o.id).map(i=>{const test=testMap.get(i.test_id);const specimen=specimens.find(s=>s.order_item_id===i.id);const result=results.find(r=>r.order_item_id===i.id);return <div key={i.id} className="rounded-xl bg-stone-50 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><b className="text-sm">{test?.name||'Investigation'}</b><p className="mt-1 text-[11px] text-stone-500">{test?.code} · {test?.specimen_type} · {pretty(i.status)}</p></div><div className="flex flex-wrap gap-2">{canLab&&!specimen&&<button onClick={()=>{setCollect(i);setSpecimenType(test?.specimen_type||'blood')}} className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-[10px] font-bold">Collect specimen</button>}{canLab&&specimen&&specimen.status==='collected'&&!result&&<button onClick={()=>{setEnter({item:i,specimen});setResultForm({result_value:'',unit:test?.unit||'',reference_range:test?.reference_range||'',abnormal_flag:'normal',result_notes:''})}} className="rounded-lg bg-[#79583e] px-3 py-2 text-[10px] font-bold text-white">Enter result</button>}{canVerify&&result?.status==='draft'&&<button disabled={busy} onClick={()=>void run(()=>supabase.rpc('hospital_verify_lab_result',{p_hospital_id:hospital.id,p_result_id:result.id}),'Laboratory result verified.')} className="rounded-lg bg-emerald-700 px-3 py-2 text-[10px] font-bold text-white">Verify result</button>}</div></div>
      {specimen&&<p className="mt-2 text-xs text-stone-500">Accession {specimen.accession_number} · {pretty(specimen.specimen_type)} · {pretty(specimen.status)}</p>}{result&&<div className="mt-3 rounded-lg border border-stone-200 bg-white p-3"><div className="flex flex-wrap justify-between gap-2"><b className="text-sm">Result: {result.result_value} {result.unit||''}</b><span className={'rounded-full px-2 py-1 text-[10px] font-bold '+(result.status==='verified'?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-700')}>{pretty(result.status)}</span></div><p className="mt-1 text-xs text-stone-500">Reference: {result.reference_range||'Not set'} · Flag: {pretty(result.abnormal_flag)}</p>{result.result_notes&&<p className="mt-2 text-xs text-stone-600">{result.result_notes}</p>}</div>}</div>})}</div>
   </article>)}
  </section>
  <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5"><h2 className="font-extrabold">Test catalogue</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{tests.map(t=><article key={t.id} className="rounded-xl border border-stone-200 p-4"><div className="flex justify-between gap-2"><b className="text-sm">{t.name}</b><span className="text-[10px] text-stone-400">{t.code}</span></div><p className="mt-2 text-xs text-stone-500">{pretty(t.category)} · {pretty(t.specimen_type)}</p><p className="mt-1 text-xs text-stone-500">Reference: {t.reference_range||'Not configured'} {t.unit||''} · TAT {t.turnaround_minutes||1440} min</p></article>)}</div></section>
  <footer className="mt-10 border-t border-stone-200 pt-5 text-[10px] text-stone-400">Grobaltech Technologies · Hospital Laboratory Information System · Tenant-isolated records</footer>
 </div>
 {(showTest||showOrder||collect||enter)&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><section className="my-6 w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl"><div className="mb-5 flex items-center justify-between"><h2 className="font-extrabold">{showTest?'Add laboratory test':showOrder?'Create test order':collect?'Collect specimen':'Enter laboratory result'}</h2><button onClick={()=>{setShowTest(false);setShowOrder(false);setCollect(null);setEnter(null)}} className="text-xl">×</button></div>
 {showTest&&<form onSubmit={saveTest} className="grid gap-3 sm:grid-cols-2"><label className={label}>Test code *<input required className={field} value={testForm.code} onChange={e=>setTestForm({...testForm,code:e.target.value.toUpperCase()})}/></label><label className={label}>Test name *<input required className={field} value={testForm.name} onChange={e=>setTestForm({...testForm,name:e.target.value})}/></label><label className={label}>Category<input className={field} value={testForm.category} onChange={e=>setTestForm({...testForm,category:e.target.value})}/></label><label className={label}>Specimen type<select className={field} value={testForm.specimen_type} onChange={e=>setTestForm({...testForm,specimen_type:e.target.value})}>{['blood','serum','plasma','urine','stool','swab','sputum','csf','tissue','other'].map(x=><option key={x}>{x}</option>)}</select></label><label className={label}>Unit<input className={field} value={testForm.unit} onChange={e=>setTestForm({...testForm,unit:e.target.value})}/></label><label className={label}>Reference range<input className={field} value={testForm.reference_range} onChange={e=>setTestForm({...testForm,reference_range:e.target.value})}/></label><label className={label}>Turnaround (minutes)<input type="number" min="1" max="43200" className={field} value={testForm.turnaround_minutes} onChange={e=>setTestForm({...testForm,turnaround_minutes:e.target.value})}/></label><div className="flex justify-end sm:col-span-2"><button disabled={busy} className={button}>Save test</button></div></form>}
 {showOrder&&<form onSubmit={saveOrder} className="grid gap-3"><label className={label}>Patient *<select required className={field} value={orderForm.patient_id} onChange={e=>setOrderForm({...orderForm,patient_id:e.target.value})}><option value="">Select patient</option>{patients.map(p=><option key={p.id} value={p.id}>{p.patient_number} · {p.first_name} {p.last_name}</option>)}</select></label><label className={label}>Priority<select className={field} value={orderForm.priority} onChange={e=>setOrderForm({...orderForm,priority:e.target.value})}>{['routine','urgent','stat'].map(x=><option key={x}>{x}</option>)}</select></label><div><p className={label}>Requested tests *</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{tests.filter(t=>t.active).map(t=><label key={t.id} className="flex items-center gap-2 rounded-lg bg-stone-50 p-3 text-xs"><input type="checkbox" checked={orderForm.test_ids.includes(t.id)} onChange={e=>setOrderForm(v=>({...v,test_ids:e.target.checked?[...v.test_ids,t.id]:v.test_ids.filter(id=>id!==t.id)}))}/>{t.name} <span className="text-stone-400">({t.code})</span></label>)}</div></div><label className={label}>Clinical notes<textarea rows={2} className={field} value={orderForm.clinical_notes} onChange={e=>setOrderForm({...orderForm,clinical_notes:e.target.value})}/></label><div className="flex justify-end"><button disabled={busy||!orderForm.patient_id||!orderForm.test_ids.length} className={button}>Create order</button></div></form>}
 {collect&&<form onSubmit={saveSpecimen} className="grid gap-3"><p className="text-sm text-stone-600">Collect specimen for {testMap.get(collect.test_id)?.name||'requested test'}.</p><label className={label}>Specimen type<select className={field} value={specimenType} onChange={e=>setSpecimenType(e.target.value)}>{['blood','serum','plasma','urine','stool','swab','sputum','csf','tissue','other'].map(x=><option key={x}>{x}</option>)}</select></label><div className="flex justify-end"><button disabled={busy} className={button}>Record collection</button></div></form>}
 {enter&&<form onSubmit={saveResult} className="grid gap-3 sm:grid-cols-2"><p className="text-sm text-stone-600 sm:col-span-2">{patientMap.get(orders.find(o=>o.id===items.find(i=>i.id===enter.item.id)?.order_id)?.patient_id||'')||'Patient'} · {testMap.get(enter.item.test_id)?.name}</p><label className={label}>Result value *<input required className={field} value={resultForm.result_value} onChange={e=>setResultForm({...resultForm,result_value:e.target.value})}/></label><label className={label}>Unit<input className={field} value={resultForm.unit} onChange={e=>setResultForm({...resultForm,unit:e.target.value})}/></label><label className={label}>Reference range<input className={field} value={resultForm.reference_range} onChange={e=>setResultForm({...resultForm,reference_range:e.target.value})}/></label><label className={label}>Abnormal flag<select className={field} value={resultForm.abnormal_flag} onChange={e=>setResultForm({...resultForm,abnormal_flag:e.target.value})}>{['normal','low','high','critical','positive','negative','abnormal'].map(x=><option key={x}>{x}</option>)}</select></label><label className={label+' sm:col-span-2'}>Result notes<textarea rows={3} className={field} value={resultForm.result_notes} onChange={e=>setResultForm({...resultForm,result_notes:e.target.value})}/></label><div className="flex justify-end sm:col-span-2"><button disabled={busy} className={button}>Save draft result</button></div></form>}
 </section></div>}
 </main>
}
