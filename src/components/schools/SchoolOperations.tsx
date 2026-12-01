import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { BookOpen, CalendarDays, CheckCircle2, CircleDollarSign, GraduationCap, Loader2, Plus, RefreshCw, Search, UserPlus, Users, Wallet } from 'lucide-react'
import { supabase } from '../../lib/supabase'

type Section = 'students'|'staff'|'academics'|'finance'
type Person = { id:string; first_name:string; last_name:string; other_names:string|null; phone:string|null; email:string|null; date_of_birth:string|null; sex:string|null }
type Student = { id:string; person_id:string; admission_no:string|null; learner_id:string|null; status:string; boarding:boolean; person?:Person }
type Staff = { user_id:string; email:string; full_name:string; role:string; active:boolean; created_at:string }
type SchoolClass = { id:string; name:string; level_code:string }
type CatalogueSubject = { id:string; code:string; name:string; category:string }
type LearningArea = { id:string; code:string; name:string }
type NurseryObservation = { id:string; student_id:string; learning_area_id:string; competency:string; observation:string|null; progress_level:string; observed_on:string }
type SchoolCombination = { id:string; code:string; name:string }
type AcademicYear = { id:string; name:string; starts_on:string; ends_on:string }
type Term = { id:string; academic_year_id:string; number:number; starts_on:string; ends_on:string; status:string }
type FeeItem = { id:string; name:string; amount:number; currency_code:string; due_date:string|null; active:boolean; academic_year_id:string|null; class_id:string|null }
type FeePayment = { id:string; student_id:string; fee_item_id:string|null; amount:number; currency_code:string; paid_on:string; payment_method:string; reference:string|null }
type Props = { section:Section; schoolId:string; primaryColor:string }

const roleOptions = [
 ['school_director','School Director'],['headteacher','Headteacher'],['deputy_headteacher','Deputy Headteacher'],
 ['director_of_studies','Director of Studies'],['assistant_director_of_studies','Assistant Director of Studies'],
 ['bursar','Bursar'],['assistant_bursar','Assistant Bursar'],['secretary','Secretary'],['assistant_secretary','Assistant Secretary'],
 ['registrar','Registrar'],['class_teacher','Class Teacher'],['subject_teacher','Subject Teacher'],
 ['general_teacher','General Teacher'],['teacher','Teacher'],['catering','Catering'],['sports','Sports'],['staff','General Staff']
]
const localLanguageCodes=['LUG','ATESO','DHOP','LEB_ACOLI','LEBLANGO','LUGBARATI','LUMASAABA','LUSOGA','RUNYORO','RUNYANKORE']
const inputClass='w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50'
const labelClass='mb-1.5 block text-xs font-bold text-slate-500'
const buttonClass='inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50'

function Field({label,children}:{label:string;children:ReactNode}) {
 return <label className="block min-w-0"><span className={labelClass}>{label}</span>{children}</label>
}
function Empty({title,detail}:{title:string;detail:string}) {
 return <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center"><p className="font-bold text-slate-700">{title}</p><p className="mt-1 text-sm text-slate-500">{detail}</p></div>
}
function Panel({title,detail,children}:{title:string;detail?:string;children:ReactNode}) {
 return <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5"><h2 className="text-lg font-extrabold text-slate-900">{title}</h2>{detail&&<p className="mt-1 text-sm text-slate-500">{detail}</p>}</div>{children}</section>
}

