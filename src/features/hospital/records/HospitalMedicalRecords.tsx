import { useCallback,useEffect,useMemo,useState } from 'react'
import type { FormEvent } from 'react'
import { Link,useParams } from 'react-router-dom'
import { ArrowLeft,RefreshCw,FileText,Upload,Download,ShieldCheck,Lock,Search,Plus,History,PenLine } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Hospital={id:string;name:string;slug:string}
type Patient={id:string;patient_number:string;first_name:string;middle_name:string|null;last_name:string;date_of_birth:string|null;sex:string|null}
type RecordRow={id:string;patient_id:string;encounter_id:string|null;record_type:string;title:string;summary:string|null;body:string;confidentiality:string;status:string;recorded_at:string;created_by:string;signed_by:string|null;signed_at:string|null;amended_from_id:string|null;amendment_reason:string|null}
type DocumentRow={id:string;patient_id:string;medical_record_id:string|null;title:string;document_type:string;file_name:string;mime_type:string;file_size_bytes:number;storage_path:string;confidentiality:string;upload_status:string;created_at:string;uploaded_by:string}
type AccessRow={id:number;patient_id:string;medical_record_id:string|null;document_id:string|null;access_action:string;actor_user_id:string;accessed_at:string}
const field='w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a17b5a]'
const button='inline-flex items-center justify-center gap-2 rounded-xl bg-[#79583e] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50'
const label='grid gap-1 text-xs font-semibold text-stone-600'
const pretty=(v:string)=>v.replaceAll('_',' ').replace(/\b\w/g,x=>x.toUpperCase())
const patientName=(p:Patient)=>[p.first_name,p.middle_name,p.last_name].filter(Boolean).join(' ')
const maxBytes=15*1024*1024
const accepted=['application/pdf','image/jpeg','image/png','image/webp','text/plain']
export default function HospitalMedicalRecords(){
 const {slug=''}=useParams()
 const [hospital,setHospital]=useState<Hospital|null>(null),[role,setRole]=useState('')
 const [patients,setPatients]=useState<Patient[]>([]),[records,setRecords]=useState<RecordRow[]>([]),[documents,setDocuments]=useState<DocumentRow[]>([]),[access,setAccess]=useState<AccessRow[]>([])
 const [patientId,setPatientId]=useState(''),[selectedRecord,setSelectedRecord]=useState<RecordRow|null>(null)
 const [search,setSearch]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [recordForm,setRecordForm]=useState({record_type:'clinical_note',title:'',summary:'',body:'',confidentiality:'standard',encounter_id:''})
 const [amendForm,setAmendForm]=useState({reason:'',body:''}),[showAmend,setShowAmend]=useState(false)
 const [docForm,setDocForm]=useState({title:'',document_type:'other',confidentiality:'standard',medical_record_id:''}),[file,setFile]=useState<File|null>(null)
 const canRead=['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer','auditor'].includes(role)
 const canWrite=['hospital_owner','hospital_admin','doctor','nurse','midwife','records_officer'].includes(role)
 const canSign=['hospital_owner','hospital_admin','doctor','midwife'].includes(role)
 const selectedPatient=patients.find(p=>p.id===patientId)||null
 const patientMap=useMemo(()=>new Map(patients.map(p=>[p.id,p.patient_number+' · '+patientName(p)])),[patients])
 const visiblePatients=useMemo(()=>patients.filter(p=>(patientName(p)+' '+p.patient_number+' '+(p.date_of_birth||'')).toLowerCase().includes(search.toLowerCase())),[patients,search])
 const patientRecords=useMemo(()=>records.filter(r=>r.patient_id===patientId),[records,patientId])
 const patientDocuments=useMemo(()=>documents.filter(d=>d.patient_id===patientId),[documents,patientId])
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  const {data:userData}=await supabase.auth.getUser()
  if(!userData.user){setError('Sign in with your hospital staff account.');setLoading(false);return}
  const {data:h,error:he}=await supabase.from('hospitals').select('id,name,slug').eq('slug',slug).maybeSingle()
  if(he||!h){setError(he?.message||'Hospital not found.');setLoading(false);return}
  const {data:m,error:me}=await supabase.from('hospital_memberships').select('role').eq('hospital_id',h.id).eq('user_id',userData.user.id).eq('active',true).maybeSingle()
  if(me||!m){setError(me?.message||'No active membership for this hospital.');setLoading(false);return}
  setHospital(h);setRole(m.role)
  const [p,r,d,a]=await Promise.all([
   supabase.from('hospital_patients').select('id,patient_number,first_name,middle_name,last_name,date_of_birth,sex').eq('hospital_id',h.id).eq('is_active',true).order('last_name').limit(2000),
   supabase.from('hospital_medical_records').select('*').eq('hospital_id',h.id).order('recorded_at',{ascending:false}).limit(2000),
   supabase.from('hospital_medical_documents').select('*').eq('hospital_id',h.id).neq('upload_status','archived').order('created_at',{ascending:false}).limit(2000),
   supabase.from('hospital_medical_record_access_logs').select('*').eq('hospital_id',h.id).order('accessed_at',{ascending:false}).limit(250)
  ])
  const failure=p.error||r.error||d.error||a.error
  if(failure)setError(failure.message)
  else{setPatients(p.data||[]);setRecords(r.data||[]);setDocuments(d.data||[]);setAccess(a.data||[]);if(!patientId&&p.data?.length)setPatientId(p.data[0].id)}
  setLoading(false)
 },[slug,patientId])
 useEffect(()=>{void load()},[load])
 const logAccess=async(patient:string,record:string|null,document:string|null,action:string)=>{
  if(!hospital)return
  const {error:e}=await supabase.rpc('hospital_log_medical_record_access',{p_hospital_id:hospital.id,p_patient_id:patient,p_record_id:record,p_document_id:document,p_action:action})
  if(e)throw e
 }
 const createRecord=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!patientId||!canWrite)return
  setBusy(true);setError('');setNotice('')
  const {data:userData}=await supabase.auth.getUser()
  const {data,error:e1}=await supabase.from('hospital_medical_records').insert({hospital_id:hospital.id,patient_id:patientId,record_type:recordForm.record_type,title:recordForm.title.trim(),summary:recordForm.summary.trim()||null,body:recordForm.body.trim(),confidentiality:recordForm.confidentiality,encounter_id:recordForm.encounter_id||null,created_by:userData.user?.id}).select('*').single()
  setBusy(false)
  if(e1){setError(e1.message);return}
  setRecordForm({record_type:'clinical_note',title:'',summary:'',body:'',confidentiality:'standard',encounter_id:''})
  setNotice('Draft medical record saved. Sign-off is a separate clinical action.')
  setSelectedRecord(data as RecordRow)
  await load()
 }
 const signRecord=async(record:RecordRow)=>{
  if(!hospital||!canSign)return
  setBusy(true);setError('');setNotice('')
  const {error:e}=await supabase.rpc('hospital_sign_medical_record',{p_hospital_id:hospital.id,p_record_id:record.id})
  setBusy(false)
  if(e)setError(e.message);else{setNotice('Record signed and locked. Further corrections must be added as a linked amendment.');await load()}
 }
 const createAmendment=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!selectedRecord)return
  setBusy(true);setError('');setNotice('')
  const {data,error:e1}=await supabase.rpc('hospital_create_medical_record_amendment',{p_hospital_id:hospital.id,p_record_id:selectedRecord.id,p_reason:amendForm.reason,p_body:amendForm.body})
  setBusy(false)
  if(e1)setError(e1.message);else{setNotice('Amendment draft created and linked to the original signed record.');setShowAmend(false);setAmendForm({reason:'',body:''});await load()}
 }
 const uploadDocument=async(e:FormEvent)=>{
  e.preventDefault();if(!hospital||!patientId||!file||!canWrite)return
  if(!accepted.includes(file.type)){setError('Only PDF, JPEG, PNG, WebP and plain-text files are accepted.');return}
  if(file.size<1||file.size>maxBytes){setError('File must be smaller than 15 MB.');return}
  setBusy(true);setError('');setNotice('')
  const {data:userData}=await supabase.auth.getUser()
  const id=crypto.randomUUID(),safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,180)||'document'
  const path= hospital.id+'/'+patientId+'/'+id+'/'+safeName
  const {error:metaError}=await supabase.from('hospital_medical_documents').insert({id,hospital_id:hospital.id,patient_id:patientId,medical_record_id:docForm.medical_record_id||null,title:docForm.title.trim(),document_type:docForm.document_type,file_name:file.name,mime_type:file.type,file_size_bytes:file.size,storage_path:path,confidentiality:docForm.confidentiality,upload_status:'pending_upload',uploaded_by:userData.user?.id})
  if(metaError){setBusy(false);setError(metaError.message);return}
  const {error:uploadError}=await supabase.storage.from('hospital-medical-records').upload(path,file,{contentType:file.type,upsert:false})
  if(uploadError){await supabase.from('hospital_medical_documents').update({upload_status:'failed'}).eq('hospital_id',hospital.id).eq('id',id);setBusy(false);setError(uploadError.message);return}
  const {error:readyError}=await supabase.from('hospital_medical_documents').update({upload_status:'available'}).eq('hospital_id',hospital.id).eq('id',id)
  if(readyError){setBusy(false);setError('File uploaded but document activation failed. Ask a records officer to review this pending upload.');return}
  try{await logAccess(patientId,null,id,'upload_document')}catch(err){setError(err instanceof Error?err.message:'Access log failed')}
  setBusy(false);setNotice('Document securely uploaded to the private hospital records vault.');setDocForm({title:'',document_type:'other',confidentiality:'standard',medical_record_id:''});setFile(null);await load()
 }
 const downloadDocument=async(doc:DocumentRow)=>{
  if(!hospital)return
  setBusy(true);setError('')
  const {data,error:e}=await supabase.storage.from('hospital-medical-records').download(doc.storage_path)
  if(e||!data){setBusy(false);setError(e?.message||'Unable to retrieve this document.');return}
  try{await logAccess(doc.patient_id,null,doc.id,'download_document')}catch(err){setBusy(false);setError(err instanceof Error?err.message:'Access log failed');return}
  const url=URL.createObjectURL(data),a=document.createElement('a');a.href=url;a.download=doc.file_name;a.click();URL.revokeObjectURL(url)
  setBusy(false)
 }
 const openRecord=(record:RecordRow)=>{setSelectedRecord(record);void logAccess(record.patient_id,record.id,null,'view_record').catch(e=>setError(e.message))}
 if(loading&&!hospital)return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] text-sm font-semibold text-stone-500">Opening secure medical records…</main>
 if(!canRead&&!loading)return <main className="grid min-h-screen place-items-center bg-[#f8f6f2] px-4"><section className="max-w-lg rounded-3xl border bg-white p-8 text-center"><Lock className="mx-auto h-9 w-9 text-[#79583e]"/><h1 className="mt-4 text-xl font-extrabold">Medical records access restricted</h1><p className="mt-2 text-sm text-stone-500">{error||'Your hospital role does not have access to this module.'}</p><Link className="mt-5 inline-flex text-sm font-bold text-[#79583e]" to={`/hospital/${slug}`}>Return to workspace</Link></section></main>
 return <main className="min-h-screen bg-[#f8f6f2] text-stone-800"><header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 px-4 py-4 backdrop-blur sm:px-7"><div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3"><div className="flex items-center gap-3"><Link to={`/hospital/${slug}`} className="rounded-xl border border-stone-200 p-2"><ArrowLeft size={17}/></Link><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9b7654]">Grobaltech healthcare · {hospital?.name}</p><h1 className="text-lg font-extrabold">Medical records & document vault</h1></div></div><button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold"><RefreshCw size={14}/>Refresh</button></div></header>
 <div className="mx-auto max-w-[1500px] space-y-5 p-4 sm:p-7">{error&&<div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}{notice&&<div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{label:'Patients',value:patients.length},{label:'Medical records',value:records.length},{label:'Stored documents',value:documents.filter(d=>d.upload_status==='available').length},{label:'Recent access events',value:access.length}].map(x=><article key={x.label} className="rounded-2xl border border-stone-200 bg-white p-4"><p className="text-xs font-semibold text-stone-500">{x.label}</p><p className="mt-2 text-2xl font-extrabold tabular-nums">{x.value}</p></article>)}</div>
 <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]"><aside className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4"><h2 className="font-extrabold">Patient record index</h2><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"/><input className={field+' pl-9'} placeholder="Search patient or number" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="max-h-[65vh] space-y-1 overflow-y-auto">{visiblePatients.map(p=><button key={p.id} onClick={()=>{setPatientId(p.id);setSelectedRecord(null)}} className={`w-full rounded-xl p-3 text-left ${patientId===p.id?'bg-[#f4eee7] ring-1 ring-[#d8c6b4]':'hover:bg-stone-50'}`}><b className="block text-xs">{patientName(p)}</b><span className="mt-1 block text-[10px] text-stone-500">{p.patient_number} · {p.sex||'—'} · {p.date_of_birth||'DOB unknown'}</span></button>)}</div></aside>
 <section className="min-w-0 space-y-5">{selectedPatient?<><div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4"><div><p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Longitudinal patient file</p><h2 className="mt-1 text-xl font-extrabold">{patientName(selectedPatient)}</h2><p className="mt-1 text-xs text-stone-500">{selectedPatient.patient_number} · {selectedPatient.sex||'—'} · DOB {selectedPatient.date_of_birth||'not recorded'}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-800"><ShieldCheck size={14}/>Tenant-protected record</span></div>
 {canWrite&&<div className="grid gap-4 xl:grid-cols-2"><form onSubmit={createRecord} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4"><div className="flex items-center gap-2"><FileText size={17}/><h3 className="font-extrabold">Create medical record</h3></div><label className={label}>Record type<select className={field} value={recordForm.record_type} onChange={e=>setRecordForm({...recordForm,record_type:e.target.value})}>{['clinical_note','discharge_summary','referral','consent','procedure_note','external_record','correspondence','other'].map(v=><option key={v} value={v}>{pretty(v)}</option>)}</select></label><label className={label}>Title<input required minLength={2} maxLength={180} className={field} value={recordForm.title} onChange={e=>setRecordForm({...recordForm,title:e.target.value})}/></label><label className={label}>Summary<input className={field} value={recordForm.summary} onChange={e=>setRecordForm({...recordForm,summary:e.target.value})}/></label><label className={label}>Clinical content / document text<textarea required rows={5} maxLength={50000} className={field} value={recordForm.body} onChange={e=>setRecordForm({...recordForm,body:e.target.value})}/></label><label className={label}>Confidentiality<select className={field} value={recordForm.confidentiality} onChange={e=>setRecordForm({...recordForm,confidentiality:e.target.value})}><option value="standard">Standard</option><option value="restricted">Restricted clinical</option></select></label><button disabled={busy||!patientId} className={button}><Plus size={14}/>Save draft</button></form>
 <form onSubmit={uploadDocument} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4"><div className="flex items-center gap-2"><Upload size={17}/><h3 className="font-extrabold">Upload patient document</h3></div><label className={label}>Document title<input required minLength={2} className={field} value={docForm.title} onChange={e=>setDocForm({...docForm,title:e.target.value})}/></label><label className={label}>Category<select className={field} value={docForm.document_type} onChange={e=>setDocForm({...docForm,document_type:e.target.value})}>{['identification','consent','referral','discharge','laboratory','imaging','prescription','external_history','insurance','other'].map(v=><option key={v} value={v}>{pretty(v)}</option>)}</select></label><label className={label}>Link to medical record (optional)<select className={field} value={docForm.medical_record_id} onChange={e=>setDocForm({...docForm,medical_record_id:e.target.value})}><option value="">No linked record</option>{patientRecords.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label><label className={label}>Confidentiality<select className={field} value={docForm.confidentiality} onChange={e=>setDocForm({...docForm,confidentiality:e.target.value})}><option value="standard">Standard</option><option value="restricted">Restricted clinical</option></select></label><label className={label}>File (PDF, JPEG, PNG, WebP, TXT · max 15 MB)<input required type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.txt" className={field} onChange={e=>setFile(e.target.files?.[0]||null)}/></label><button disabled={busy||!file} className={button}><Upload size={14}/>Upload securely</button></form></div>}
 <div className="grid gap-4 xl:grid-cols-2"><article className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-4"><h3 className="font-extrabold">Medical record timeline</h3><p className="mt-1 text-[10px] text-stone-500">Signed records are locked. Corrections are linked amendments.</p></div><div className="max-h-[650px] divide-y divide-stone-100 overflow-y-auto">{patientRecords.map(r=><button key={r.id} onClick={()=>openRecord(r)} className={`block w-full p-4 text-left hover:bg-stone-50 ${selectedRecord?.id===r.id?'bg-[#f7f1eb]':''}`}><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">{r.title}</b><span className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase ${r.status==='signed'?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-800'}`}>{pretty(r.status)}</span></div><p className="mt-1 text-[10px] text-stone-500">{pretty(r.record_type)} · {new Date(r.recorded_at).toLocaleString()} · {pretty(r.confidentiality)}</p>{r.summary&&<p className="mt-2 text-xs text-stone-600">{r.summary}</p>}{r.amended_from_id&&<p className="mt-1 text-[10px] text-[#79583e]">Amends previous record · {r.amendment_reason}</p>}</button>)}{!patientRecords.length&&<p className="p-7 text-center text-xs text-stone-400">No medical records have been added for this patient.</p>}</div></article>
 <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 p-4"><h3 className="font-extrabold">Patient document vault</h3><p className="mt-1 text-[10px] text-stone-500">Private storage · access is permission checked and logged</p></div><div className="divide-y divide-stone-100">{patientDocuments.map(d=><div key={d.id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><b className="block truncate text-xs">{d.title}</b><p className="mt-1 truncate text-[10px] text-stone-500">{d.file_name} · {(d.file_size_bytes/1024).toFixed(0)} KB · {pretty(d.document_type)}</p><p className="mt-1 text-[9px] uppercase text-stone-400">{pretty(d.upload_status)} · {pretty(d.confidentiality)}</p></div>{d.upload_status==='available'&&<button disabled={busy} onClick={()=>void downloadDocument(d)} className="rounded-lg border border-stone-200 p-2 text-stone-600"><Download size={15}/></button>}</div>)}{!patientDocuments.length&&<p className="p-7 text-center text-xs text-stone-400">No documents uploaded.</p>}</div></article></div>
 {selectedRecord&&<article className="rounded-2xl border border-stone-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Record detail</p><h3 className="mt-1 text-lg font-extrabold">{selectedRecord.title}</h3><p className="mt-1 text-xs text-stone-500">{pretty(selectedRecord.record_type)} · {pretty(selectedRecord.status)} · {new Date(selectedRecord.recorded_at).toLocaleString()}</p></div><div className="flex flex-wrap gap-2">{selectedRecord.status==='draft'&&canSign&&<button disabled={busy} onClick={()=>void signRecord(selectedRecord)} className={button}><ShieldCheck size={14}/>Sign & lock</button>}{['signed','amended'].includes(selectedRecord.status)&&canWrite&&<button onClick={()=>setShowAmend(v=>!v)} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold"><PenLine size={14}/>Create amendment</button>}</div></div><div className="mt-4 whitespace-pre-wrap rounded-xl bg-stone-50 p-4 text-sm leading-6">{selectedRecord.body}</div>{selectedRecord.signed_at&&<p className="mt-3 text-[10px] text-emerald-700">Signed {new Date(selectedRecord.signed_at).toLocaleString()} · immutable final record</p>}{showAmend&&<form onSubmit={createAmendment} className="mt-4 grid gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4"><h4 className="font-bold">Create linked amendment draft</h4><label className={label}>Reason for correction<textarea required minLength={5} className={field} value={amendForm.reason} onChange={e=>setAmendForm({...amendForm,reason:e.target.value})}/></label><label className={label}>Corrected record content<textarea required rows={5} className={field} value={amendForm.body} onChange={e=>setAmendForm({...amendForm,body:e.target.value})}/></label><button disabled={busy} className={button}>Create amendment draft</button></form>}</article>}</>:<div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">Select a patient to open their longitudinal record.</div>}</section></div>
 <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="flex items-center gap-2 border-b border-stone-100 p-4"><History size={16}/><h3 className="font-extrabold">Recent medical-record access history</h3></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead className="bg-stone-50 text-[10px] uppercase text-stone-500"><tr><th className="p-3">Patient</th><th className="p-3">Action</th><th className="p-3">Actor ID</th><th className="p-3">Time</th></tr></thead><tbody className="divide-y divide-stone-100">{access.map(a=><tr key={a.id}><td className="p-3">{patientMap.get(a.patient_id)||a.patient_id}</td><td className="p-3">{pretty(a.access_action)}</td><td className="p-3">{a.actor_user_id.slice(0,8)}…</td><td className="p-3">{new Date(a.accessed_at).toLocaleString()}</td></tr>)}</tbody></table>{!access.length&&<p className="p-5 text-center text-xs text-stone-400">No recent access events.</p>}</div></article>
 <footer className="border-t border-stone-200 pt-4 text-[10px] text-stone-400">Grobaltech Technologies · Medical record changes are audited · Files are held in a private Supabase Storage bucket.</footer></div></main>
}
