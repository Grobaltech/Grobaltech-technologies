import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Activity, AlertTriangle, Ambulance, ArrowLeft, CheckCircle2, Clock3, HeartPulse, Plus, RefreshCw, Stethoscope, UserRound, X } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Hospital = { id: string; name: string; slug: string }
type Patient = { id: string; patient_number: string; first_name: string; middle_name: string | null; last_name: string; date_of_birth: string | null; sex: string | null; phone: string | null; blood_group: string | null; allergies: string | null; medical_alerts: string | null }
type Visit = { id: string; patient_id: string; emergency_number: string; arrival_mode: string; arrival_at: string; arrival_notes: string | null; chief_complaint: string; mechanism_of_injury: string | null; status: string; triage_acuity: number | null; triage_category: string | null; disposition: string | null; disposition_notes: string | null; disposition_at: string | null; admission_id: string | null; assigned_clinician_user_id: string | null }
type Triage = { id: string; emergency_visit_id: string; assessed_at: string; acuity: number; triage_category: string; chief_complaint: string; pain_score: number | null; vital_signs: Record<string, string | number>; red_flags: string[]; triage_notes: string | null }
type Intervention = { id: string; emergency_visit_id: string; intervention_type: string; intervention: string; details: string | null; performed_at: string; outcome: string | null }
type Admission = { id: string; patient_id: string; admission_number: string; status: string }
const field = 'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a17b5a]'
const label = 'grid gap-1 text-xs font-semibold text-stone-600'
const action = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50'
const pretty = (v: string) => v.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())
const acuityMeta: Record<number,{name:string;category:string;style:string}> = {
  1:{name:'Immediate',category:'resuscitation',style:'bg-rose-100 text-rose-800 border-rose-200'},
  2:{name:'Very urgent',category:'emergency',style:'bg-orange-100 text-orange-800 border-orange-200'},
  3:{name:'Urgent',category:'urgent',style:'bg-amber-100 text-amber-800 border-amber-200'},
  4:{name:'Less urgent',category:'less_urgent',style:'bg-emerald-100 text-emerald-800 border-emerald-200'},
  5:{name:'Non-urgent',category:'non_urgent',style:'bg-sky-100 text-sky-800 border-sky-200'}
}
const emptyPatient = {first_name:'',middle_name:'',last_name:'',date_of_birth:'',sex:'',phone:'',blood_group:'',allergies:'',medical_alerts:''}
const emptyTriage = {acuity:'3',chief_complaint:'',pain_score:'',bp_systolic:'',bp_diastolic:'',pulse:'',respiratory_rate:'',temperature_c:'',spo2:'',weight_kg:'',glucose_mmol:'',gcs:'',red_flags:'',triage_notes:''}

