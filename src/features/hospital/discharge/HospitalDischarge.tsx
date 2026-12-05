import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, BedDouble, CheckCircle2, ClipboardCheck, Printer, RefreshCw, ShieldCheck, WalletCards } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Admission = { id:string; hospital_id:string; patient_id:string; ward_id:string; bed_id:string; admission_number:string; admission_type:string; reason:string; diagnosis:string|null; status:string; admitted_at:string; discharged_at:string|null }
type Patient = { id:string; patient_number:string; first_name:string; middle_name:string|null; last_name:string; date_of_birth:string|null; sex:string|null }
type Ward = { id:string; name:string }
type Bed = { id:string; bed_number:string; ward_id:string; status:string }
type Department = { id:string; name:string }
type Plan = { id:string; hospital_id:string; admission_id:string; patient_id:string; discharge_type:string; principal_diagnosis:string; secondary_diagnoses:string|null; procedures:string|null; hospital_course:string; condition_at_discharge:string; discharge_destination:string; medications_at_discharge:string|null; diet_activity:string|null; warning_signs:string|null; followup_instructions:string|null; followup_at:string|null; followup_department_id:string|null; followup_appointment_id:string|null; status:string; medical_record_id:string|null; approved_at:string|null; completed_at:string|null }
type Checklist = { id:string; plan_id:string; category:string; task_key:string; label:string; required:boolean; status:string; notes:string|null; completed_by:string|null; completed_at:string|null }
type Invoice = { id:string; invoice_number:string; status:string; total:number; amount_paid:number; balance_due:number; currency:string }
type FormState = { discharge_type:string; principal_diagnosis:string; secondary_diagnoses:string; procedures:string; hospital_course:string; condition_at_discharge:string; discharge_destination:string; medications_at_discharge:string; diet_activity:string; warning_signs:string; followup_instructions:string; followup_at:string; followup_department_id:string }
const field='w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#9b7654] disabled:bg-stone-100'
const button='inline-flex items-center justify-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50'
const emptyForm:FormState={discharge_type:'routine',principal_diagnosis:'',secondary_diagnoses:'',procedures:'',hospital_course:'',condition_at_discharge:'',discharge_destination:'Home',medications_at_discharge:'',diet_activity:'',warning_signs:'',followup_instructions:'',followup_at:'',followup_department_id:''}
const localDateTime=(value:string|null)=>{if(!value)return '';const d=new Date(value);const pad=(n:number)=>String(n).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
const patientName=(p:Patient|undefined)=>p?[p.first_name,p.middle_name,p.last_name].filter(Boolean).join(' '):'Patient record'
const categoryRole:Record<string,string[]>={clinical:['hospital_owner','hospital_admin','doctor','midwife'],nursing:['hospital_owner','hospital_admin','doctor','nurse'],pharmacy:['hospital_owner','hospital_admin','pharmacist'],billing:['hospital_owner','hospital_admin','accountant'],records:['hospital_owner','hospital_admin','records_officer'],follow_up:['hospital_owner','hospital_admin','doctor','nurse','midwife','receptionist'],transport:['hospital_owner','hospital_admin','nurse','receptionist']}
const money=(v:number,currency='UGX')=>new Intl.NumberFormat('en-UG',{style:'currency',currency,maximumFractionDigits:0}).format(Number(v||0))
const summaryBody=(f:FormState,admission:Admission)=>[
 'INPATIENT DISCHARGE SUMMARY', '',
 'Admission: '+admission.admission_number,
 'Admission date: '+new Date(admission.admitted_at).toLocaleString(),
 'Discharge type: '+f.discharge_type.replaceAll('_',' '),
 'Principal diagnosis: '+f.principal_diagnosis,
 f.secondary_diagnoses?'Secondary diagnoses: '+f.secondary_diagnoses:'',
 f.procedures?'Procedures: '+f.procedures:'',
 'Hospital course: '+f.hospital_course,
 'Condition at discharge: '+f.condition_at_discharge,
 'Destination: '+f.discharge_destination,
 f.medications_at_discharge?'Medications at discharge: '+f.medications_at_discharge:'',
 f.diet_activity?'Diet and activity: '+f.diet_activity:'',
 f.warning_signs?'Warning signs: '+f.warning_signs:'',
 f.followup_instructions?'Follow-up: '+f.followup_instructions:'',
 f.followup_at?'Follow-up date: '+new Date(f.followup_at).toLocaleString():''
].filter(Boolean).join('\n')

export default function HospitalDischarge(){
 const {slug=''}=useParams()
 const [searchParams]=useSearchParams()
 const [hospital,setHospital]=useState<{id:string;name:string}|null>(null)
 const [userId,setUserId]=useState('')
 const [role,setRole]=useState('')
 const [admissions,setAdmissions]=useState<Admission[]>([])
 const [patients,setPatients]=useState<Patient[]>([])
 const [wards,setWards]=useState<Ward[]>([])
 const [beds,setBeds]=useState<Bed[]>([])
 const [departments,setDepartments]=useState<Department[]>([])
 const [plans,setPlans]=useState<Plan[]>([])
 const [checklist,setChecklist]=useState<Checklist[]>([])
 const [invoices,setInvoices]=useState<Invoice[]>([])
 const [selectedAdmissionId,setSelectedAdmissionId]=useState(searchParams.get('admission')||'')
 const [form,setForm]=useState<FormState>(emptyForm)
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [pendingRecordId,setPendingRecordId]=useState('')
 const [checkNotes,setCheckNotes]=useState<Record<string,string>>({})
 const [search,setSearch]=useState('')
 const selectedAdmission=admissions.find(a=>a.id===selectedAdmissionId)
 const selectedPlan=plans.find(p=>p.admission_id===selectedAdmissionId)
 const canPrepare=['hospital_owner','hospital_admin','doctor','nurse','midwife'].includes(role)
 const canApprove=['hospital_owner','hospital_admin','doctor','midwife'].includes(role)
 const canComplete=['hospital_owner','hospital_admin','doctor','nurse'].includes(role)
 const patientMap=useMemo(()=>new Map(patients.map(p=>[p.id,p])),[patients])
 const filteredAdmissions=useMemo(()=>admissions.filter(a=>{const p=patientMap.get(a.patient_id);return (a.admission_number+' '+patientName(p)+' '+(p?.patient_number||'')).toLowerCase().includes(search.toLowerCase())}),[admissions,patientMap,search])
 const pendingCount=checklist.filter(x=>x.required&&x.status==='pending').length
 const preApprovalPendingCount=checklist.filter(x=>x.required&&x.status==='pending'&&x.task_key!=='records_filed').length
 const totalBalance=invoices.reduce((s,x)=>s+Number(x.balance_due||0),0)
 const load=useCallback(async(hospitalId:string)=>{
  setLoading(true);setError('')
  const [a,p,w,b,d,pl]=await Promise.all([
   supabase.from('hospital_admissions').select('id,hospital_id,patient_id,ward_id,bed_id,admission_number,admission_type,reason,diagnosis,status,admitted_at,discharged_at').eq('hospital_id',hospitalId).order('admitted_at',{ascending:false}).limit(500),
   supabase.from('hospital_patients').select('id,patient_number,first_name,middle_name,last_name,date_of_birth,sex').eq('hospital_id',hospitalId).order('last_name').limit(2000),
   supabase.from('hospital_wards').select('id,name').eq('hospital_id',hospitalId).order('name'),
   supabase.from('hospital_beds').select('id,bed_number,ward_id,status').eq('hospital_id',hospitalId).order('bed_number'),
   supabase.from('hospital_departments').select('id,name').eq('hospital_id',hospitalId).eq('active',true).order('name'),
   supabase.from('hospital_discharge_plans').select('*').eq('hospital_id',hospitalId).order('created_at',{ascending:false}).limit(500)
  ])
  const fail=a.error||p.error||w.error||b.error||d.error||pl.error
  if(fail){setError(fail.message);setLoading(false);return}
  setAdmissions(a.data||[]);setPatients(p.data||[]);setWards(w.data||[]);setBeds(b.data||[]);setDepartments(d.data||[]);setPlans(pl.data||[])
  const preferred=searchParams.get('admission')
  setSelectedAdmissionId(current=>current&&(a.data||[]).some(x=>x.id===current)?current:(preferred&&(a.data||[]).some(x=>x.id===preferred))?preferred:(a.data||[]).find(x=>x.status==='admitted')?.id||(a.data||[])[0]?.id||'')
  setLoading(false)
 },[searchParams])
 useEffect(()=>{void(async()=>{
  const {data:{user}}=await supabase.auth.getUser()
  if(!user){setError('Sign in with your hospital staff account.');setLoading(false);return}
  setUserId(user.id)
  const {data:h,error:he}=await supabase.from('hospitals').select('id,name,status').eq('slug',slug).maybeSingle()
  if(he||!h||h.status!=='active'){setError(he?.message||'Active hospital not found.');setLoading(false);return}
  const {data:m,error:me}=await supabase.from('hospital_memberships').select('role').eq('hospital_id',h.id).eq('user_id',user.id).eq('active',true).maybeSingle()
  if(me||!m){setError(me?.message||'You do not have active membership in this hospital.');setLoading(false);return}
  setHospital({id:h.id,name:h.name});setRole(m.role);await load(h.id)
 })()},[slug,load])
 useEffect(()=>{if(!selectedPlan){setChecklist([]);setForm({...emptyForm,principal_diagnosis:selectedAdmission?.diagnosis||''});setPendingRecordId('');return}
  setForm({discharge_type:selectedPlan.discharge_type,principal_diagnosis:selectedPlan.principal_diagnosis,secondary_diagnoses:selectedPlan.secondary_diagnoses||'',procedures:selectedPlan.procedures||'',hospital_course:selectedPlan.hospital_course,condition_at_discharge:selectedPlan.condition_at_discharge,discharge_destination:selectedPlan.discharge_destination,medications_at_discharge:selectedPlan.medications_at_discharge||'',diet_activity:selectedPlan.diet_activity||'',warning_signs:selectedPlan.warning_signs||'',followup_instructions:selectedPlan.followup_instructions||'',followup_at:localDateTime(selectedPlan.followup_at),followup_department_id:selectedPlan.followup_department_id||''})
  setPendingRecordId(selectedPlan.medical_record_id||'')
 },[selectedPlan?.id,selectedAdmissionId])
 useEffect(()=>{if(!hospital||!selectedPlan){setChecklist([]);return}
  void supabase.from('hospital_discharge_checklist_items').select('*').eq('hospital_id',hospital.id).eq('plan_id',selectedPlan.id).order('created_at').then(({data,error:e})=>{if(e)setError(e.message);else setChecklist(data||[])})
 },[hospital?.id,selectedPlan?.id])
 useEffect(()=>{if(!hospital||!selectedAdmission){setInvoices([]);return}
  void supabase.from('hospital_invoices').select('id,invoice_number,status,total,amount_paid,balance_due,currency').eq('hospital_id',hospital.id).eq('admission_id',selectedAdmission.id).order('issued_at',{ascending:false}).then(({data,error:e})=>{if(e)setError(e.message);else setInvoices(data||[])})
 },[hospital?.id,selectedAdmission?.id])
 const refresh=async()=>{if(hospital)await load(hospital.id)}
 const createPlan=async()=>{
  if(!hospital||!selectedAdmission||!canPrepare)return
  setSaving(true);setError('');setNotice('')
  const details={...form,followup_at:form.followup_at?new Date(form.followup_at).toISOString():null,followup_department_id:form.followup_department_id||null}
  const {error:e1}=await supabase.rpc('hospital_create_discharge_plan',{p_hospital_id:hospital.id,p_admission_id:selectedAdmission.id,p_details:details})
  setSaving(false)
  if(e1){setError(e1.message);return}
  setNotice('Discharge plan created. Complete the departmental checklist before clinical sign-off.')
  await load(hospital.id)
 }
 const saveDraft=async()=>{
  if(!hospital||!selectedPlan||selectedPlan.status!=='draft')return
  setSaving(true);setError('');setNotice('')
  const payload={...form,followup_at:form.followup_at?new Date(form.followup_at).toISOString():null,followup_department_id:form.followup_department_id||null}
  const {error:e}=await supabase.from('hospital_discharge_plans').update(payload).eq('hospital_id',hospital.id).eq('id',selectedPlan.id)
  setSaving(false)
  if(e)setError(e.message);else{setNotice('Discharge plan saved.');await refresh()}
 }
 const updateCheck=async(item:Checklist,status:string)=>{
  if(!hospital||item.status!=='pending')return
  setSaving(true);setError('');setNotice('')
  const note=checkNotes[item.id]||''
  const {error:e}=await supabase.from('hospital_discharge_checklist_items').update({status,notes:note||null}).eq('hospital_id',hospital.id).eq('plan_id',item.plan_id).eq('id',item.id)
  setSaving(false)
  if(e)setError(e.message);else{setNotice(item.label+' updated.');const {data}=await supabase.from('hospital_discharge_checklist_items').select('*').eq('hospital_id',hospital.id).eq('plan_id',item.plan_id).order('created_at');setChecklist(data||[])}
 }
 const approve=async()=>{
  if(!hospital||!selectedAdmission||!selectedPlan||!canApprove)return
  setSaving(true);setError('');setNotice('')
  const body=summaryBody(form,selectedAdmission)
  let recordId=pendingRecordId
  if(recordId){
   const {error:e}=await supabase.from('hospital_medical_records').update({title:'Discharge Summary · '+selectedAdmission.admission_number,summary:form.principal_diagnosis,body}).eq('hospital_id',hospital.id).eq('id',recordId)
   if(e){setSaving(false);setError(e.message);return}
  }else{
   const {data:record,error:e}=await supabase.from('hospital_medical_records').insert({hospital_id:hospital.id,patient_id:selectedAdmission.patient_id,record_type:'discharge_summary',title:'Discharge Summary · '+selectedAdmission.admission_number,summary:form.principal_diagnosis,body,confidentiality:'standard',created_by:userId}).select('id').single()
   if(e||!record){setSaving(false);setError(e?.message||'Could not prepare the discharge summary record.');return}
   recordId=record.id;setPendingRecordId(recordId)
  }
  const {error:e2}=await supabase.rpc('hospital_approve_discharge_plan',{p_hospital_id:hospital.id,p_plan_id:selectedPlan.id,p_medical_record_id:recordId})
  setSaving(false)
  if(e2)setError(e2.message);else{setNotice('Discharge plan approved and the discharge summary signed and locked in the patient record.');setPendingRecordId('');await refresh()}
 }
 const complete=async()=>{
  if(!hospital||!selectedPlan||!canComplete)return
  if(!window.confirm('Complete this discharge? The admission will close, the bed will be released and any planned follow-up appointment will be created.'))return
  setSaving(true);setError('');setNotice('')
  const {error:e}=await supabase.rpc('hospital_complete_discharge_plan',{p_hospital_id:hospital.id,p_plan_id:selectedPlan.id})
  setSaving(false)
  if(e)setError(e.message);else{setNotice('Discharge completed. Admission closed and bed released.');await refresh()}
 }
 const patient=selectedAdmission?patientMap.get(selectedAdmission.patient_id):undefined
 const wardName=(id:string)=>wards.find(w=>w.id===id)?.name||'Ward'
 const bedName=(id:string)=>beds.find(b=>b.id===id)?.bed_number||'Bed'
 const editable=!!selectedPlan&&selectedPlan.status==='draft'&&canPrepare
 if(loading)return <main className="grid min-h-screen place-items-center bg-[#faf8f5] text-sm font-semibold text-stone-500">Loading discharge workspace…</main>
 if(error&&!hospital)return <main className="mx-auto max-w-xl p-8"><p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p></main>
 return <main className="min-h-screen bg-[#faf8f5] text-stone-900">
  <header className="border-b border-stone-200 bg-white px-4 py-4 sm:px-7"><div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3"><div><Link to={`/hospital/${slug}/workspace`} className="mb-2 inline-flex items-center gap-2 text-xs font-bold text-stone-500"><ArrowLeft size={14}/> Hospital workspace</Link><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b7654]">Inpatient care</p><h1 className="text-xl font-extrabold">Discharge summary & planning</h1><p className="mt-1 text-xs text-stone-500">{hospital?.name} · Clinical sign-off · departmental clearance</p></div><div className="flex gap-2"><button onClick={()=>window.print()} className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold"><Printer size={14} className="mr-1 inline"/> Print</button><button onClick={()=>void refresh()} className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold"><RefreshCw size={14}/></button></div></div></header>
  <div className="mx-auto max-w-[1500px] space-y-5 px-4 py-6 sm:px-7">
   {error&&<p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{notice&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={15} className="mr-2 inline"/>{notice}</p>}
   <div className="grid gap-5 xl:grid-cols-[340px_1fr]">
    <aside className="space-y-4"><section className="rounded-2xl border border-stone-200 bg-white p-4"><h2 className="font-extrabold">Admission register</h2><p className="mt-1 text-xs text-stone-500">Select an inpatient to prepare or review discharge</p><input className={field+' mt-3'} placeholder="Search patient or admission" value={search} onChange={e=>setSearch(e.target.value)}/><div className="mt-3 max-h-[65vh] space-y-2 overflow-y-auto">{filteredAdmissions.map(a=>{const p=patientMap.get(a.patient_id);const active=a.status==='admitted';const plan=plans.find(x=>x.admission_id===a.id);return <button key={a.id} onClick={()=>setSelectedAdmissionId(a.id)} className={'w-full rounded-xl border p-3 text-left '+(selectedAdmissionId===a.id?'border-[#9b7654] bg-[#fbf7f2]':'border-stone-100 hover:bg-stone-50')}><div className="flex items-center justify-between gap-2"><b className="text-sm">{patientName(p)}</b><span className={'rounded-full px-2 py-1 text-[9px] font-bold uppercase '+(active?'bg-emerald-50 text-emerald-700':'bg-stone-100 text-stone-500')}>{active?'Admitted':a.status}</span></div><p className="mt-1 text-[10px] text-stone-500">{a.admission_number} · {p?.patient_number||'No MRN'}</p><p className="mt-1 text-[10px] text-stone-500">{wardName(a.ward_id)} / {bedName(a.bed_id)}</p>{plan&&<p className="mt-2 text-[10px] font-bold text-[#79583e]">Discharge plan: {plan.status.replaceAll('_',' ')}</p>}</button>})}{filteredAdmissions.length===0&&<p className="py-8 text-center text-xs text-stone-400">No admissions found.</p>}</div></section></aside>
    <section className="space-y-5">
     {!selectedAdmission?<div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">Select an admission to begin.</div>:<>
      <section className="rounded-2xl border border-stone-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-widest text-[#9b7654]">Selected patient</p><h2 className="mt-1 text-xl font-extrabold">{patientName(patient)}</h2><p className="mt-1 text-xs text-stone-500">{patient?.patient_number} · {selectedAdmission.admission_number} · {selectedAdmission.admission_type.replaceAll('_',' ')}</p><p className="mt-1 text-xs text-stone-500">{wardName(selectedAdmission.ward_id)} / Bed {bedName(selectedAdmission.bed_id)} · Admitted {new Date(selectedAdmission.admitted_at).toLocaleString()}</p></div><span className={'rounded-full px-3 py-1.5 text-[10px] font-bold uppercase '+(selectedAdmission.status==='admitted'?'bg-emerald-50 text-emerald-700':'bg-stone-100 text-stone-500')}>{selectedAdmission.status}</span></div></section>
      {!selectedPlan&&selectedAdmission.status==='admitted'&&canPrepare&&<section className="rounded-2xl border border-stone-200 bg-white p-5"><div className="flex items-center gap-2"><ClipboardCheck className="text-[#9b7654]"/><h2 className="font-extrabold">Start discharge planning</h2></div><p className="mt-1 text-xs text-stone-500">Create the clinical plan first. Departmental clearances and clinician sign-off follow.</p><button onClick={()=>void createPlan()} className={button+' mt-4'} disabled={saving}><ClipboardCheck size={15}/>{saving?'Creating…':'Create discharge plan'}</button></section>}
      {selectedPlan&&<>
       <section className="rounded-2xl border border-stone-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-extrabold">Clinical discharge plan</h2><p className="mt-1 text-xs text-stone-500">Document diagnosis, treatment course, condition, medications and follow-up.</p></div><span className="rounded-full bg-stone-100 px-3 py-1.5 text-[10px] font-bold uppercase">{selectedPlan.status.replaceAll('_',' ')}</span></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-xs font-semibold text-stone-600">Discharge type<select className={field} disabled={!editable} value={form.discharge_type} onChange={e=>setForm({...form,discharge_type:e.target.value})}><option value="routine">Routine</option><option value="against_medical_advice">Against medical advice</option><option value="transferred">Transferred to another facility</option></select></label><label className="grid gap-1 text-xs font-semibold text-stone-600">Principal diagnosis<input className={field} disabled={!editable} value={form.principal_diagnosis} onChange={e=>setForm({...form,principal_diagnosis:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600 sm:col-span-2">Secondary diagnoses<textarea className={field} disabled={!editable} rows={2} value={form.secondary_diagnoses} onChange={e=>setForm({...form,secondary_diagnoses:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600 sm:col-span-2">Procedures and interventions<textarea className={field} disabled={!editable} rows={2} value={form.procedures} onChange={e=>setForm({...form,procedures:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600 sm:col-span-2">Hospital course / treatment summary<textarea className={field} disabled={!editable} rows={4} value={form.hospital_course} onChange={e=>setForm({...form,hospital_course:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600 sm:col-span-2">Condition at discharge<textarea className={field} disabled={!editable} rows={2} value={form.condition_at_discharge} onChange={e=>setForm({...form,condition_at_discharge:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600">Discharge destination<input className={field} disabled={!editable} value={form.discharge_destination} onChange={e=>setForm({...form,discharge_destination:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600">Discharge medications<textarea className={field} disabled={!editable} rows={3} value={form.medications_at_discharge} onChange={e=>setForm({...form,medications_at_discharge:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600">Diet and activity<textarea className={field} disabled={!editable} rows={2} value={form.diet_activity} onChange={e=>setForm({...form,diet_activity:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600">Warning signs / when to return<textarea className={field} disabled={!editable} rows={2} value={form.warning_signs} onChange={e=>setForm({...form,warning_signs:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600">Follow-up date and time<input type="datetime-local" className={field} disabled={!editable} value={form.followup_at} onChange={e=>setForm({...form,followup_at:e.target.value})}/></label><label className="grid gap-1 text-xs font-semibold text-stone-600">Follow-up department<select className={field} disabled={!editable} value={form.followup_department_id} onChange={e=>setForm({...form,followup_department_id:e.target.value})}><option value="">No department selected</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className="grid gap-1 text-xs font-semibold text-stone-600 sm:col-span-2">Follow-up instructions<textarea className={field} disabled={!editable} rows={2} value={form.followup_instructions} onChange={e=>setForm({...form,followup_instructions:e.target.value})}/></label></div>
        {editable&&<div className="mt-4 flex flex-wrap justify-end gap-2"><button onClick={()=>void saveDraft()} disabled={saving} className={button}>Save draft</button></div>}
        {selectedPlan.medical_record_id&&<p className="mt-3 text-xs text-emerald-700"><ShieldCheck size={14} className="mr-1 inline"/> Signed discharge summary stored in the patient's medical record.</p>}
        {selectedPlan.followup_appointment_id&&<p className="mt-2 text-xs text-emerald-700"><CheckCircle2 size={14} className="mr-1 inline"/> Follow-up appointment created.</p>}
       </section>
       <section className="rounded-2xl border border-stone-200 bg-white p-5"><div className="flex items-center justify-between gap-3"><div><h2 className="font-extrabold">Departmental discharge clearance</h2><p className="mt-1 text-xs text-stone-500">{checklist.filter(x=>x.status!=='pending').length} of {checklist.length} items resolved · {pendingCount} required outstanding</p></div><ClipboardCheck className="text-[#9b7654]"/></div><div className="mt-4 space-y-3">{checklist.map(item=>{const allowed=(categoryRole[item.category]||[]).includes(role);return <article key={item.id} className="rounded-xl border border-stone-100 p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wider text-[#9b7654]">{item.category.replaceAll('_',' ')} · {item.required?'Required':'Optional'}</p><p className="mt-1 text-sm font-semibold">{item.label}</p><p className="mt-1 text-[10px] text-stone-500">{item.status==='pending'?'Awaiting clearance':item.status==='completed'?'Completed':'Marked not applicable'}{item.completed_at?' · '+new Date(item.completed_at).toLocaleString():''}</p>{item.notes&&<p className="mt-1 text-xs text-stone-500">Note: {item.notes}</p>}</div><span className={'rounded-full px-2 py-1 text-[9px] font-bold uppercase '+(item.status==='pending'?'bg-amber-50 text-amber-700':'bg-emerald-50 text-emerald-700')}>{item.status.replaceAll('_',' ')}</span></div>{item.status==='pending'&&allowed&&(selectedPlan.status==='draft'||selectedPlan.status==='approved')&&<div className="mt-3 space-y-2"><input className={field} placeholder="Completion note; required when not applicable" value={checkNotes[item.id]||''} onChange={e=>setCheckNotes({...checkNotes,[item.id]:e.target.value})}/><div className="flex flex-wrap gap-2"><button disabled={saving} onClick={()=>void updateCheck(item,'completed')} className={button}>Mark complete</button><button disabled={saving} onClick={()=>void updateCheck(item,'not_applicable')} className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold">Not applicable</button></div></div>}</article>})}</div></section>
       <section className="grid gap-4 lg:grid-cols-2"><article className="rounded-2xl border border-stone-200 bg-white p-5"><div className="flex items-center gap-2"><WalletCards className="text-[#9b7654]"/><h2 className="font-extrabold">Billing review</h2></div><p className="mt-1 text-xs text-stone-500">Admission-linked invoices. Financial clearance is recorded in the checklist; an outstanding balance can be documented with an approved arrangement.</p><div className="mt-3 space-y-2">{invoices.map(i=><div key={i.id} className="flex items-center justify-between rounded-xl bg-stone-50 p-3 text-xs"><div><b>{i.invoice_number}</b><p className="mt-1 text-stone-500">{i.status} · Total {money(i.total,i.currency)}</p></div><div className="text-right"><b>{money(i.balance_due,i.currency)}</b><p className="mt-1 text-stone-500">Balance due</p></div></div>)}{invoices.length===0&&<p className="py-3 text-xs text-stone-500">No admission-linked invoices found.</p>}</div><p className="mt-3 border-t border-stone-100 pt-3 text-sm font-extrabold">Outstanding balance: {money(totalBalance,invoices[0]?.currency||'UGX')}</p></article><article className="rounded-2xl border border-stone-200 bg-white p-5"><div className="flex items-center gap-2"><BedDouble className="text-[#9b7654]"/><h2 className="font-extrabold">Bed and discharge status</h2></div><p className="mt-2 text-sm text-stone-600">The bed remains assigned until the approved discharge is completed. The completion transaction closes the admission and releases the bed in the same database transaction.</p><p className="mt-3 text-xs text-stone-500">Current bed status: {beds.find(b=>b.id===selectedAdmission.bed_id)?.status||'Unknown'}</p></article></section>
       {selectedPlan.status==='draft'&&canApprove&&<section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8d9c8] bg-[#fbf7f2] p-5"><div><h2 className="font-extrabold">Clinical approval</h2><p className="mt-1 text-xs text-stone-600">The approving clinician signs and locks the discharge summary in the medical record.</p></div><button disabled={saving||preApprovalPendingCount>0||!form.principal_diagnosis.trim()||!form.hospital_course.trim()||!form.condition_at_discharge.trim()} onClick={()=>void approve()} className={button}><ShieldCheck size={15}/>{saving?'Approving…':'Approve and sign discharge summary'}</button></section>}
       {selectedPlan.status==='approved'&&canComplete&&<section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><div><h2 className="font-extrabold">Ready for discharge</h2><p className="mt-1 text-xs text-stone-600">All required clearances are complete. Complete discharge to close the admission and release the bed.</p></div><button disabled={saving||pendingCount>0} onClick={()=>void complete()} className={button}><CheckCircle2 size={15}/>{saving?'Completing…':'Complete discharge'}</button></section>}
      </>}
     </>}
    </section>
   </div>
   <footer className="flex flex-wrap justify-between gap-2 border-t border-stone-200 pt-4 text-[10px] text-stone-400"><span>Grobaltech Technologies · Hospital EMR</span><span>Clinical sign-off · departmental clearance · audited discharge workflow</span></footer>
  </div>
 </main>
}