export default function SchoolOperations({section,schoolId,primaryColor}:Props) {
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [search,setSearch]=useState('')
 const [students,setStudents]=useState<Student[]>([])
 const [staff,setStaff]=useState<Staff[]>([])
 const [classes,setClasses]=useState<SchoolClass[]>([])
 const [selectedCycles,setSelectedCycles]=useState<string[]>([])
 const [schoolCategory,setSchoolCategory]=useState<'nursery_primary'|'secondary'|null>(null)
 const [configuredCycles,setConfiguredCycles]=useState<string[]>([])
 const [catalogueSubjects,setCatalogueSubjects]=useState<CatalogueSubject[]>([])
 const [selectedSubjects,setSelectedSubjects]=useState<string[]>([])
 const [instructionMedium,setInstructionMedium]=useState('local_language')
 const [localLanguageCode,setLocalLanguageCode]=useState('')
 const [combinations,setCombinations]=useState<SchoolCombination[]>([])
 const [combinationForm,setCombinationForm]=useState({code:'',name:'',principal1:'',principal2:'',principal3:'',subsidiary:''})
 const [nurseryAreas,setNurseryAreas]=useState<LearningArea[]>([])
 const [nurseryObservations,setNurseryObservations]=useState<NurseryObservation[]>([])
 const [observationForm,setObservationForm]=useState({student_id:'',learning_area_id:'',competency:'',observation:'',progress_level:'emerging'})
 const [years,setYears]=useState<AcademicYear[]>([])
 const [terms,setTerms]=useState<Term[]>([])
 const [feeItems,setFeeItems]=useState<FeeItem[]>([])
 const [payments,setPayments]=useState<FeePayment[]>([])
 const [studentForm,setStudentForm]=useState({first_name:'',last_name:'',other_names:'',admission_no:'',phone:'',email:'',date_of_birth:'',sex:'',boarding:false})
 const [staffForm,setStaffForm]=useState({email:'',role:'teacher'})
 const [yearForm,setYearForm]=useState({name:'',starts_on:'',ends_on:''})
 const [termForm,setTermForm]=useState({academic_year_id:'',number:'1',starts_on:'',ends_on:''})
 const [feeForm,setFeeForm]=useState({name:'',amount:'',currency_code:'UGX',academic_year_id:'',class_id:'',due_date:''})
 const [paymentForm,setPaymentForm]=useState({student_id:'',fee_item_id:'',amount:'',currency_code:'UGX',paid_on:new Date().toISOString().slice(0,10),payment_method:'cash',reference:''})

 const loadStudents=useCallback(async()=>{
  const {data,error:loadError}=await supabase.from('students').select('id,person_id,admission_no,learner_id,status,boarding').eq('school_id',schoolId).order('admission_no',{ascending:true})
  if(loadError)throw loadError
  const rows=(data||[]) as Student[]
  const ids=rows.map(row=>row.person_id)
  let people:Person[]=[]
  if(ids.length){const result=await supabase.from('persons').select('id,first_name,last_name,other_names,phone,email,date_of_birth,sex').eq('school_id',schoolId).in('id',ids);if(result.error)throw result.error;people=(result.data||[]) as Person[]}
  const byId=new Map(people.map(person=>[person.id,person]))
  const merged=rows.map(row=>({...row,person:byId.get(row.person_id)}))
  setStudents(merged)
  return merged
 },[schoolId])

 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   if(section==='students'){
    const [,frameworkResult,nurseryLevelResult]=await Promise.all([loadStudents(),supabase.from('curriculum_frameworks').select('id').eq('code','ug-ecce').maybeSingle(),supabase.from('school_levels').select('level_code').eq('school_id',schoolId).in('level_code',['BABY','MIDDLE','TOP'])])
    if(frameworkResult.data&&nurseryLevelResult.data?.length){
     const areas=await supabase.from('curriculum_learning_areas').select('id,code,name').eq('framework_id',frameworkResult.data.id).order('ordinal')
     if(!areas.error)setNurseryAreas((areas.data||[]) as LearningArea[]);else setNurseryAreas([])
     const observations=await supabase.from('student_competency_observations').select('id,student_id,learning_area_id,competency,observation,progress_level,observed_on').eq('school_id',schoolId).order('observed_on',{ascending:false}).limit(30)
     if(!observations.error)setNurseryObservations((observations.data||[]) as NurseryObservation[]);else setNurseryObservations([])
    }else{setNurseryAreas([]);setNurseryObservations([])}
   }
   if(section==='staff'){
    const {data,error:loadError}=await supabase.rpc('platform_list_school_members',{p_school_id:schoolId})
    if(loadError)throw loadError
    setStaff((data||[]) as Staff[])
   }
   if(section==='academics'){
    const [classResult,yearResult,termResult,schoolLevelResult,levelResult,subjectResult,offeringResult,settingsResult,combinationResult,schoolCategoryResult]=await Promise.all([
     supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('level_code'),
     supabase.from('academic_years').select('id,name,starts_on,ends_on').eq('school_id',schoolId).order('starts_on',{ascending:false}),
     supabase.from('terms').select('id,academic_year_id,number,starts_on,ends_on,status').eq('school_id',schoolId).order('number'),
     supabase.from('school_levels').select('level_code').eq('school_id',schoolId),
     supabase.from('levels').select('code,cycle_code'),
     supabase.from('curriculum_subjects').select('id,code,name,category').eq('is_active',true).order('name'),
     supabase.from('school_subject_offerings').select('subject_id,cycle_code,enabled').eq('school_id',schoolId).eq('enabled',true),
     supabase.from('school_academic_settings').select('primary_medium_of_instruction,local_language_code').eq('school_id',schoolId).maybeSingle(),
     supabase.from('school_subject_combinations').select('id,code,name').eq('school_id',schoolId).eq('active',true).order('code'),
     supabase.from('schools').select('school_category').eq('id',schoolId).maybeSingle()
    ])
    for(const result of [classResult,yearResult,termResult,schoolLevelResult,levelResult,schoolCategoryResult])if(result.error)throw result.error
    const curriculumReady=[subjectResult,offeringResult,settingsResult,combinationResult].every(result=>!result.error)
    if(!curriculumReady)setError('The curriculum database migration is still pending. Existing academic records remain available; curriculum setup will appear after the migration is applied.')
    setClasses((classResult.data||[]) as SchoolClass[]);setYears((yearResult.data||[]) as AcademicYear[]);setTerms((termResult.data||[]) as Term[])
    const cycleByLevel=new Map((levelResult.data||[]).map((level:any)=>[level.code,level.cycle_code]))
    const enabledCycles=[...new Set((schoolLevelResult.data||[]).map((item:any)=>cycleByLevel.get(item.level_code)).filter(Boolean))] as string[]
    const category=schoolCategoryResult.data?.school_category
    const fixedCategoryCycles=category==='secondary'?['o_level','a_level']:category==='nursery_primary'?['nursery','primary']:enabledCycles
    setSchoolCategory(category==='secondary'||category==='nursery_primary'?category:null)
    setSelectedCycles(fixedCategoryCycles)
    setConfiguredCycles(enabledCycles)
    const subjectRows=(subjectResult.data||[]) as CatalogueSubject[]
    setCatalogueSubjects(subjectRows)
    const selectedIds=new Set((offeringResult.data||[]).map((item:any)=>item.subject_id))
    setSelectedSubjects(subjectRows.filter(subject=>selectedIds.has(subject.id)).map(subject=>subject.code))
    setInstructionMedium(settingsResult.data?.primary_medium_of_instruction||'local_language')
    setLocalLanguageCode(settingsResult.data?.local_language_code||'')
    setCombinations((combinationResult.data||[]) as SchoolCombination[])
   }
   if(section==='finance'){
    const [itemsResult,paymentsResult,yearResult,classResult]=await Promise.all([
     supabase.from('school_fee_items').select('id,name,amount,currency_code,due_date,active,academic_year_id,class_id').eq('school_id',schoolId).order('created_at',{ascending:false}),
     supabase.from('school_fee_payments').select('id,student_id,fee_item_id,amount,currency_code,paid_on,payment_method,reference').eq('school_id',schoolId).order('paid_on',{ascending:false}).limit(100),
     supabase.from('academic_years').select('id,name,starts_on,ends_on').eq('school_id',schoolId).order('starts_on',{ascending:false}),
     supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('level_code')
    ])
    if(itemsResult.error)throw itemsResult.error;if(paymentsResult.error)throw paymentsResult.error;if(yearResult.error)throw yearResult.error;if(classResult.error)throw classResult.error
    setFeeItems((itemsResult.data||[]) as FeeItem[]);setPayments((paymentsResult.data||[]) as FeePayment[]);setYears((yearResult.data||[]) as AcademicYear[]);setClasses((classResult.data||[]) as SchoolClass[])
    const rows=await loadStudents()
    if(rows.length)setPaymentForm(current=>({...current,student_id:rows.some(row=>row.id===current.student_id)?current.student_id:rows[0].id}))
   }
  }catch(err){setError(err instanceof Error?err.message:'Unable to load this school module.')}
  finally{setLoading(false)}
 },[section,schoolId,loadStudents])

 useEffect(()=>{void load()},[load])
 const filteredStudents=useMemo(()=>students.filter(student=>[student.admission_no,student.learner_id,student.person?.first_name,student.person?.last_name,student.person?.other_names].join(' ').toLowerCase().includes(search.toLowerCase())),[students,search])
 const filteredStaff=useMemo(()=>staff.filter(member=>[member.full_name,member.email,member.role].join(' ').toLowerCase().includes(search.toLowerCase())),[staff,search])
 const totalByCurrency=useMemo(()=>payments.reduce<Record<string,number>>((totals,payment)=>{totals[payment.currency_code]=(totals[payment.currency_code]||0)+Number(payment.amount);return totals},{}),[payments])
 const title=section==='students'?'Students & guardians':section==='staff'?'Staff management':section==='academics'?'Academics & school calendar':'Fees & finance'
 const subtitle=section==='students'?'Maintain learner records and admission details for this school.':section==='staff'?'Assign school roles to existing user accounts and control their access.':section==='academics'?'Manage classes, academic years and terms.':'Set school fees, record receipts and review collections.'
 const icon=section==='students'?GraduationCap:section==='staff'?Users:section==='academics'?BookOpen:Wallet
 const Icon=icon

 async function submitStudent(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const personResult=await supabase.from('persons').insert({school_id:schoolId,first_name:studentForm.first_name.trim(),last_name:studentForm.last_name.trim(),other_names:studentForm.other_names.trim()||null,phone:studentForm.phone.trim()||null,email:studentForm.email.trim()||null,date_of_birth:studentForm.date_of_birth||null,sex:studentForm.sex||null}).select('id').single()
  if(personResult.error){setError(personResult.error.message);setSaving(false);return}
  const studentResult=await supabase.from('students').insert({school_id:schoolId,person_id:personResult.data.id,admission_no:studentForm.admission_no.trim()||null,status:'applicant',boarding:studentForm.boarding}).select('id').single()
  if(studentResult.error){await supabase.from('persons').delete().eq('id',personResult.data.id).eq('school_id',schoolId);setError(studentResult.error.message);setSaving(false);return}
  setStudentForm({first_name:'',last_name:'',other_names:'',admission_no:'',phone:'',email:'',date_of_birth:'',sex:'',boarding:false})
  setNotice('Student record created. The learner is saved as an applicant until admission is confirmed.')
  await loadStudents();setSaving(false)
 }

 async function recordNurseryObservation(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const {data:auth}=await supabase.auth.getUser()
  const {error:actionError}=await supabase.from('student_competency_observations').insert({
   school_id:schoolId,student_id:observationForm.student_id,learning_area_id:observationForm.learning_area_id,
   competency:observationForm.competency.trim(),observation:observationForm.observation.trim()||null,
   progress_level:observationForm.progress_level,observed_by:auth.user?.id||null
  })
  if(actionError)setError(actionError.message)
  else{setObservationForm({student_id:'',learning_area_id:'',competency:'',observation:'',progress_level:'emerging'});setNotice('Developmental observation saved to the learner portfolio.');const latest=await supabase.from('student_competency_observations').select('id,student_id,learning_area_id,competency,observation,progress_level,observed_on').eq('school_id',schoolId).order('observed_on',{ascending:false}).limit(30);if(!latest.error)setNurseryObservations((latest.data||[]) as NurseryObservation[])}
  setSaving(false)
 }

 async function updateStudentStatus(student:Student,status:string){
  setSaving(true);setError('');setNotice('')
  const {error:actionError}=await supabase.from('students').update({status}).eq('id',student.id).eq('school_id',schoolId)
  if(actionError)setError(actionError.message)
  else{setStudents(current=>current.map(item=>item.id===student.id?{...item,status}:item));setNotice('Learner status updated.')}
  setSaving(false)
 }

 async function assignStaff(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const {error:actionError}=await supabase.rpc('platform_assign_school_role',{p_school_id:schoolId,p_email:staffForm.email.trim(),p_role:staffForm.role})
  if(actionError)setError(actionError.message)
  else{setNotice('School role assigned successfully.');setStaffForm({email:'',role:'teacher'});const {data}=await supabase.rpc('platform_list_school_members',{p_school_id:schoolId});setStaff((data||[]) as Staff[])}
  setSaving(false)
 }

 async function setMemberActive(member:Staff,active:boolean){
  setSaving(true);setError('');setNotice('')
  const {error:actionError}=await supabase.rpc('platform_set_school_member_active',{p_school_id:schoolId,p_user_id:member.user_id,p_active:active})
  if(actionError)setError(actionError.message)
  else{setStaff(current=>current.map(item=>item.user_id===member.user_id?{...item,active}:item));setNotice(active?'Staff access restored.':'Staff access suspended.')}
  setSaving(false)
 }

 async function configureAcademics(){
  setSaving(true);setError('');setNotice('')
  const {data,error:actionError}=await supabase.rpc('configure_school_academics',{
   p_school_id:schoolId,p_cycles:selectedCycles,p_subject_codes:selectedSubjects
  })
  if(actionError)setError(actionError.message)
  else{
   const settings=await supabase.from('school_academic_settings').upsert({
    school_id:schoolId,primary_medium_of_instruction:instructionMedium,
    local_language_code:localLanguageCode||null,updated_at:new Date().toISOString()
   },{onConflict:'school_id'})
   if(settings.error)setError(settings.error.message)
   else{setNotice(`Academic structure saved. ${Number(data?.classes_created||0)} new classes were generated automatically.`);await load()}
  }
  setSaving(false)
 }
 async function saveCombination(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const principals=[combinationForm.principal1,combinationForm.principal2,combinationForm.principal3]
  if(principals.some(code=>!code)||new Set(principals).size!==3){setError('Choose three different principal subjects.');setSaving(false);return}
  const {error:actionError}=await supabase.rpc('save_school_subject_combination',{
   p_school_id:schoolId,p_code:combinationForm.code.trim(),p_name:combinationForm.name.trim(),
   p_principal_codes:principals,p_subsidiary_codes:combinationForm.subsidiary?[combinationForm.subsidiary]:[]
  })
  if(actionError)setError(actionError.message)
  else{setNotice('A-Level combination saved.');setCombinationForm({code:'',name:'',principal1:'',principal2:'',principal3:'',subsidiary:''});await load()}
  setSaving(false)
 }

 async function addYear(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const {error:actionError}=await supabase.from('academic_years').insert({school_id:schoolId,name:yearForm.name.trim(),starts_on:yearForm.starts_on,ends_on:yearForm.ends_on})
  if(actionError)setError(actionError.message);else{setYearForm({name:'',starts_on:'',ends_on:''});setNotice('Academic year created.');}
  await load();setSaving(false)
 }
 async function addTerm(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const {error:actionError}=await supabase.from('terms').insert({school_id:schoolId,academic_year_id:termForm.academic_year_id,number:Number(termForm.number),starts_on:termForm.starts_on,ends_on:termForm.ends_on})
  if(actionError)setError(actionError.message);else{setTermForm({academic_year_id:'',number:'1',starts_on:'',ends_on:''});setNotice('Academic term created.');}
  await load();setSaving(false)
 }

 async function addFeeItem(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const {error:actionError}=await supabase.from('school_fee_items').insert({school_id:schoolId,name:feeForm.name.trim(),amount:Number(feeForm.amount),currency_code:feeForm.currency_code.toUpperCase(),academic_year_id:feeForm.academic_year_id||null,class_id:feeForm.class_id||null,due_date:feeForm.due_date||null})
  if(actionError)setError(actionError.message);else{setFeeForm({name:'',amount:'',currency_code:'UGX',academic_year_id:'',class_id:'',due_date:''});setNotice('School fee item created.');}
  await load();setSaving(false)
 }
 async function recordPayment(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const selectedFee=feeItems.find(item=>item.id===paymentForm.fee_item_id)
  const {data:auth}=await supabase.auth.getUser()
  const {error:actionError}=await supabase.from('school_fee_payments').insert({school_id:schoolId,student_id:paymentForm.student_id,fee_item_id:paymentForm.fee_item_id||null,amount:Number(paymentForm.amount),currency_code:(selectedFee?.currency_code||paymentForm.currency_code).toUpperCase(),paid_on:paymentForm.paid_on,payment_method:paymentForm.payment_method,reference:paymentForm.reference.trim()||null,received_by:auth.user?.id||null})
  if(actionError)setError(actionError.message);else{setPaymentForm(current=>({...current,amount:'',reference:''}));setNotice('Payment receipt recorded successfully.');}
  await load();setSaving(false)
 }

 const studentName=(id:string)=>{const student=students.find(item=>item.id===id);return student?.person?[student.person.first_name,student.person.other_names,student.person.last_name].filter(Boolean).join(' '):'Student'}
 const date=(value:string|null)=>value?new Date(value+'T00:00:00').toLocaleDateString():'—'
 const money=(value:number,currency:string)=>new Intl.NumberFormat(undefined,{style:'currency',currency,maximumFractionDigits:0}).format(value)

 return <div className="space-y-5">
  <div className="flex flex-wrap items-end justify-between gap-3"><div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl text-white" style={{background:primaryColor}}><Icon size={22}/></div><div><h2 className="text-xl font-extrabold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{subtitle}</p></div></div><button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"><RefreshCw size={15}/> Refresh data</button></div>
  {error&&<div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
  {notice&&<div role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800"><CheckCircle2 size={17}/>{notice}</div>}
  {loading?<div className="grid min-h-48 place-items-center rounded-3xl border border-slate-200 bg-white text-sm text-slate-500"><Loader2 className="animate-spin" size={24}/></div>:null}

  {section==='students'&&!loading&&<>
   <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Total learners</p><p className="mt-2 text-2xl font-black">{students.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Enrolled</p><p className="mt-2 text-2xl font-black">{students.filter(item=>item.status==='enrolled').length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Applicants</p><p className="mt-2 text-2xl font-black">{students.filter(item=>item.status==='applicant').length}</p></div></div>
   <Panel title="Register a learner" detail="Create the learner's identity record and admission profile.">
    <form onSubmit={submitStudent} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
     <Field label="First name"><input required value={studentForm.first_name} onChange={e=>setStudentForm(v=>({...v,first_name:e.target.value}))} className={inputClass}/></Field>
     <Field label="Last name"><input required value={studentForm.last_name} onChange={e=>setStudentForm(v=>({...v,last_name:e.target.value}))} className={inputClass}/></Field>
     <Field label="Other names"><input value={studentForm.other_names} onChange={e=>setStudentForm(v=>({...v,other_names:e.target.value}))} className={inputClass}/></Field>
     <Field label="Admission number"><input value={studentForm.admission_no} onChange={e=>setStudentForm(v=>({...v,admission_no:e.target.value}))} placeholder="Optional" className={inputClass}/></Field>
     <Field label="Phone"><input value={studentForm.phone} onChange={e=>setStudentForm(v=>({...v,phone:e.target.value}))} className={inputClass}/></Field>
     <Field label="Email"><input type="email" value={studentForm.email} onChange={e=>setStudentForm(v=>({...v,email:e.target.value}))} className={inputClass}/></Field>
     <Field label="Date of birth"><input type="date" value={studentForm.date_of_birth} onChange={e=>setStudentForm(v=>({...v,date_of_birth:e.target.value}))} className={inputClass}/></Field>
     <Field label="Sex"><select value={studentForm.sex} onChange={e=>setStudentForm(v=>({...v,sex:e.target.value}))} className={inputClass}><option value="">Not specified</option><option>Female</option><option>Male</option></select></Field>
     <Field label="Boarding status"><select value={studentForm.boarding?'boarding':'day'} onChange={e=>setStudentForm(v=>({...v,boarding:e.target.value==='boarding'}))} className={inputClass}><option value="day">Day scholar</option><option value="boarding">Boarding</option></select></Field>
     <div className="flex items-end"><button className={buttonClass} disabled={saving}><UserPlus size={16}/>{saving?'Saving…':'Register learner'}</button></div>
    </form>
   </Panel>
   {nurseryAreas.length>0&&<Panel title="Nursery developmental observations" detail="Record play-based competencies and continuous observations. No formal examination marks are used for ECCE.">
    <form onSubmit={recordNurseryObservation} className="grid gap-3 sm:grid-cols-2">
     <Field label="Child"><select required value={observationForm.student_id} onChange={e=>setObservationForm(v=>({...v,student_id:e.target.value}))} className={inputClass}><option value="">Select learner</option>{students.map(student=><option key={student.id} value={student.id}>{studentName(student.id)}</option>)}</select></Field>
     <Field label="Learning area"><select required value={observationForm.learning_area_id} onChange={e=>setObservationForm(v=>({...v,learning_area_id:e.target.value}))} className={inputClass}><option value="">Select learning area</option>{nurseryAreas.map(area=><option key={area.id} value={area.id}>{area.name}</option>)}</select></Field>
     <Field label="Competency observed"><input required value={observationForm.competency} onChange={e=>setObservationForm(v=>({...v,competency:e.target.value}))} placeholder="e.g. Shares learning materials with peers" className={inputClass}/></Field>
     <Field label="Progress"><select value={observationForm.progress_level} onChange={e=>setObservationForm(v=>({...v,progress_level:e.target.value}))} className={inputClass}><option value="emerging">Emerging</option><option value="developing">Developing</option><option value="achieved">Achieved</option><option value="needs_support">Needs support</option></select></Field>
     <div className="sm:col-span-2"><Field label="Teacher observation / evidence"><textarea value={observationForm.observation} onChange={e=>setObservationForm(v=>({...v,observation:e.target.value}))} rows={3} className={inputClass} placeholder="Describe what the child did during play or daily activity…"/></Field></div>
     <button disabled={saving||!students.length} className={buttonClass}><CheckCircle2 size={16}/> Save observation</button>
    </form>
    <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="mb-3 text-sm font-bold text-slate-800">Recent developmental records</h3>{nurseryObservations.length?<div className="space-y-2">{nurseryObservations.map(item=><div key={item.id} className="rounded-xl bg-slate-50 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{studentName(item.student_id)}</strong><span className="text-xs capitalize text-slate-500">{item.progress_level.replaceAll('_',' ')} · {date(item.observed_on)}</span></div><p className="mt-1 text-sm text-slate-700">{nurseryAreas.find(area=>area.id===item.learning_area_id)?.name||'Learning area'} — {item.competency}</p>{item.observation&&<p className="mt-1 text-xs text-slate-500">{item.observation}</p>}</div>)}</div>:<Empty title="No observations recorded" detail="Teacher observations will appear here as children progress through play-based activities."/>}</div>
   </Panel>}
   <Panel title="Learner directory" detail="Search by learner name or admission number.">
    <div className="mb-4 max-w-md"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search learners…" className={inputClass+' pl-10'}/></div></div>
    {filteredStudents.length===0?<Empty title="No learners found" detail="Register the first learner above or change your search."/>:<div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs text-slate-400"><th className="px-3 py-3">Learner</th><th className="px-3 py-3">Admission no.</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Type</th></tr></thead><tbody>{filteredStudents.map(student=><tr key={student.id} className="border-b border-slate-50"><td className="px-3 py-3 font-bold text-slate-800">{student.person?[student.person.first_name,student.person.other_names,student.person.last_name].filter(Boolean).join(' '):'Learner'}</td><td className="px-3 py-3 text-slate-500">{student.admission_no||student.learner_id||'—'}</td><td className="px-3 py-3 text-slate-500">{student.person?.phone||'—'}</td><td className="px-3 py-3"><select aria-label="Learner status" disabled={saving} value={student.status} onChange={e=>void updateStudentStatus(student,e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold capitalize text-slate-700">{['applicant','enrolled','transferred','completed','withdrawn'].map(status=><option key={status} value={status}>{status}</option>)}</select></td><td className="px-3 py-3 text-slate-500">{student.boarding?'Boarding':'Day'}</td></tr>)}</tbody></table></div>}
   </Panel>
  </>}

  {section==='staff'&&!loading&&<>
   <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Staff accounts</p><p className="mt-2 text-2xl font-black">{staff.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Active access</p><p className="mt-2 text-2xl font-black">{staff.filter(item=>item.active).length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Suspended</p><p className="mt-2 text-2xl font-black">{staff.filter(item=>!item.active).length}</p></div></div>
   <Panel title="Assign a staff role" detail="The staff member must already have registered a Grobaltech school account with this email.">
    <form onSubmit={assignStaff} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]"><Field label="Staff email"><input required type="email" value={staffForm.email} onChange={e=>setStaffForm(v=>({...v,email:e.target.value}))} className={inputClass} placeholder="person@example.com"/></Field><Field label="School role"><select value={staffForm.role} onChange={e=>setStaffForm(v=>({...v,role:e.target.value}))} className={inputClass}>{roleOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field><div className="flex items-end"><button disabled={saving} className={buttonClass}><Plus size={16}/> Assign role</button></div></form>
   </Panel>
   <Panel title="School staff directory" detail="Manage role assignments and active access.">
    <div className="mb-4 max-w-md"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search staff…" className={inputClass+' pl-10'}/></div></div>
    {filteredStaff.length===0?<Empty title="No staff accounts yet" detail="Assign an existing registered account to begin building the directory."/>:<div className="space-y-2">{filteredStaff.map(member=><div key={member.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-4"><div className="min-w-0"><p className="truncate font-bold text-slate-800">{member.full_name||member.email}</p><p className="mt-1 truncate text-xs text-slate-500">{member.email}</p><p className="mt-1 text-xs font-bold capitalize" style={{color:primaryColor}}>{member.role.replaceAll('_',' ')}</p></div><div className="flex items-center gap-2"><span className={'rounded-full px-2.5 py-1 text-[10px] font-bold '+(member.active?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500')}>{member.active?'Active':'Suspended'}</span><button disabled={saving} onClick={()=>void setMemberActive(member,!member.active)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">{member.active?'Suspend':'Restore'}</button></div></div>)}</div>}
   </Panel>
  </>}

  {section==='academics'&&!loading&&<>
   <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Classes</p><p className="mt-2 text-2xl font-black">{classes.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Academic years</p><p className="mt-2 text-2xl font-black">{years.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Terms</p><p className="mt-2 text-2xl font-black">{terms.length}</p></div></div>
   <div className="grid gap-5 xl:grid-cols-2">
    <Panel title="School education structure" detail="Choose the sections your school offers. Grobaltech automatically creates the standard classes and connects the appropriate curriculum. Existing sections and classes are retained.">
     <div className="grid gap-3 sm:grid-cols-2">
      {[['nursery','Nursery / ECCE','Baby, Middle and Top'],['primary','Primary','P1 to P7'],['o_level','O-Level','S1 to S4'],['a_level','A-Level','S5 to S6']].map(([code,name,detail])=><label key={code} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4"><input type="checkbox" checked={selectedCycles.includes(code)} disabled={configuredCycles.includes(code)} onChange={e=>setSelectedCycles(current=>e.target.checked?[...current,code]:current.filter(item=>item!==code))} className="mt-1 h-4 w-4 accent-blue-600"/><span><strong className="block text-sm text-slate-800">{name}</strong><span className="mt-1 block text-xs text-slate-500">{detail}</span></span></label>)}
     </div>
     {selectedCycles.some(code=>code==='o_level'||code==='a_level')&&<div className="mt-5"><h3 className="mb-2 text-sm font-bold text-slate-800">Subjects offered by this school</h3><p className="mb-3 text-xs text-slate-500">Select the subjects available at your school. CRE and IRE are separate options. Compulsory curriculum requirements remain identified centrally.</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{catalogueSubjects.filter(subject=>subject.category!=='primary'&&(selectedCycles.includes('a_level')||!['a_level','subsidiary'].includes(subject.category))).map(subject=><label key={subject.id} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm"><input type="checkbox" checked={selectedSubjects.includes(subject.code)} onChange={e=>setSelectedSubjects(current=>e.target.checked?[...current,subject.code]:current.filter(code=>code!==subject.code))} className="h-4 w-4 accent-blue-600"/><span>{subject.name}</span></label>)}</div></div>}
     <div className="mt-5 grid gap-3 sm:grid-cols-2">
      <Field label="Primary medium of instruction"><select value={instructionMedium} onChange={e=>setInstructionMedium(e.target.value)} className={inputClass}><option value="local_language">Local language</option><option value="english">English</option><option value="bilingual">Bilingual</option></select></Field>
      <Field label="Local language taught"><select value={localLanguageCode} onChange={e=>setLocalLanguageCode(e.target.value)} className={inputClass}><option value="">Choose local language</option>{catalogueSubjects.filter(subject=>localLanguageCodes.includes(subject.code)).map(subject=><option key={subject.code} value={subject.code}>{subject.name}</option>)}</select></Field>
     </div>
     <button type="button" onClick={()=>void configureAcademics()} disabled={saving||!selectedCycles.length} className={buttonClass+' mt-5'}><CheckCircle2 size={16}/> Save structure & generate classes</button>
    </Panel>
    {selectedCycles.includes('a_level')&&<Panel title="A-Level combinations" detail="Create the subject combinations your school can deliver. Each combination contains three principal subjects and may include a subsidiary subject.">
     <form onSubmit={saveCombination} className="grid gap-3 sm:grid-cols-2">
      <Field label="Combination code"><input required value={combinationForm.code} onChange={e=>setCombinationForm(v=>({...v,code:e.target.value.toUpperCase()}))} placeholder="PCB" className={inputClass}/></Field>
      <Field label="Combination name"><input required value={combinationForm.name} onChange={e=>setCombinationForm(v=>({...v,name:e.target.value}))} placeholder="Physics, Chemistry and Biology" className={inputClass}/></Field>
      {(['principal1','principal2','principal3'] as const).map((key,index)=><Field key={key} label={`Principal subject ${index+1}`}><select required value={combinationForm[key]} onChange={e=>setCombinationForm(v=>({...v,[key]:e.target.value}))} className={inputClass}><option value="">Select principal subject</option>{catalogueSubjects.filter(subject=>selectedSubjects.includes(subject.code)&&subject.category!=='subsidiary'&&subject.category!=='primary').map(subject=><option key={subject.code} value={subject.code}>{subject.name}</option>)}</select></Field>)}
      <Field label="Subsidiary subject (optional)"><select value={combinationForm.subsidiary} onChange={e=>setCombinationForm(v=>({...v,subsidiary:e.target.value}))} className={inputClass}><option value="">No additional subsidiary</option>{catalogueSubjects.filter(subject=>selectedSubjects.includes(subject.code)&&subject.category==='subsidiary'&&subject.code!=='GP').map(subject=><option key={subject.code} value={subject.code}>{subject.name}</option>)}</select></Field>
      <button disabled={saving||!selectedSubjects.length} className={buttonClass}><Plus size={16}/> Save combination</button>
     </form>
     <div className="mt-4 space-y-2">{combinations.length?combinations.map(item=><div key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><strong className="text-sm">{item.code}</strong><span className="text-xs text-slate-500">{item.name}</span></div>):<Empty title="No combinations yet" detail="Build the first combination from the subjects offered by this school."/>}</div>
    </Panel>}
    <Panel title="Create academic year" detail="Define the school year and its date range."><form onSubmit={addYear} className="grid gap-3 sm:grid-cols-2"><Field label="Year label"><input required value={yearForm.name} onChange={e=>setYearForm(v=>({...v,name:e.target.value}))} placeholder="2027" className={inputClass}/></Field><Field label="Starts on"><input required type="date" value={yearForm.starts_on} onChange={e=>setYearForm(v=>({...v,starts_on:e.target.value}))} className={inputClass}/></Field><Field label="Ends on"><input required type="date" value={yearForm.ends_on} onChange={e=>setYearForm(v=>({...v,ends_on:e.target.value}))} className={inputClass}/></Field><button disabled={saving} className={buttonClass}><CalendarDays size={16}/> Save academic year</button></form></Panel>
    <Panel title="Create a term" detail="Connect each term to an academic year."><form onSubmit={addTerm} className="grid gap-3 sm:grid-cols-2"><Field label="Academic year"><select required value={termForm.academic_year_id} onChange={e=>setTermForm(v=>({...v,academic_year_id:e.target.value}))} className={inputClass}><option value="">Select year</option>{years.map(year=><option key={year.id} value={year.id}>{year.name}</option>)}</select></Field><Field label="Term number"><select value={termForm.number} onChange={e=>setTermForm(v=>({...v,number:e.target.value}))} className={inputClass}><option value="1">Term 1</option><option value="2">Term 2</option><option value="3">Term 3</option></select></Field><Field label="Starts on"><input required type="date" value={termForm.starts_on} onChange={e=>setTermForm(v=>({...v,starts_on:e.target.value}))} className={inputClass}/></Field><Field label="Ends on"><input required type="date" value={termForm.ends_on} onChange={e=>setTermForm(v=>({...v,ends_on:e.target.value}))} className={inputClass}/></Field><button disabled={saving||!years.length} className={buttonClass}><Plus size={16}/> Add term</button></form></Panel>
    <Panel title="Configured classes" detail="Automatically generated classes available to admissions and enrolment.">{classes.length?<div className="space-y-2">{classes.map(item=><div key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><strong className="text-sm text-slate-800">{item.name}</strong><span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-500">{item.level_code}</span></div>)}</div>:<Empty title="No classes configured" detail="Select the education sections above to generate the standard classes."/>}</Panel>
    <Panel title="Academic calendar" detail="Years and terms configured for this school.">{years.length?<div className="space-y-3">{years.map(year=><div key={year.id} className="rounded-xl bg-slate-50 p-3"><div className="flex justify-between gap-2"><strong className="text-sm">{year.name}</strong><span className="text-xs text-slate-500">{date(year.starts_on)} – {date(year.ends_on)}</span></div><div className="mt-2 flex flex-wrap gap-2">{terms.filter(term=>term.academic_year_id===year.id).map(term=><span key={term.id} className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-600">Term {term.number}: {date(term.starts_on)} – {date(term.ends_on)}</span>)}</div></div>)}</div>:<Empty title="No academic years configured" detail="Create the first academic year above."/>}</Panel>
   </div>
  </>}

  {section==='finance'&&!loading&&<>
   <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Fee schedules</p><p className="mt-2 text-2xl font-black">{feeItems.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Receipts recorded</p><p className="mt-2 text-2xl font-black">{payments.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Collections by currency</p><div className="mt-2 flex flex-wrap gap-2">{Object.entries(totalByCurrency).length?Object.entries(totalByCurrency).map(([currency,total])=><span key={currency} className="text-lg font-black">{money(total,currency)}</span>):<span className="text-sm text-slate-400">No receipts yet</span>}</div></div></div>
   <div className="grid gap-5 xl:grid-cols-2">
    <Panel title="Create a fee item" detail="Set a fee for the whole school or target a class and academic year."><form onSubmit={addFeeItem} className="grid gap-3 sm:grid-cols-2"><Field label="Fee description"><input required value={feeForm.name} onChange={e=>setFeeForm(v=>({...v,name:e.target.value}))} placeholder="Tuition – Term 1" className={inputClass}/></Field><Field label="Amount"><input required min="1" type="number" value={feeForm.amount} onChange={e=>setFeeForm(v=>({...v,amount:e.target.value}))} className={inputClass}/></Field><Field label="Currency"><select value={feeForm.currency_code} onChange={e=>setFeeForm(v=>({...v,currency_code:e.target.value}))} className={inputClass}><option>UGX</option><option>USD</option><option>KES</option><option>RWF</option><option>TZS</option></select></Field><Field label="Academic year"><select value={feeForm.academic_year_id} onChange={e=>setFeeForm(v=>({...v,academic_year_id:e.target.value}))} className={inputClass}><option value="">All years</option>{years.map(year=><option key={year.id} value={year.id}>{year.name}</option>)}</select></Field><Field label="Class (optional)"><select value={feeForm.class_id} onChange={e=>setFeeForm(v=>({...v,class_id:e.target.value}))} className={inputClass}><option value="">All classes</option>{classes.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Due date"><input type="date" value={feeForm.due_date} onChange={e=>setFeeForm(v=>({...v,due_date:e.target.value}))} className={inputClass}/></Field><button disabled={saving} className={buttonClass}><Plus size={16}/> Save fee item</button></form></Panel>
    <Panel title="Record a school payment" detail="Capture a receipt against a learner. The receipt is kept in the school's own ledger."><form onSubmit={recordPayment} className="grid gap-3 sm:grid-cols-2"><Field label="Learner"><select required value={paymentForm.student_id} onChange={e=>setPaymentForm(v=>({...v,student_id:e.target.value}))} className={inputClass}><option value="">Select learner</option>{students.map(student=><option key={student.id} value={student.id}>{studentName(student.id)}{student.admission_no?' · '+student.admission_no:''}</option>)}</select></Field><Field label="Fee item"><select value={paymentForm.fee_item_id} onChange={e=>{const item=feeItems.find(f=>f.id===e.target.value);setPaymentForm(v=>({...v,fee_item_id:e.target.value,currency_code:item?.currency_code||v.currency_code}))}} className={inputClass}><option value="">Other / unallocated</option>{feeItems.filter(item=>item.active).map(item=><option key={item.id} value={item.id}>{item.name} · {money(Number(item.amount),item.currency_code)}</option>)}</select></Field><Field label="Amount received"><input required min="1" type="number" value={paymentForm.amount} onChange={e=>setPaymentForm(v=>({...v,amount:e.target.value}))} className={inputClass}/></Field><Field label="Currency"><select value={paymentForm.currency_code} onChange={e=>setPaymentForm(v=>({...v,currency_code:e.target.value}))} className={inputClass}><option>UGX</option><option>USD</option><option>KES</option><option>RWF</option><option>TZS</option></select></Field><Field label="Payment date"><input required type="date" value={paymentForm.paid_on} onChange={e=>setPaymentForm(v=>({...v,paid_on:e.target.value}))} className={inputClass}/></Field><Field label="Method"><select value={paymentForm.payment_method} onChange={e=>setPaymentForm(v=>({...v,payment_method:e.target.value}))} className={inputClass}><option value="cash">Cash</option><option value="mobile_money">Mobile money</option><option value="bank">Bank</option><option value="card">Card</option><option value="other">Other</option></select></Field><Field label="Reference / receipt number"><input value={paymentForm.reference} onChange={e=>setPaymentForm(v=>({...v,reference:e.target.value}))} className={inputClass}/></Field><div className="flex items-end"><button disabled={saving||!students.length} className={buttonClass}><CircleDollarSign size={16}/> Record payment</button></div></form>{!students.length&&<p className="mt-3 text-xs text-amber-700">Register a learner before recording a payment.</p>}</Panel>
    <Panel title="Fee schedule" detail="Configured fees for this school.">{feeItems.length?<div className="space-y-2">{feeItems.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"><div><strong className="text-sm text-slate-800">{item.name}</strong><p className="mt-1 text-xs text-slate-500">{item.due_date?'Due '+date(item.due_date):'No due date'} · {item.active?'Active':'Inactive'}</p></div><strong className="text-sm" style={{color:primaryColor}}>{money(Number(item.amount),item.currency_code)}</strong></div>)}</div>:<Empty title="No fees configured" detail="Create the first fee item above."/>}</Panel>
    <Panel title="Recent receipts" detail="Latest 100 school fee receipts.">{payments.length?<div className="space-y-2">{payments.slice(0,20).map(payment=><div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"><div><strong className="text-sm text-slate-800">{studentName(payment.student_id)}</strong><p className="mt-1 text-xs text-slate-500">{date(payment.paid_on)} · {payment.payment_method.replaceAll('_',' ')}{payment.reference?' · '+payment.reference:''}</p></div><strong className="text-sm" style={{color:primaryColor}}>{money(Number(payment.amount),payment.currency_code)}</strong></div>)}</div>:<Empty title="No payments recorded" detail="Receipts will appear here after the bursar records a payment."/>}</Panel>
   </div>
  </>}
 </div>
}