export default function HospitalEmergency() {
 const {slug=''}=useParams()
 const [hospital,setHospital]=useState<Hospital|null>(null)
 const [role,setRole]=useState('')
 const [patients,setPatients]=useState<Patient[]>([])
 const [visits,setVisits]=useState<Visit[]>([])
 const [triage,setTriage]=useState<Triage[]>([])
 const [interventions,setInterventions]=useState<Intervention[]>([])
 const [admissions,setAdmissions]=useState<Admission[]>([])
 const [selectedId,setSelectedId]=useState('')
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [search,setSearch]=useState('')
 const [showRegister,setShowRegister]=useState(false)
 const [showTriage,setShowTriage]=useState(false)
 const [showIntervention,setShowIntervention]=useState(false)
 const [showDisposition,setShowDisposition]=useState(false)
 const [registerExisting,setRegisterExisting]=useState(true)
 const [patientId,setPatientId]=useState('')
 const [patientForm,setPatientForm]=useState(emptyPatient)
 const [visitForm,setVisitForm]=useState({chief_complaint:'',arrival_mode:'walk_in',arrival_notes:'',mechanism_of_injury:''})
 const [triageForm,setTriageForm]=useState(emptyTriage)
 const [interventionForm,setInterventionForm]=useState({intervention_type:'assessment',intervention:'',details:'',outcome:''})
 const [dispositionForm,setDispositionForm]=useState({disposition:'discharged',notes:'',admission_id:''})
 const canRegister=['hospital_owner','hospital_admin','doctor','nurse','receptionist'].includes(role)
 const canTreat=['hospital_owner','hospital_admin','doctor','nurse'].includes(role)
 const canDispose=['hospital_owner','hospital_admin','doctor'].includes(role)
 const canReadClinical=canTreat||['records_officer','auditor'].includes(role)
 const patientMap=useMemo(()=>new Map(patients.map(p=>[p.id,p])),[patients])
 const selected=visits.find(v=>v.id===selectedId)||null
 const selectedPatient=selected?patientMap.get(selected.patient_id):null
 const activeVisits=visits.filter(v=>['waiting','triaged','in_treatment','awaiting_admission'].includes(v.status))
 const visibleVisits=useMemo(()=>{const q=search.trim().toLowerCase();return activeVisits.filter(v=>{const p=patientMap.get(v.patient_id);return !q||[v.emergency_number,v.chief_complaint,p?.patient_number,p?.first_name,p?.middle_name,p?.last_name,p?.phone].some(x=>String(x||'').toLowerCase().includes(q))})},[activeVisits,patientMap,search])
 const selectedTriage=triage.filter(t=>t.emergency_visit_id===selectedId)
 const selectedInterventions=interventions.filter(i=>i.emergency_visit_id===selectedId)

 const load=useCallback(async()=>{
  setLoading(true);setError('')
  const {data:auth,error:authError}=await supabase.auth.getUser()
  if(authError||!auth.user){setError(authError?.message||'Sign in to access the emergency department.');setLoading(false);return}
  const {data:h,error:hError}=await supabase.from('hospitals').select('id,name,slug').eq('slug',slug).maybeSingle()
  if(hError||!h){setError(hError?.message||'Hospital not found.');setLoading(false);return}
  const {data:m,error:mError}=await supabase.from('hospital_memberships').select('role').eq('hospital_id',h.id).eq('user_id',auth.user.id).eq('active',true).maybeSingle()
  if(mError||!m){setError(mError?.message||'No active hospital membership.');setLoading(false);return}
  setHospital(h);setRole(m.role)
  const hasClinicalAccess=['hospital_owner','hospital_admin','doctor','nurse','records_officer','auditor'].includes(m.role)
  const [p,v]=await Promise.all([
   supabase.from('hospital_patients').select('id,patient_number,first_name,middle_name,last_name,date_of_birth,sex,phone,blood_group,allergies,medical_alerts').eq('hospital_id',h.id).eq('is_active',true).order('created_at',{ascending:false}).limit(1000),
   supabase.from('hospital_emergency_visits').select('*').eq('hospital_id',h.id).order('arrival_at',{ascending:false}).limit(500)
  ])
  if(p.error||v.error){setError(p.error?.message||v.error?.message||'Could not load emergency records.');setLoading(false);return}
  setPatients(p.data||[]);setVisits(v.data||[])
  if(hasClinicalAccess){
   const [t,i]=await Promise.all([
    supabase.from('hospital_emergency_triage').select('*').eq('hospital_id',h.id).order('assessed_at',{ascending:false}).limit(1500),
    supabase.from('hospital_emergency_interventions').select('*').eq('hospital_id',h.id).order('performed_at',{ascending:false}).limit(1500)
   ])
   if(t.error||i.error)setError(t.error?.message||i.error?.message||'Some clinical records could not be loaded.')
   else {setTriage(t.data||[]);setInterventions(i.data||[])}
  } else {setTriage([]);setInterventions([])}
  if(['hospital_owner','hospital_admin','doctor'].includes(m.role)){
   const {data:a,error:aError}=await supabase.from('hospital_admissions').select('id,patient_id,admission_number,status').eq('hospital_id',h.id).in('status',['admitted','active']).order('admitted_at',{ascending:false})
   if(aError)setError(aError.message);else setAdmissions(a.data||[])
  } else setAdmissions([])
  setSelectedId(current=>current&&v.data?.some(x=>x.id===current)?current:(v.data?.find(x=>['waiting','triaged','in_treatment','awaiting_admission'].includes(x.status))?.id||''))
  setLoading(false)
 },[slug,canReadClinical])
 useEffect(()=>{void load()},[load])

 const registerVisit=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!canRegister)return
  setBusy(true);setError('');setNotice('')
  let chosen=patientId
  if(!registerExisting){
   const number='PT-'+new Date().getFullYear()+'-'+Date.now().toString().slice(-7)
   const {data:p,error:pError}=await supabase.from('hospital_patients').insert({hospital_id:hospital.id,patient_number:number,...patientForm,
    middle_name:patientForm.middle_name||null,date_of_birth:patientForm.date_of_birth||null,sex:patientForm.sex||null,phone:patientForm.phone||null,blood_group:patientForm.blood_group||null,allergies:patientForm.allergies||null,medical_alerts:patientForm.medical_alerts||null,created_by:(await supabase.auth.getUser()).data.user?.id}).select('id').single()
   if(pError){setBusy(false);setError(pError.message);return} chosen=p.id
  }
  if(!chosen){setBusy(false);setError('Select or register a patient first.');return}
  const {data:id,error:visitError}=await supabase.rpc('hospital_create_emergency_visit',{p_hospital_id:hospital.id,p_patient_id:chosen,p_chief_complaint:visitForm.chief_complaint,p_arrival_mode:visitForm.arrival_mode,p_arrival_notes:visitForm.arrival_notes||null,p_mechanism_of_injury:visitForm.mechanism_of_injury||null})
  setBusy(false)
  if(visitError){setError(visitError.message);return}
  setNotice('Emergency visit registered and added to the department queue.')
  setShowRegister(false);setVisitForm({chief_complaint:'',arrival_mode:'walk_in',arrival_notes:'',mechanism_of_injury:''});setPatientForm(emptyPatient);setPatientId('')
  await load();if(id)setSelectedId(id)
 }
 const saveTriage=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!selected)return
  const vitals:Record<string,number>={}
  for(const key of ['bp_systolic','bp_diastolic','pulse','respiratory_rate','temperature_c','spo2','weight_kg','glucose_mmol','gcs'] as const){const val=triageForm[key];if(val.trim()!=='')vitals[key]=Number(val)}
  setBusy(true);setError('');setNotice('')
  const {error:e1}=await supabase.rpc('hospital_record_emergency_triage',{p_hospital_id:hospital.id,p_emergency_visit_id:selected.id,p_acuity:Number(triageForm.acuity),p_triage_category:acuityMeta[Number(triageForm.acuity)].category,p_chief_complaint:triageForm.chief_complaint||selected.chief_complaint,p_pain_score:triageForm.pain_score===''?null:Number(triageForm.pain_score),p_vital_signs:vitals,p_red_flags:triageForm.red_flags.split(',').map(x=>x.trim()).filter(Boolean),p_triage_notes:triageForm.triage_notes||null})
  setBusy(false);if(e1){setError(e1.message);return}
  setNotice('Triage assessment recorded.');setShowTriage(false);setTriageForm(emptyTriage);await load()
 }
 const saveIntervention=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!selected)return
  setBusy(true);setError('');setNotice('')
  const {error:e1}=await supabase.rpc('hospital_record_emergency_intervention',{p_hospital_id:hospital.id,p_emergency_visit_id:selected.id,p_intervention_type:interventionForm.intervention_type,p_intervention:interventionForm.intervention,p_details:interventionForm.details||null,p_outcome:interventionForm.outcome||null})
  setBusy(false);if(e1){setError(e1.message);return}
  setNotice('Emergency intervention recorded.');setShowIntervention(false);setInterventionForm({intervention_type:'assessment',intervention:'',details:'',outcome:''});await load()
 }
 const saveDisposition=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!selected)return
  setBusy(true);setError('');setNotice('')
  const {error:e1}=await supabase.rpc('hospital_set_emergency_disposition',{p_hospital_id:hospital.id,p_emergency_visit_id:selected.id,p_disposition:dispositionForm.disposition,p_notes:dispositionForm.notes||null,p_admission_id:dispositionForm.disposition==='admitted'?dispositionForm.admission_id:null})
  setBusy(false);if(e1){setError(e1.message);return}
  setNotice('Emergency disposition recorded.');setShowDisposition(false);await load()
 }
 const statusStyle=(status:string)=>status==='waiting'?'bg-sky-50 text-sky-700':status==='triaged'?'bg-amber-50 text-amber-700':status==='in_treatment'?'bg-violet-50 text-violet-700':status==='awaiting_admission'?'bg-indigo-50 text-indigo-700':'bg-stone-100 text-stone-600'
 if(loading)return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] text-sm text-stone-500">Loading emergency department…</main>
 if(!hospital)return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-bold">Emergency department unavailable</h1><p className="mt-3 text-sm text-rose-700">{error}</p><Link to="/hospital-access" className="mt-5 inline-block text-sm font-bold">Hospital access</Link></main>
 return <main className="min-h-screen bg-[#f8f6f2] px-4 py-6 text-stone-800 sm:px-7"><div className="mx-auto max-w-7xl">
  <Link to={'/hospital/'+slug} className="inline-flex items-center gap-2 text-xs font-bold text-[#79583e]"><ArrowLeft size={14}/> Hospital dashboard</Link>
  <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#9b7654]">{hospital.name}</p><h1 className="mt-1 text-3xl font-extrabold">Emergency & Triage</h1><p className="mt-1 text-xs text-stone-500">Emergency registration · acuity assessment · treatment record · disposition</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="rounded-xl border border-stone-200 bg-white p-2.5"><RefreshCw size={16}/></button>{canRegister&&<button onClick={()=>setShowRegister(true)} className={action}><Plus size={15}/> Register emergency</button>}</div></div>
  {error&&<p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{notice&&<p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
  <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
   {[{label:'Active emergency cases',value:activeVisits.length,icon:Activity},{label:'Immediate / very urgent',value:activeVisits.filter(v=>v.triage_acuity&&v.triage_acuity<=2).length,icon:AlertTriangle},{label:'Awaiting triage',value:activeVisits.filter(v=>v.status==='waiting').length,icon:Clock3},{label:'Awaiting admission',value:activeVisits.filter(v=>v.status==='awaiting_admission').length,icon:Ambulance}].map(k=><article key={k.label} className="rounded-2xl border border-stone-200 bg-white p-4"><div className="flex items-center justify-between"><p className="text-xs text-stone-500">{k.label}</p><k.icon size={17} className="text-[#9b7654]"/></div><p className="mt-2 text-3xl font-extrabold tabular-nums">{k.value}</p></article>)}
  </div>
  <div className="mt-6 grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
   <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-4"><div className="flex items-center justify-between"><h2 className="font-extrabold">Emergency queue</h2><span className="text-xs text-stone-400">{visibleVisits.length} active</span></div><input className={field+' mt-3'} placeholder="Search patient, complaint or ER number" value={search} onChange={e=>setSearch(e.target.value)}/></div>
    {visibleVisits.length===0?<p className="p-8 text-center text-sm text-stone-500">No active emergency cases in the queue.</p>:<div className="max-h-[780px] divide-y divide-stone-100 overflow-y-auto">{[...visibleVisits].sort((a,b)=>(a.triage_acuity||6)-(b.triage_acuity||6)||new Date(a.arrival_at).getTime()-new Date(b.arrival_at).getTime()).map(v=>{const p=patientMap.get(v.patient_id);const active=v.id===selectedId;return <button key={v.id} onClick={()=>setSelectedId(v.id)} className={'w-full p-4 text-left transition '+(active?'bg-[#f7f1e9]':'hover:bg-stone-50')}><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate font-bold">{p?[p.first_name,p.middle_name,p.last_name].filter(Boolean).join(' '):'Patient record'}</p><p className="mt-1 text-[10px] font-semibold text-[#79583e]">{v.emergency_number} · {p?.patient_number||''}</p></div>{v.triage_acuity?<span className={'shrink-0 rounded-lg border px-2 py-1 text-[10px] font-extrabold '+acuityMeta[v.triage_acuity].style}>T{v.triage_acuity} · {acuityMeta[v.triage_acuity].name}</span>:<span className="rounded-lg bg-stone-100 px-2 py-1 text-[10px] font-bold text-stone-500">Not triaged</span>}</div><p className="mt-2 line-clamp-2 text-xs text-stone-600">{v.chief_complaint}</p><div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-stone-400"><span>{new Date(v.arrival_at).toLocaleString()}</span><span>·</span><span>{pretty(v.arrival_mode)}</span><span className={'ml-auto rounded-full px-2 py-1 font-bold '+statusStyle(v.status)}>{pretty(v.status)}</span></div></button>})}</div>}
   </section>
   <section className="min-w-0 rounded-2xl border border-stone-200 bg-white">
    {!selected?<div className="grid min-h-80 place-items-center p-8 text-center"><div><HeartPulse size={34} className="mx-auto text-stone-300"/><h2 className="mt-3 font-bold">Select an emergency case</h2><p className="mt-1 text-sm text-stone-500">Choose a patient from the queue to review their emergency record.</p></div></div>:<div>
     <div className="border-b border-stone-100 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[#9b7654]">{selected.emergency_number}</p><h2 className="mt-1 text-xl font-extrabold">{selectedPatient?[selectedPatient.first_name,selectedPatient.middle_name,selectedPatient.last_name].filter(Boolean).join(' '):'Patient record'}</h2><p className="mt-1 text-xs text-stone-500">{selectedPatient?.patient_number} · {selectedPatient?.sex||'Sex not recorded'} · {selectedPatient?.date_of_birth||'DOB not recorded'} · {selectedPatient?.phone||'No phone'}</p></div><span className={'rounded-full px-3 py-1.5 text-[10px] font-bold '+statusStyle(selected.status)}>{pretty(selected.status)}</span></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-stone-50 p-3"><p className="text-[10px] uppercase text-stone-400">Chief complaint</p><p className="mt-1 text-sm font-semibold">{selected.chief_complaint}</p>{selected.mechanism_of_injury&&<p className="mt-1 text-xs text-stone-500">Mechanism: {selected.mechanism_of_injury}</p>}</div><div className="rounded-xl bg-stone-50 p-3"><p className="text-[10px] uppercase text-stone-400">Arrival</p><p className="mt-1 text-sm font-semibold">{pretty(selected.arrival_mode)} · {new Date(selected.arrival_at).toLocaleString()}</p><p className="mt-1 text-xs text-stone-500">{selected.arrival_notes||'No arrival notes'}</p></div></div>
      {(selectedPatient?.allergies||selectedPatient?.medical_alerts||selectedPatient?.blood_group)&&<div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs"><p className="font-bold text-amber-900">Patient alerts</p><p className="mt-1 text-amber-800">{[selectedPatient.blood_group&&('Blood group: '+selectedPatient.blood_group),selectedPatient.allergies&&('Allergies: '+selectedPatient.allergies),selectedPatient.medical_alerts&&('Medical alerts: '+selectedPatient.medical_alerts)].filter(Boolean).join(' · ')}</p></div>}
      <div className="mt-4 flex flex-wrap gap-2">{canTreat&&['waiting','triaged','in_treatment'].includes(selected.status)&&<><button onClick={()=>setShowTriage(true)} className={action}><HeartPulse size={14}/> {selected.triage_acuity?'Reassess triage':'Record triage'}</button><button onClick={()=>setShowIntervention(true)} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-bold"><Stethoscope size={14}/> Record treatment</button></>}{canDispose&&['waiting','triaged','in_treatment','awaiting_admission'].includes(selected.status)&&<button onClick={()=>setShowDisposition(true)} className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800"><CheckCircle2 size={14}/> Disposition</button>}</div>
     </div>
     {canReadClinical&&<div className="divide-y divide-stone-100">
      <div className="p-5"><h3 className="font-extrabold">Triage history <span className="ml-1 text-xs font-normal text-stone-400">({selectedTriage.length})</span></h3>{selectedTriage.length===0?<p className="mt-3 text-xs text-stone-400">No triage assessment recorded.</p>:selectedTriage.map(t=><article key={t.id} className="mt-3 rounded-xl border border-stone-100 p-3"><div className="flex flex-wrap justify-between gap-2"><span className={'rounded-lg border px-2 py-1 text-[10px] font-bold '+acuityMeta[t.acuity].style}>T{t.acuity} · {acuityMeta[t.acuity].name}</span><span className="text-[10px] text-stone-400">{new Date(t.assessed_at).toLocaleString()}</span></div><p className="mt-2 text-sm">{t.chief_complaint}</p>{t.pain_score!==null&&<p className="mt-1 text-xs text-stone-500">Pain score: {t.pain_score}/10</p>}<div className="mt-2 flex flex-wrap gap-2">{Object.entries(t.vital_signs||{}).map(([k,v])=><span key={k} className="rounded-lg bg-stone-50 px-2 py-1 text-[10px] text-stone-600">{pretty(k)}: {v}</span>)}</div>{t.red_flags?.length>0&&<p className="mt-2 text-xs text-rose-700">Red flags: {t.red_flags.join(', ')}</p>}{t.triage_notes&&<p className="mt-2 whitespace-pre-wrap text-xs text-stone-600">{t.triage_notes}</p>}</article>)}</div>
      <div className="p-5"><h3 className="font-extrabold">Treatment & interventions <span className="ml-1 text-xs font-normal text-stone-400">({selectedInterventions.length})</span></h3>{selectedInterventions.length===0?<p className="mt-3 text-xs text-stone-400">No treatment interventions recorded.</p>:selectedInterventions.map(i=><article key={i.id} className="mt-3 rounded-xl border border-stone-100 p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-bold">{i.intervention}</p><span className="text-[10px] text-stone-400">{new Date(i.performed_at).toLocaleString()}</span></div><p className="mt-1 text-[10px] font-semibold uppercase text-[#9b7654]">{pretty(i.intervention_type)}</p>{i.details&&<p className="mt-2 whitespace-pre-wrap text-xs text-stone-600">{i.details}</p>}{i.outcome&&<p className="mt-2 text-xs text-stone-500">Outcome: {i.outcome}</p>}</article>)}</div>
     </div>}
     {selected.disposition&&<div className="border-t border-stone-100 bg-emerald-50/60 p-5"><h3 className="font-bold">Disposition: {pretty(selected.disposition)}</h3><p className="mt-1 text-xs text-stone-600">{selected.disposition_notes||'No disposition notes'} · {selected.disposition_at?new Date(selected.disposition_at).toLocaleString():''}</p>{selected.admission_id&&<p className="mt-1 text-xs text-stone-600">Admission: {admissions.find(a=>a.id===selected.admission_id)?.admission_number||selected.admission_id}</p>}</div>}
    </div>}
   </section>
  </div>
  <footer className="mt-9 border-t border-stone-200 pt-5 text-[10px] text-stone-400">Grobaltech Technologies · Emergency department · Tenant-isolated clinical records · Record clinical decisions according to hospital protocols</footer>
 </div>
 {showRegister&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={registerVisit} className="my-6 grid w-full max-w-2xl gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><div><h2 className="font-extrabold">Register emergency arrival</h2><p className="mt-1 text-xs text-stone-500">Create a visit for an existing patient or register a new patient first.</p></div><button type="button" onClick={()=>setShowRegister(false)}><X size={18}/></button></div><div className="flex gap-2"><button type="button" onClick={()=>setRegisterExisting(true)} className={'rounded-lg px-3 py-2 text-xs font-bold '+(registerExisting?'bg-[#79583e] text-white':'bg-stone-100')}>Existing patient</button><button type="button" onClick={()=>setRegisterExisting(false)} className={'rounded-lg px-3 py-2 text-xs font-bold '+(!registerExisting?'bg-[#79583e] text-white':'bg-stone-100')}>New patient</button></div>{registerExisting?<label className={label}>Patient *<select required className={field} value={patientId} onChange={e=>setPatientId(e.target.value)}><option value="">Select patient</option>{patients.map(p=><option key={p.id} value={p.id}>{p.patient_number} · {[p.first_name,p.middle_name,p.last_name].filter(Boolean).join(' ')}</option>)}</select></label>:<><div className="grid gap-3 sm:grid-cols-3"><label className={label}>First name *<input required className={field} value={patientForm.first_name} onChange={e=>setPatientForm({...patientForm,first_name:e.target.value})}/></label><label className={label}>Middle name<input className={field} value={patientForm.middle_name} onChange={e=>setPatientForm({...patientForm,middle_name:e.target.value})}/></label><label className={label}>Last name *<input required className={field} value={patientForm.last_name} onChange={e=>setPatientForm({...patientForm,last_name:e.target.value})}/></label></div><div className="grid gap-3 sm:grid-cols-3"><label className={label}>Date of birth<input type="date" className={field} value={patientForm.date_of_birth} onChange={e=>setPatientForm({...patientForm,date_of_birth:e.target.value})}/></label><label className={label}>Sex<select className={field} value={patientForm.sex} onChange={e=>setPatientForm({...patientForm,sex:e.target.value})}><option value="">Not recorded</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label><label className={label}>Phone<input className={field} value={patientForm.phone} onChange={e=>setPatientForm({...patientForm,phone:e.target.value})}/></label></div><label className={label}>Known allergies<input className={field} value={patientForm.allergies} onChange={e=>setPatientForm({...patientForm,allergies:e.target.value})}/></label><label className={label}>Medical alerts<input className={field} value={patientForm.medical_alerts} onChange={e=>setPatientForm({...patientForm,medical_alerts:e.target.value})}/></label></>}
   <div className="border-t border-stone-100 pt-3"><h3 className="mb-3 text-sm font-extrabold">Arrival details</h3><label className={label}>Chief complaint *<textarea required className={field} rows={2} value={visitForm.chief_complaint} onChange={e=>setVisitForm({...visitForm,chief_complaint:e.target.value})}/></label><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className={label}>Arrival mode<select className={field} value={visitForm.arrival_mode} onChange={e=>setVisitForm({...visitForm,arrival_mode:e.target.value})}>{['walk_in','ambulance','police','referral','other'].map(x=><option key={x} value={x}>{pretty(x)}</option>)}</select></label><label className={label}>Mechanism of injury<input className={field} value={visitForm.mechanism_of_injury} onChange={e=>setVisitForm({...visitForm,mechanism_of_injury:e.target.value})}/></label></div><label className={label+' mt-3'}>Arrival notes<input className={field} value={visitForm.arrival_notes} onChange={e=>setVisitForm({...visitForm,arrival_notes:e.target.value})}/></label></div><div className="flex justify-end"><button disabled={busy||(!registerExisting&&(!patientForm.first_name||!patientForm.last_name))} className={action}>Register emergency visit</button></div></form></div>}
 {showTriage&&selected&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={saveTriage} className="my-6 grid w-full max-w-2xl gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><div><h2 className="font-extrabold">Triage assessment</h2><p className="mt-1 text-xs text-stone-500">{selected.emergency_number} · {selectedPatient?.first_name} {selectedPatient?.last_name}</p></div><button type="button" onClick={()=>setShowTriage(false)}><X size={18}/></button></div><label className={label}>Acuity level *<select className={field} value={triageForm.acuity} onChange={e=>setTriageForm({...triageForm,acuity:e.target.value})}>{Object.entries(acuityMeta).map(([k,v])=><option key={k} value={k}>Level {k} · {v.name}</option>)}</select></label><label className={label}>Triage complaint *<textarea required className={field} rows={2} value={triageForm.chief_complaint} onChange={e=>setTriageForm({...triageForm,chief_complaint:e.target.value})} placeholder={selected.chief_complaint}/></label><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{([{k:'bp_systolic',l:'Systolic BP'},{k:'bp_diastolic',l:'Diastolic BP'},{k:'pulse',l:'Pulse / min'},{k:'respiratory_rate',l:'Respiratory / min'},{k:'temperature_c',l:'Temperature °C'},{k:'spo2',l:'SpO₂ %'},{k:'weight_kg',l:'Weight kg'},{k:'glucose_mmol',l:'Glucose mmol/L'},{k:'gcs',l:'GCS'}] as const).map(x=><label key={x.k} className={label}>{x.l}<input type="number" step="any" min="0" className={field} value={triageForm[x.k]} onChange={e=>setTriageForm({...triageForm,[x.k]:e.target.value})}/></label>)}</div><div className="grid grid-cols-2 gap-3"><label className={label}>Pain score (0–10)<input type="number" min="0" max="10" className={field} value={triageForm.pain_score} onChange={e=>setTriageForm({...triageForm,pain_score:e.target.value})}/></label><label className={label}>Red flags (comma separated)<input className={field} value={triageForm.red_flags} onChange={e=>setTriageForm({...triageForm,red_flags:e.target.value})}/></label></div><label className={label}>Triage notes<textarea rows={3} className={field} value={triageForm.triage_notes} onChange={e=>setTriageForm({...triageForm,triage_notes:e.target.value})}/></label><p className="text-[10px] text-stone-400">Record observations and acuity according to your hospital's approved triage protocol.</p><div className="flex justify-end"><button disabled={busy} className={action}>Save triage assessment</button></div></form></div>}
 {showIntervention&&selected&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={saveIntervention} className="my-6 grid w-full max-w-xl gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><h2 className="font-extrabold">Record emergency intervention</h2><button type="button" onClick={()=>setShowIntervention(false)}><X size={18}/></button></div><label className={label}>Intervention type<select className={field} value={interventionForm.intervention_type} onChange={e=>setInterventionForm({...interventionForm,intervention_type:e.target.value})}>{['assessment','medication','procedure','fluid','oxygen','wound_care','monitoring','referral','other'].map(x=><option key={x} value={x}>{pretty(x)}</option>)}</select></label><label className={label}>Intervention / treatment *<input required className={field} value={interventionForm.intervention} onChange={e=>setInterventionForm({...interventionForm,intervention:e.target.value})}/></label><label className={label}>Details<textarea rows={3} className={field} value={interventionForm.details} onChange={e=>setInterventionForm({...interventionForm,details:e.target.value})}/></label><label className={label}>Outcome / response<input className={field} value={interventionForm.outcome} onChange={e=>setInterventionForm({...interventionForm,outcome:e.target.value})}/></label><div className="flex justify-end"><button disabled={busy} className={action}>Save intervention</button></div></form></div>}
 {showDisposition&&selected&&<div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><form onSubmit={saveDisposition} className="my-6 grid w-full max-w-xl gap-3 rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-center justify-between"><h2 className="font-extrabold">Emergency disposition</h2><button type="button" onClick={()=>setShowDisposition(false)}><X size={18}/></button></div><label className={label}>Outcome<select className={field} value={dispositionForm.disposition} onChange={e=>setDispositionForm({...dispositionForm,disposition:e.target.value,admission_id:''})}>{['admitted','discharged','transferred','left_without_being_seen','deceased','referred'].map(x=><option key={x} value={x}>{pretty(x)}</option>)}</select></label>{dispositionForm.disposition==='admitted'&&<label className={label}>Active admission for this patient *<select required className={field} value={dispositionForm.admission_id} onChange={e=>setDispositionForm({...dispositionForm,admission_id:e.target.value})}><option value="">Select existing admission</option>{admissions.filter(a=>a.patient_id===selected.patient_id).map(a=><option key={a.id} value={a.id}>{a.admission_number} · {pretty(a.status)}</option>)}</select><span className="text-[10px] text-stone-400">Create the ward/bed admission in Admissions, Wards & Nursing first.</span></label>}<label className={label}>Disposition notes<textarea rows={3} className={field} value={dispositionForm.notes} onChange={e=>setDispositionForm({...dispositionForm,notes:e.target.value})}/></label><div className="flex justify-end"><button disabled={busy||(dispositionForm.disposition==='admitted'&&!dispositionForm.admission_id)} className={action}>Confirm disposition</button></div></form></div>}
 </main>
}
