import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { BookOpen, CalendarDays, CheckCircle2, CircleDollarSign, GraduationCap, Loader2, Plus, RefreshCw, Search, UserPlus, Users, Wallet } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { loadSchoolOperationalConfig } from '../settings/operationalSettings.service'
import SchoolStaffCompensation from '../finance/payroll/SchoolStaffCompensation'
import { createSchoolFeeItem, generateSchoolFeeAssessments, loadSchoolFinanceData, loadSchoolFeeTermData, recordSchoolExpense, recordSchoolFeePayment } from '../finance/services/finance.service'
import type { SchoolFeeItem as FeeItem, SchoolFeePayment as FeePayment, SchoolFeeAssessment as FeeAssessment, SchoolExpense as Expense } from '../finance/services/finance.service'

type Section = 'students'|'staff'|'academics'|'finance'
type Person = { id:string; first_name:string; last_name:string; other_names:string|null; phone:string|null; email:string|null; date_of_birth:string|null; sex:string|null }
type Student = { id:string; person_id:string; admission_no:string|null; learner_id:string|null; status:string; boarding:boolean; passport_photo_path?:string|null; passport_photo_url?:string|null; person?:Person }
type Staff = { user_id:string; email:string; full_name:string; role:string; active:boolean; created_at:string }
type LearnerEnrolment = { id:string; enrolled_on:string; status:string; roll_number:string|null; class_name:string; academic_year:string; term_label:string|null }
type LearnerGuardian = { id:string; name:string; relationship:string; phone:string|null; email:string|null; pays_fees:boolean; primary_sms:boolean }
type LearnerMark = { id:string; score:number; remarks:string|null; title:string; max_score:number; subject:string; year:string; term:string; year_id:string; term_id:string }
type LearnerTermReport = { key:string; year:string; term:string; subjects:{subject:string;score:number;max_score:number;percentage:number;remarks:string[]}[]; total_score:number; total_max:number; average:number; assessment_count:number }
type LearnerIssuedReport = { id:string; report_number:string; term_id:string; academic_year_id:string; year:string; term:string; overall_percentage:number|null; overall_grade:string|null; published_at:string|null; qr_token:string; learner_snapshot:any }
type LearnerProfile = { enrolments:LearnerEnrolment[]; guardians:LearnerGuardian[]; marks:LearnerMark[]; reports:LearnerTermReport[]; issuedReports:LearnerIssuedReport[]; observations:NurseryObservation[] }

type SchoolClass = { id:string; name:string; level_code:string }
type CatalogueSubject = { id:string; code:string; name:string; category:string }
type LearningArea = { id:string; code:string; name:string }
type NurseryObservation = { id:string; student_id:string; learning_area_id:string; competency:string; observation:string|null; progress_level:string; observed_on:string }
type SchoolCombination = { id:string; code:string; name:string }
type AcademicYear = { id:string; name:string; starts_on:string; ends_on:string; status?:'open'|'closed' }
type Term = { id:string; academic_year_id:string; number:number; starts_on:string; ends_on:string; status:string }
const expenseCategories=[['salaries','Staff salaries & wages'],['feeding','Feeding & kitchen'],['transport','Transport & fuel'],['utilities','Water & electricity'],['learning_materials','Books & learning materials'],['maintenance','Repairs & maintenance'],['medical','Medical & first aid'],['rent','Rent & property'],['security','Security'],['administration','Administration'],['other','Other expenses']] as const
type Props = { section:Section; schoolId:string; primaryColor:string; canManageTerms:boolean }

const roleOptions = [
 ['school_director','School Director'],['headteacher','Headteacher'],['deputy_headteacher','Deputy Headteacher'],
 ['director_of_studies','Director of Studies'],['assistant_director_of_studies','Assistant Director of Studies'],
 ['bursar','Bursar'],['assistant_bursar','Assistant Bursar'],['secretary','Secretary'],['assistant_secretary','Assistant Secretary'],
 ['registrar','Registrar'],['class_teacher','Class Teacher'],['subject_teacher','Subject Teacher'],
 ['general_teacher','General Teacher'],['teacher','Teacher'],['catering','Catering'],['sports','Sports'],['staff','General Staff'],
 ['librarian','Librarian'],['assistant_librarian','Assistant Librarian'],['boarding_master','Boarding Master'],['assistant_boarding_master','Assistant Boarding Master'],
 ['transport_manager','Transport Manager'],['driver','Driver'],['transport_attendant','Transport Attendant'],
 ['storekeeper','Storekeeper'],['procurement_officer','Procurement Officer'],['asset_manager','Asset Manager']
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
function cleanReportObservation(value:unknown){
 const text=String(value||'').trim()
 if(/^SIMULATED HISTORICAL OBSERVATION\s*[—-]\s*not an actual recorded teacher assessment\.?$/i.test(text))return ''
 return text
}
function cleanAssessmentTitle(value:unknown){
 return String(value||'').replace(/^SIMULATED HISTORICAL:\s*/i,'').trim()
}
function visibleReference(value:string|null|undefined){
 return value&&!/^(DEMO-PAYROLL-|SIM-DOTCOM-)/i.test(value)?value:''
}
function Panel({title,detail,children}:{title:string;detail?:string;children:ReactNode}) {
 return <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5"><h2 className="text-lg font-extrabold text-slate-900">{title}</h2>{detail&&<p className="mt-1 text-sm text-slate-500">{detail}</p>}</div>{children}</section>
}

export default function SchoolOperations({section,schoolId,primaryColor,canManageTerms}:Props) {
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [guardianInviteBusy,setGuardianInviteBusy]=useState<string|null>(null)
 const [guardianPasswords,setGuardianPasswords]=useState<Record<string,string>>({})
 const [search,setSearch]=useState('')
 const [students,setStudents]=useState<Student[]>([])
 const [selectedLearner,setSelectedLearner]=useState<Student|null>(null)
 const [learnerProfile,setLearnerProfile]=useState<LearnerProfile|null>(null)
 const [profileLoading,setProfileLoading]=useState(false)
 const [profileError,setProfileError]=useState('')
 const [staff,setStaff]=useState<Staff[]>([])
 const [classes,setClasses]=useState<SchoolClass[]>([])
 const [selectedCycles,setSelectedCycles]=useState<string[]>([])
 const [schoolCategory,setSchoolCategory]=useState<'nursery_primary'|'secondary'|null>(null)
 const [catalogueSubjects,setCatalogueSubjects]=useState<CatalogueSubject[]>([])
 const [selectedSubjects,setSelectedSubjects]=useState<string[]>([])
 const [primarySubjectPolicy,setPrimarySubjectPolicy]=useState<{p1_p3:string[];p4_p7:string[]}>({p1_p3:['PENG','MATH','LIT1','LIT2','RE'],p4_p7:['PENG','MATH','SCI','SST']})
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
 const [termPaymentTotals,setTermPaymentTotals]=useState<{assessment_id:string;paid_total:number}[]>([])
 const [hasMoreExpenses,setHasMoreExpenses]=useState(false),[loadingMoreExpenses,setLoadingMoreExpenses]=useState(false)
 const [assessments,setAssessments]=useState<FeeAssessment[]>([])
 const [termEnrolments,setTermEnrolments]=useState<{student_id:string;boarding:boolean}[]>([])
 const [selectedFeeTerm,setSelectedFeeTerm]=useState('')
 const [expenses,setExpenses]=useState<Expense[]>([])
 const [financeTab,setFinanceTab]=useState<'fees'|'expenses'|'payroll'>('fees')
 const [expenseForm,setExpenseForm]=useState({expense_date:new Date().toISOString().slice(0,10),category:'feeding',description:'',amount:'',currency_code:'UGX',payee:'',payment_method:'cash',reference:'',is_recurring:false,period_label:'',notes:''})
 const [studentForm,setStudentForm]=useState({first_name:'',last_name:'',other_names:'',admission_no:'',phone:'',email:'',date_of_birth:'',sex:'',boarding:false})
 const [passportPhoto,setPassportPhoto]=useState<File|null>(null)
 const [staffForm,setStaffForm]=useState({email:'',role:'teacher'})
 const [yearForm,setYearForm]=useState({name:'',starts_on:'',ends_on:''})
 const [termForm,setTermForm]=useState({academic_year_id:'',number:'1',starts_on:'',ends_on:''})
 const [feeForm,setFeeForm]=useState({name:'',amount:'',currency_code:'UGX',academic_year_id:'',class_id:'',due_date:'',student_category:'all' as 'all'|'boarder'|'day'})
 const [paymentForm,setPaymentForm]=useState({assessment_id:'',amount:'',paid_on:new Date().toISOString().slice(0,10),payment_method:'cash',reference:''})

 const loadStudents=useCallback(async()=>{
  const rows:Student[]=[]
  for(let offset=0;;offset+=500){
   const result=await supabase.from('students')
    .select('id,person_id,admission_no,learner_id,status,boarding,passport_photo_path,person:persons!students_person_id_school_id_fkey(id,first_name,last_name,other_names,phone,email,date_of_birth,sex)')
    .eq('school_id',schoolId).order('admission_no',{ascending:true}).order('id').range(offset,offset+499)
   if(result.error)throw result.error
   const page=(result.data||[]) as unknown as Array<Omit<Student,'person'> & {person:Person|Person[]|null}>
   rows.push(...page.map(row=>({...row,person:Array.isArray(row.person)?row.person[0]:row.person})))
   if((result.data||[]).length<500)break
  }
  // Fetch the related learner identity in the same PostgREST request through
  // the school-scoped composite foreign key; normalize its generated relation shape.
  const merged=rows.map(row=>({...row,passport_photo_url:null}))
  setStudents(merged)
  return merged
 },[schoolId])

 const loadTermEnrolments=useCallback(async(termId:string,learnerRows:Student[])=>{
  if(!termId){setTermEnrolments([]);return}
  const data:{student_id:string}[]=[]
  for(let offset=0;;offset+=500){
   const result=await supabase.from('school_student_enrolments').select('student_id')
    .eq('school_id',schoolId).eq('term_id',termId).eq('status','active').order('student_id').range(offset,offset+499)
   if(result.error)throw result.error
   data.push(...(result.data||[]))
   if((result.data||[]).length<500)break
  }
  const byId=new Map(learnerRows.map(student=>[student.id,student.boarding]))
  setTermEnrolments(data.map(row=>({student_id:row.student_id,boarding:Boolean(byId.get(row.student_id))})))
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
     supabase.from('academic_years').select('id,name,starts_on,ends_on,status').eq('school_id',schoolId).order('starts_on',{ascending:false}),
     supabase.from('terms').select('id,academic_year_id,number,starts_on,ends_on,status').eq('school_id',schoolId).order('number'),
     supabase.from('school_levels').select('level_code').eq('school_id',schoolId),
     supabase.from('levels').select('code,cycle_code'),
     supabase.from('curriculum_subjects').select('id,code,name,category').eq('is_active',true).order('name'),
     supabase.from('school_subject_offerings').select('subject_id,cycle_code,enabled').eq('school_id',schoolId).eq('enabled',true),
     supabase.from('school_academic_settings').select('primary_medium_of_instruction,local_language_code,primary_subject_policy').eq('school_id',schoolId).maybeSingle(),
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
    const subjectRows=(subjectResult.data||[]) as CatalogueSubject[]
    setCatalogueSubjects(subjectRows)
    const selectedIds=new Set((offeringResult.data||[]).map((item:any)=>item.subject_id))
    setSelectedSubjects(subjectRows.filter(subject=>selectedIds.has(subject.id)).map(subject=>subject.code))
    setInstructionMedium(settingsResult.data?.primary_medium_of_instruction||'local_language')
    const savedPolicy=settingsResult.data?.primary_subject_policy as {p1_p3?:string[];p4_p7?:string[]}|null
    setPrimarySubjectPolicy({p1_p3:savedPolicy?.p1_p3||['PENG','MATH','LIT1','LIT2','RE'],p4_p7:savedPolicy?.p4_p7||['PENG','MATH','SCI','SST']})
    setLocalLanguageCode(settingsResult.data?.local_language_code||'')
    setCombinations((combinationResult.data||[]) as SchoolCombination[])
   }
   if(section==='finance'){
    const operationalConfig=await loadSchoolOperationalConfig(schoolId)
    const schoolCurrency=String(operationalConfig.locale?.currency||'UGX').toUpperCase()
    setFeeForm(current=>({...current,currency_code:schoolCurrency}))
    setExpenseForm(current=>({...current,currency_code:schoolCurrency}))
    const finance=await loadSchoolFinanceData(schoolId)
    const defaultTermId=finance.terms[0]?.id||''
    setTerms(finance.terms);setSelectedFeeTerm(defaultTermId);setAssessments(finance.assessments);setTermPaymentTotals(finance.termPaymentTotals)
    setFeeItems(finance.feeItems);setPayments(finance.payments);setExpenses(finance.expenses);setHasMoreExpenses(finance.expenses.length===50);setYears(finance.years);setClasses(finance.classes)
    const staffResult=await supabase.rpc('platform_list_school_members',{p_school_id:schoolId})
    if(staffResult.error)throw staffResult.error
    setStaff((staffResult.data||[]) as Staff[])
    const rows=await loadStudents()
    await loadTermEnrolments(defaultTermId,rows)
   }
  }catch(err){
   // Supabase PostgREST errors are plain objects, not always Error instances.
   // Preserve their safe diagnostic fields so a failed query is not hidden behind
   // the generic "Unable to load this school module" fallback.
   const failure=err as {message?:unknown;code?:unknown;details?:unknown;hint?:unknown}
   const message=typeof failure?.message==='string'?failure.message:err instanceof Error?err.message:'Unknown data-loading error'
   const code=typeof failure?.code==='string'&&failure.code? ` (${failure.code})`:''
   setError(message+code)
  }
  finally{setLoading(false)}
 },[section,schoolId,loadStudents,loadTermEnrolments])

 useEffect(()=>{void load()},[load])
 async function createGuardianAccount(guardian:LearnerGuardian){
  const password=guardianPasswords[guardian.id]||''
  if(password.length<8){setError('Assign a password of at least 8 characters for '+guardian.name+'.');return}
  setGuardianInviteBusy(guardian.id);setError('');setNotice('')
  try{
   const {data,error:createError}=await supabase.functions.invoke('invite-school-guardian',{body:{school_id:schoolId,guardian_id:guardian.id,password}})
   if(createError){
    let serverMessage=''
    try{
     const response=(createError as any).context
     if(response&&typeof response.clone==='function'){
      const payload=await response.clone().json()
      serverMessage=typeof payload?.error==='string'?payload.error:''
     }
    }catch{}
    throw new Error(serverMessage||createError.message||'Unable to create the parent login account.')
   }
   if(data?.error)throw new Error(data.error)
   setGuardianPasswords(values=>({...values,[guardian.id]:''}))
   setNotice(data?.message||'Parent login account created and linked successfully.')
  }catch(err){setError(err instanceof Error?err.message:'Unable to create the parent login account.')}
  finally{setGuardianInviteBusy(null)}
 }

 const normalizeSearchText=(value:unknown)=>String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')
 const filteredStudents=useMemo(()=>{const query=normalizeSearchText(search);if(!query)return students;const compactQuery=query.replace(/\s/g,'');return students.filter(student=>{const person=student.person;const values=[student.admission_no,student.learner_id,[person?.first_name,person?.other_names,person?.last_name].filter(Boolean).join(' '),[person?.first_name,person?.last_name,person?.other_names].filter(Boolean).join(' '),person?.phone,person?.email];return values.some(value=>{const normalized=normalizeSearchText(value);return normalized.includes(query)||normalized.replace(/\s/g,'').includes(compactQuery)})})},[students,search])
 const filteredStaff=useMemo(()=>staff.filter(member=>[member.full_name,member.email,member.role].join(' ').toLowerCase().includes(search.toLowerCase())),[staff,search])
 const totalByCurrency=useMemo(()=>payments.reduce<Record<string,number>>((totals,payment)=>{totals[payment.currency_code]=(totals[payment.currency_code]||0)+Number(payment.amount);return totals},{}),[payments])
 const paidByAssessment=useMemo(()=>termPaymentTotals.reduce<Record<string,number>>((totals,row)=>{totals[row.assessment_id]=Number(row.paid_total)||0;return totals},{}),[termPaymentTotals])
 const outstandingAssessments=useMemo(()=>assessments.filter(item=>item.status!=='waived'&&Number(item.amount)>(paidByAssessment[item.id]||0)),[assessments,paidByAssessment])
 const selectedAssessment=assessments.find(item=>item.id===paymentForm.assessment_id)
 const selectedAssessmentBalance=selectedAssessment?Math.max(0,Number(selectedAssessment.amount)-(paidByAssessment[selectedAssessment.id]||0)):0
 const title=section==='students'?'Students & guardians':section==='staff'?'Staff management':section==='academics'?'Academics & school calendar':'Fees & finance'
 const subtitle=section==='students'?'Maintain learner records and admission details for this school.':section==='staff'?'Assign school roles to existing user accounts and control their access.':section==='academics'?'Manage classes, academic years and terms.':'Set school fees, record receipts and review collections.'
 const icon=section==='students'?GraduationCap:section==='staff'?Users:section==='academics'?BookOpen:Wallet
 const Icon=icon

 async function submitStudent(event:FormEvent){
  const form=event.currentTarget as HTMLFormElement
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const personResult=await supabase.from('persons').insert({school_id:schoolId,first_name:studentForm.first_name.trim(),last_name:studentForm.last_name.trim(),other_names:studentForm.other_names.trim()||null,phone:studentForm.phone.trim()||null,email:studentForm.email.trim()||null,date_of_birth:studentForm.date_of_birth||null,sex:studentForm.sex||null}).select('id').single()
  if(personResult.error){setError(personResult.error.message);setSaving(false);return}
  const studentResult=await supabase.from('students').insert({school_id:schoolId,person_id:personResult.data.id,admission_no:studentForm.admission_no.trim()||null,status:'applicant',boarding:studentForm.boarding}).select('id').single()
  if(studentResult.error){await supabase.from('persons').delete().eq('id',personResult.data.id).eq('school_id',schoolId);setError(studentResult.error.message);setSaving(false);return}
  if(passportPhoto){const ext=(passportPhoto.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';const path=schoolId+'/'+studentResult.data.id+'/'+Date.now()+'.'+ext;const upload=await supabase.storage.from('learner-passport-photos').upload(path,passportPhoto,{contentType:passportPhoto.type,upsert:false});if(upload.error){await supabase.from('students').delete().eq('id',studentResult.data.id).eq('school_id',schoolId);await supabase.from('persons').delete().eq('id',personResult.data.id).eq('school_id',schoolId);setError('Passport photo upload failed; the learner registration was rolled back. '+upload.error.message);setSaving(false);return;}const photoUpdate=await supabase.from('students').update({passport_photo_path:path}).eq('id',studentResult.data.id).eq('school_id',schoolId);if(photoUpdate.error){await supabase.storage.from('learner-passport-photos').remove([path]);await supabase.from('students').delete().eq('id',studentResult.data.id).eq('school_id',schoolId);await supabase.from('persons').delete().eq('id',personResult.data.id).eq('school_id',schoolId);setError('Passport photo could not be linked; the learner registration was rolled back. '+photoUpdate.error.message);setSaving(false);return;}}
  form.reset()
  setPassportPhoto(null)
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

 async function openLearnerProfile(student:Student){
  setSelectedLearner(student);setLearnerProfile(null);setProfileError('');setProfileLoading(true)
  try{
   if(student.passport_photo_path&&!student.passport_photo_url){
    const photo=await supabase.storage.from('learner-passport-photos').createSignedUrl(student.passport_photo_path,3600)
    if(photo.error)throw photo.error
    const url=photo.data?.signedUrl||null
    setStudents(current=>current.map(row=>row.id===student.id?{...row,passport_photo_url:url}:row))
    student={...student,passport_photo_url:url}
    setSelectedLearner(student)
   }
   const enrolmentResult=await supabase.from('school_student_enrolments').select('id,enrolled_on,status,roll_number,class_id,academic_year_id,term_id').eq('school_id',schoolId).eq('student_id',student.id).order('enrolled_on',{ascending:false})
   if(enrolmentResult.error)throw enrolmentResult.error
   const enrolments=enrolmentResult.data||[]
   const classIds=[...new Set(enrolments.map((row:any)=>row.class_id))]
   const yearIds=[...new Set(enrolments.map((row:any)=>row.academic_year_id))]
   const [classResult,yearResult,termResult,linkResult,markResult,issuedReportResult]=await Promise.all([
    classIds.length?supabase.from('classes').select('id,name').eq('school_id',schoolId).in('id',classIds):Promise.resolve({data:[],error:null}),
    yearIds.length?supabase.from('academic_years').select('id,name').eq('school_id',schoolId).in('id',yearIds):Promise.resolve({data:[],error:null}),
    yearIds.length?supabase.from('terms').select('id,number,academic_year_id').eq('school_id',schoolId).in('academic_year_id',yearIds):Promise.resolve({data:[],error:null}),
    supabase.from('student_guardians').select('guardian_id,relationship,pays_fees,primary_sms').eq('school_id',schoolId).eq('student_id',student.id),
    supabase.from('school_assessment_marks').select('id,score,remarks,assessment_id').eq('school_id',schoolId).eq('student_id',student.id).order('updated_at',{ascending:false}).limit(150),
    supabase.from('school_term_reports').select('id,report_number,term_id,academic_year_id,overall_percentage,overall_grade,published_at,qr_token,learner_snapshot').eq('school_id',schoolId).eq('student_id',student.id).eq('status','published').order('published_at',{ascending:false})
   ])
   for(const result of [classResult,yearResult,termResult,linkResult,markResult,issuedReportResult])if(result.error)throw result.error
   const classMap=new Map((classResult.data||[]).map((row:any)=>[row.id,row.name]))
   const yearMap=new Map((yearResult.data||[]).map((row:any)=>[row.id,row.name]))
   const termMap=new Map((termResult.data||[]).map((row:any)=>[row.id,'Term '+row.number]))
   const history=enrolments.map((row:any)=>({id:row.id,enrolled_on:row.enrolled_on,status:row.status,roll_number:row.roll_number,class_name:classMap.get(row.class_id)||'Class not recorded',academic_year:yearMap.get(row.academic_year_id)||'Academic year not recorded',term_label:row.term_id?termMap.get(row.term_id)||null:null}))
   const guardianLinks=linkResult.data||[]
   let guardians:LearnerGuardian[]=[]
   if(guardianLinks.length){
    const guardianIds=guardianLinks.map((row:any)=>row.guardian_id)
    const guardianResult=await supabase.from('guardians').select('id,person_id').eq('school_id',schoolId).in('id',guardianIds)
    if(guardianResult.error)throw guardianResult.error
    const personIds=(guardianResult.data||[]).map((row:any)=>row.person_id)
    const peopleResult=personIds.length?await supabase.from('persons').select('id,first_name,last_name,other_names,phone,email').eq('school_id',schoolId).in('id',personIds):{data:[],error:null}
    if(peopleResult.error)throw peopleResult.error
    const guardianById=new Map((guardianResult.data||[]).map((row:any)=>[row.id,row]))
    const personById=new Map((peopleResult.data||[]).map((row:any)=>[row.id,row]))
    guardians=guardianLinks.map((link:any)=>{const guardian:any=guardianById.get(link.guardian_id);const person:any=guardian?personById.get(guardian.person_id):null;return{id:link.guardian_id,name:person?[person.first_name,person.other_names,person.last_name].filter(Boolean).join(' '):'Guardian',relationship:link.relationship||'Guardian',phone:person?.phone||null,email:person?.email||null,pays_fees:Boolean(link.pays_fees),primary_sms:Boolean(link.primary_sms)}})
   }
   const marks=markResult.data||[]
   const assessmentIds=[...new Set(marks.map((row:any)=>row.assessment_id))]
   let assessments:any[]=[]
   if(assessmentIds.length){const result=await supabase.from('school_assessments').select('id,title,max_score,subject_id,academic_year_id,term_id').eq('school_id',schoolId).in('id',assessmentIds);if(result.error)throw result.error;assessments=result.data||[]}
   const subjectIds=[...new Set(assessments.map(row=>row.subject_id))]
   const assessmentYearIds=[...new Set(assessments.map(row=>row.academic_year_id))]
   const assessmentTermIds=[...new Set(assessments.map(row=>row.term_id))]
   const [subjectResult,assessmentYears,assessmentTerms]=await Promise.all([
    subjectIds.length?supabase.from('curriculum_subjects').select('id,name').in('id',subjectIds):Promise.resolve({data:[],error:null}),
    assessmentYearIds.length?supabase.from('academic_years').select('id,name').eq('school_id',schoolId).in('id',assessmentYearIds):Promise.resolve({data:[],error:null}),
    assessmentTermIds.length?supabase.from('terms').select('id,number').eq('school_id',schoolId).in('id',assessmentTermIds):Promise.resolve({data:[],error:null})
   ])
   for(const result of [subjectResult,assessmentYears,assessmentTerms])if(result.error)throw result.error
   const assessmentMap=new Map(assessments.map(row=>[row.id,row]))
   const subjectMap=new Map((subjectResult.data||[]).map((row:any)=>[row.id,row.name]))
   const assessmentYearMap=new Map((assessmentYears.data||[]).map((row:any)=>[row.id,row.name]))
   const assessmentTermMap=new Map((assessmentTerms.data||[]).map((row:any)=>[row.id,'Term '+row.number]))
   const performance=marks.map((mark:any)=>{const assessment:any=assessmentMap.get(mark.assessment_id);return{id:mark.id,score:Number(mark.score),remarks:cleanMarkRemark(mark.remarks),title:assessment?.title||'Assessment',max_score:Number(assessment?.max_score||100),subject:subjectMap.get(assessment?.subject_id)||'Subject',year:assessmentYearMap.get(assessment?.academic_year_id)||'—',term:assessmentTermMap.get(assessment?.term_id)||'—',year_id:assessment?.academic_year_id||'',term_id:assessment?.term_id||''}})
   const grouped=new Map<string,LearnerTermReport>()
   for(const mark of performance){if(!mark.year_id||!mark.term_id)continue;const key=mark.year_id+'|'+mark.term_id;let report=grouped.get(key);if(!report){report={key,year:mark.year,term:mark.term,subjects:[],total_score:0,total_max:0,average:0,assessment_count:0};grouped.set(key,report)}let subject=report.subjects.find(item=>item.subject===mark.subject);if(!subject){subject={subject:mark.subject,score:0,max_score:0,percentage:0,remarks:[]};report.subjects.push(subject)}subject.score+=mark.score;subject.max_score+=mark.max_score;if(mark.remarks)subject.remarks.push(mark.remarks);report.total_score+=mark.score;report.total_max+=mark.max_score;report.assessment_count+=1}
   for(const yearId of yearIds){for(const term of termResult.data||[]){if(term.academic_year_id!==yearId)continue;const key=yearId+'|'+term.id;if(!grouped.has(key)){grouped.set(key,{key,year:yearMap.get(yearId)||'Academic year',term:'Term '+term.number,subjects:[],total_score:0,total_max:0,average:0,assessment_count:0})}}}
    const reports=[...grouped.values()].map(report=>({...report,average:report.total_max?report.total_score/report.total_max*100:0,subjects:report.subjects.map(subject=>({...subject,percentage:subject.max_score?subject.score/subject.max_score*100:0}))})).sort((a,b)=>b.year.localeCompare(a.year)||a.term.localeCompare(b.term))
   const observationResult=await supabase.from('student_competency_observations').select('id,student_id,learning_area_id,competency,observation,progress_level,observed_on').eq('school_id',schoolId).eq('student_id',student.id).order('observed_on',{ascending:false}).limit(50)
   if(observationResult.error)throw observationResult.error
   setLearnerProfile({enrolments:history,guardians,marks:performance,reports,issuedReports:(issuedReportResult.data||[]).map((report:any)=>({...report,year:yearMap.get(report.academic_year_id)||'Academic year',term:termMap.get(report.term_id)||'Term'})) as LearnerIssuedReport[],observations:(observationResult.data||[]) as NurseryObservation[]})
  }catch(err){setProfileError(err instanceof Error?err.message:'Unable to load this learner profile.')}
  finally{setProfileLoading(false)}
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
    local_language_code:localLanguageCode||null,primary_subject_policy:primarySubjectPolicy,updated_at:new Date().toISOString()
   },{onConflict:'school_id'})
   if(settings.error)setError(settings.error.message)
   else if(schoolCategory==='nursery_primary'){
    await supabase.from('school_subject_offerings').update({enabled:false}).eq('school_id',schoolId).eq('cycle_code','primary')
    const codes=[...new Set([...primarySubjectPolicy.p1_p3,...primarySubjectPolicy.p4_p7])]
    const offeringRows=codes.map(code=>catalogueSubjects.find(subject=>subject.code===code)).filter(Boolean).map(subject=>({school_id:schoolId,subject_id:subject!.id,cycle_code:'primary',enabled:true}))
    const offerings=offeringRows.length?await supabase.from('school_subject_offerings').upsert(offeringRows,{onConflict:'school_id,subject_id,cycle_code'}):{error:null}
    if(offerings.error)setError(offerings.error.message)
    else{setNotice(`Academic structure and primary subject policy saved. ${Number(data?.classes_created||0)} new classes were generated automatically.`);await load()}
   }else{setNotice(`Academic structure saved. ${Number(data?.classes_created||0)} new classes were generated automatically.`);await load()}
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
  const {error:actionError}=await supabase.from('academic_years').insert({school_id:schoolId,name:yearForm.name.trim(),starts_on:yearForm.starts_on,ends_on:yearForm.ends_on,status:'closed'})
  if(actionError)setError(actionError.message);else{setYearForm({name:'',starts_on:'',ends_on:''});setNotice('Academic year created.');}
  await load();setSaving(false)
 }
 async function setAcademicYearStatus(year:AcademicYear){
  const currentStatus=year.status||'closed'
  const nextStatus=currentStatus==='open'?'closed':'open'
  const confirmed=window.confirm(nextStatus==='closed'
   ? 'Close academic year '+year.name+'? New admission applications will stop immediately. Existing term records will remain unchanged.'
   : 'Open academic year '+year.name+' for staff operations and admission applications? Use the academic-year opening date shown in the calendar. Student term opening dates remain separate.')
  if(!confirmed)return
  setSaving(true);setError('');setNotice('')
  try{
   const {data:auth}=await supabase.auth.getUser()
   const now=new Date().toISOString()
   const updates=nextStatus==='open'
    ? {status:'open',opened_at:now,opened_by:auth.user?.id||null,closed_at:null,closed_by:null}
    : {status:'closed',closed_at:now,closed_by:auth.user?.id||null}
   const {error:actionError}=await supabase.from('academic_years').update(updates).eq('id',year.id).eq('school_id',schoolId).eq('status',currentStatus)
   if(actionError)throw actionError
   setNotice('Academic year '+year.name+' '+nextStatus+'.')
   await load()
  }catch(err){setError(err instanceof Error?err.message:'Unable to update academic year status.')}
  finally{setSaving(false)}
 }
 async function addTerm(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const {error:actionError}=await supabase.from('terms').insert({school_id:schoolId,academic_year_id:termForm.academic_year_id,number:Number(termForm.number),starts_on:termForm.starts_on,ends_on:termForm.ends_on})
  if(actionError)setError(actionError.message);else{setTermForm({academic_year_id:'',number:'1',starts_on:'',ends_on:''});setNotice('Academic term created.');}
  await load();setSaving(false)
 }
 async function closeTerm(term:Term){
  if(term.status==='closed')return
  const confirmed=window.confirm('Close Term '+term.number+'? This permanently locks its attendance history and cannot be reversed.')
  if(!confirmed)return
  setSaving(true);setError('');setNotice('')
  const {error:actionError}=await supabase.from('terms').update({status:'closed'}).eq('id',term.id).eq('school_id',schoolId).eq('status','open')
  if(actionError)setError(actionError.message)
  else{setNotice('Term '+term.number+' closed. Attendance history is now locked.');await load()}
  setSaving(false)
 }

 async function addFeeItem(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  try{
   await createSchoolFeeItem({schoolId,name:feeForm.name,amount:Number(feeForm.amount),currencyCode:feeForm.currency_code,academicYearId:feeForm.academic_year_id||null,classId:feeForm.class_id||null,dueDate:feeForm.due_date||null,studentCategory:feeForm.student_category})
   setFeeForm({name:'',amount:'',currency_code:'UGX',academic_year_id:'',class_id:'',due_date:'',student_category:'all'})
   setNotice('School fee item created.')
   await load()
  }catch(err){setError(err instanceof Error?err.message:'Unable to create school fee item.')}
  finally{setSaving(false)}
 }
 async function generateAssessments(){
  if(!selectedFeeTerm){setError('Create an academic term before generating fee assessments.');return}
  const term=terms.find(t=>t.id===selectedFeeTerm);if(!term)return
  setSaving(true);setError('');setNotice('')
  try{
   const {data:enrolments,error:enrolError}=await supabase.from('school_student_enrolments').select('student_id,class_id').eq('school_id',schoolId).eq('academic_year_id',term.academic_year_id).eq('term_id',term.id).eq('status','active')
   if(enrolError)throw enrolError
   const studentIds=[...new Set((enrolments||[]).map(row=>row.student_id))]
   const registeredIds=new Set(students.filter(student=>student.status==='enrolled').map(student=>student.id))
   const missingCount=[...registeredIds].filter(id=>!studentIds.includes(id)).length
   if(missingCount>0&&!window.confirm('There are '+missingCount+' registered learners without an active enrolment in this term. Only '+studentIds.length+' actively enrolled learners will be billed. Continue?'))return
   if(!studentIds.length)throw new Error('No active student enrolments were found for this term. Enrol students into classes first.')
   const result=await generateSchoolFeeAssessments({schoolId,term,feeItems})
   if(!result.assessmentCount)throw new Error('No matching fee items are configured for the selected term and student groups. Create fee items first.')
   setNotice('Fee assessments generated for '+result.studentCount+' enrolled learners. Existing assessments were preserved.')
   await load()
  }catch(err){setError(err instanceof Error?err.message:'Unable to generate fee assessments.')}
  finally{setSaving(false)}
 }
 async function loadMoreExpenses(){
  if(loadingMoreExpenses||!hasMoreExpenses)return
  setLoadingMoreExpenses(true);setError('')
  try{
   const from=expenses.length
   const result=await supabase.from('school_expenses')
    .select('id,expense_date,category,description,amount,currency_code,payee,payment_method,reference,is_recurring,period_label,notes,is_demo_data')
    .eq('school_id',schoolId).order('expense_date',{ascending:false}).order('id',{ascending:false}).range(from,from+49)
   if(result.error)throw result.error
   const rows=(result.data||[]) as Expense[]
   setExpenses(current=>[...current,...rows])
   setHasMoreExpenses(rows.length===50)
  }catch(err){setError(err instanceof Error?err.message:'Unable to load older expenses.')}
  finally{setLoadingMoreExpenses(false)}
 }

 async function recordExpense(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  try{
   await recordSchoolExpense({schoolId,expenseDate:expenseForm.expense_date,category:expenseForm.category,description:expenseForm.description,amount:Number(expenseForm.amount),currencyCode:expenseForm.currency_code,payee:expenseForm.payee,paymentMethod:expenseForm.payment_method,reference:expenseForm.reference,isRecurring:expenseForm.is_recurring,periodLabel:expenseForm.period_label,notes:expenseForm.notes})
   setExpenseForm(current=>({...current,description:'',amount:'',payee:'',reference:'',period_label:'',notes:'',is_recurring:false}))
   setNotice('Expense recorded in the school expense ledger.')
   await load()
  }catch(err){setError(err instanceof Error?err.message:'Unable to record school expense.')}
  finally{setSaving(false)}
 }

 async function recordPayment(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setNotice('')
  const assessment=assessments.find(item=>item.id===paymentForm.assessment_id)
  if(!assessment){setError('Select an outstanding student bill before recording payment.');setSaving(false);return}
  const amount=Number(paymentForm.amount),paid=paidByAssessment[assessment.id]||0,remaining=Math.max(0,Number(assessment.amount)-paid)
  if(amount<=0||amount>remaining+0.001){setError('Payment must be greater than zero and cannot exceed the outstanding balance ('+money(remaining,assessment.currency_code)+').');setSaving(false);return}
  try{
   await recordSchoolFeePayment({schoolId,assessment,amount,paidOn:paymentForm.paid_on,paymentMethod:paymentForm.payment_method,reference:paymentForm.reference})
   setPaymentForm(current=>({...current,assessment_id:'',amount:'',reference:''}))
   setNotice('Payment allocated to the selected term bill. Receipt number generated automatically.')
   await load()
  }catch(err){setError(err instanceof Error?err.message:'Unable to record school fee payment.')}
  finally{setSaving(false)}
 }

 const studentName=(id:string)=>{const student=students.find(item=>item.id===id);return student?.person?[student.person.first_name,student.person.other_names,student.person.last_name].filter(Boolean).join(' '):'Student'}
 const enrolledLearners=students.filter(item=>item.status==='enrolled')
 const registeredBoarders=enrolledLearners.filter(item=>item.boarding).length
 const registeredDayScholars=enrolledLearners.length-registeredBoarders
 const unassignedTermLearners=Math.max(0,enrolledLearners.length-termEnrolments.length)
 const date=(value:string|null)=>value?new Date(value+'T00:00:00').toLocaleDateString():'—'
 const cleanMarkRemark=(value:unknown)=>String(value||'').replaceAll('SIMULATED HISTORICAL MARK — not an actual examination result.','').trim()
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
     <Field label="Passport photo (camera or gallery)"><input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" required onChange={e=>setPassportPhoto(e.target.files?.[0]||null)} className={inputClass}/><span className="mt-1 block text-xs text-slate-400">A clear passport-style photo, maximum 5 MB.</span></Field>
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
    {filteredStudents.length===0?<Empty title="No learners found" detail="Register the first learner above or change your search."/>:<div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs text-slate-400"><th className="px-3 py-3">Learner</th><th className="px-3 py-3">Admission no.</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Type</th></tr></thead><tbody>{filteredStudents.map(student=><tr key={student.id} className="border-b border-slate-50"><td className="px-3 py-3"><button type="button" onClick={()=>void openLearnerProfile(student)} className="text-left font-bold text-blue-700 underline-offset-4 hover:underline">{student.person?[student.person.first_name,student.person.other_names,student.person.last_name].filter(Boolean).join(' '):'Learner'}<span className="ml-1 text-[10px] font-semibold text-slate-400">View profile</span></button></td><td className="px-3 py-3 text-slate-500">{student.admission_no||student.learner_id||'—'}</td><td className="px-3 py-3 text-slate-500">{student.person?.phone||'—'}</td><td className="px-3 py-3"><select aria-label="Learner status" disabled={saving} value={student.status} onChange={e=>void updateStudentStatus(student,e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold capitalize text-slate-700">{['applicant','enrolled','transferred','completed','withdrawn'].map(status=><option key={status} value={status}>{status}</option>)}</select></td><td className="px-3 py-3 text-slate-500">{student.boarding?'Boarding':'Day'}</td></tr>)}</tbody></table></div>}
   </Panel>
  </>}

  {section==='students'&&selectedLearner&&<div className="fixed inset-0 z-[80] overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label="Learner profile">
   <div className="mx-auto my-4 max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl sm:my-8">
    <div className="flex flex-wrap items-start justify-between gap-4 p-5 text-white sm:p-7" style={{background:primaryColor}}>
     <div className="flex items-center gap-4">{selectedLearner.passport_photo_url?<img src={selectedLearner.passport_photo_url} alt="Learner passport" className="h-20 w-20 rounded-xl border-2 border-white/60 object-cover"/>:<div className="grid h-20 w-20 place-items-center rounded-xl border border-white/40 text-xs">No photo</div>}<div><p className="text-xs font-bold uppercase tracking-widest text-white/75">Learner profile</p><h2 className="mt-1 text-2xl font-black">{selectedLearner.person?[selectedLearner.person.first_name,selectedLearner.person.other_names,selectedLearner.person.last_name].filter(Boolean).join(' '):'Learner'}</h2><p className="mt-1 text-sm text-white/80">{selectedLearner.admission_no||selectedLearner.learner_id||'Admission number not assigned'} · {selectedLearner.status.replaceAll('_',' ')}</p></div></div>
     <button type="button" onClick={()=>{setSelectedLearner(null);setLearnerProfile(null)}} className="rounded-xl border border-white/30 px-3 py-2 text-sm font-bold hover:bg-white/10">Close</button>
    </div>
    <div className="space-y-5 p-4 sm:p-6">
     {profileError&&<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{profileError}</div>}
     {profileLoading?<div className="grid min-h-40 place-items-center text-sm text-slate-500"><Loader2 className="animate-spin" size={24}/>Loading learner records…</div>:learnerProfile&&<>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
       {[['Date of birth',date(selectedLearner.person?.date_of_birth||null)],['Sex',selectedLearner.person?.sex||'—'],['Learner phone',selectedLearner.person?.phone||'—'],['Email',selectedLearner.person?.email||'—']].map(([label,value])=><div key={label} className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-bold text-slate-800">{value}</p></div>)}
      </div>
      <Panel title="Enrolment history" detail="Admission and class placement history across academic years.">
       {learnerProfile.enrolments.length?<div className="overflow-x-auto"><table className="w-full min-w-[580px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-400"><th className="px-3 py-2">Enrolment date</th><th className="px-3 py-2">Academic year</th><th className="px-3 py-2">Class</th><th className="px-3 py-2">Term</th><th className="px-3 py-2">Roll no.</th><th className="px-3 py-2">Status</th></tr></thead><tbody>{learnerProfile.enrolments.map(item=><tr key={item.id} className="border-b border-slate-50"><td className="px-3 py-3">{date(item.enrolled_on)}</td><td className="px-3 py-3">{item.academic_year}</td><td className="px-3 py-3">{item.class_name}</td><td className="px-3 py-3">{item.term_label||'—'}</td><td className="px-3 py-3">{item.roll_number||'—'}</td><td className="px-3 py-3 capitalize">{item.status}</td></tr>)}</tbody></table></div>:<Empty title="No enrolment history" detail="The learner has not yet been enrolled into a class and academic year."/>}
      </Panel>
      <Panel title="Parents & guardians" detail="Contact details and communication responsibilities recorded by the school.">
       {learnerProfile.guardians.length?<div className="grid gap-3 md:grid-cols-2">{learnerProfile.guardians.map(item=><div key={item.id} className="rounded-2xl border border-slate-100 p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-extrabold text-slate-900">{item.name}</h3><p className="mt-1 text-xs capitalize text-slate-500">{item.relationship.replaceAll('_',' ')}</p></div>{item.primary_sms&&<span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">Primary contact</span>}</div><p className="mt-3 text-sm text-slate-700">{item.phone||'No phone recorded'}</p><p className="mt-1 break-all text-xs text-slate-500">{item.email||'No email recorded'}</p>{canManageTerms&&(item.email?<div className="mt-3 space-y-2"><label className="block text-[11px] font-semibold text-slate-600">Assign parent login password<input type="password" minLength={8} autoComplete="new-password" value={guardianPasswords[item.id]||''} onChange={e=>setGuardianPasswords(values=>({...values,[item.id]:e.target.value}))} placeholder="At least 8 characters" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-400"/></label><button type="button" disabled={guardianInviteBusy===item.id||!(guardianPasswords[item.id]||'').trim()} onClick={()=>void createGuardianAccount(item)} className="rounded-xl border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50">{guardianInviteBusy===item.id?'Creating account…':'Create / set parent login'}</button><p className="text-[10px] leading-4 text-slate-400">Creates the parent login directly. No email invitation or mailbox is required. Keep the assigned password private and give it securely to the parent.</p></div>:<p className="mt-3 text-[10px] text-amber-700">Add a parent email/username before creating portal access.</p>)}<div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold text-slate-500">{item.pays_fees&&<span className="rounded-lg bg-slate-50 px-2 py-1">Fee payer</span>}{item.primary_sms&&<span className="rounded-lg bg-slate-50 px-2 py-1">SMS recipient</span>}</div></div>)}</div>:<Empty title="No parent or guardian contacts" detail="Guardian records can be added through learner admission and registration."/>}
      </Panel>
      <Panel title="Term-by-term report summaries" detail="Subject totals are calculated from recorded marks. Overall average is total score divided by total possible marks, not a separately configured grading policy.">
       {learnerProfile.reports.length?<div className="space-y-4">{learnerProfile.reports.map(report=><div key={report.key} className="overflow-hidden rounded-2xl border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4"><div><h3 className="font-extrabold text-slate-900">{report.year} · {report.term}</h3><p className="mt-1 text-xs text-slate-500">{report.assessment_count} assessment marks recorded</p></div><div className="text-right"><p className="text-xs font-bold text-slate-500">Overall average</p><p className="text-2xl font-black" style={{color:primaryColor}}>{report.assessment_count?report.average.toFixed(1)+'%':'—'}</p><p className="text-xs text-slate-500">{report.assessment_count?report.total_score.toFixed(1)+' / '+report.total_max.toFixed(1):'No marks recorded yet'}</p></div></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-400"><th className="px-3 py-2">Subject</th><th className="px-3 py-2">Total score</th><th className="px-3 py-2">Percentage</th><th className="px-3 py-2">Teacher comments</th></tr></thead><tbody>{[...report.subjects].sort((a,b)=>{const order=['English','Mathematics','Literacy 1','Literacy 2','Religious Education (R.E.)','Integrated Science','Social Studies (SST)'];const ai=order.indexOf(a.subject),bi=order.indexOf(b.subject);return (ai<0?999:ai)-(bi<0?999:bi)||a.subject.localeCompare(b.subject)}).map(subject=><tr key={subject.subject} className="border-b border-slate-50"><td className="px-3 py-3 font-semibold">{subject.subject}</td><td className="px-3 py-3">{subject.score.toFixed(1)} / {subject.max_score.toFixed(1)}</td><td className="px-3 py-3 font-bold">{subject.percentage.toFixed(1)}%</td><td className="px-3 py-3 text-slate-500">{subject.remarks.length?subject.remarks.join('; '):'—'}</td></tr>)}</tbody></table></div>
       </div>)}</div>:<Empty title="No academic terms available" detail="Set up the academic year and its three terms to display the learner's report periods."/>}
      </Panel>
      <Panel title="Official report cards" detail="Published report cards issued by the school for this learner."><div className="space-y-2">{learnerProfile.issuedReports.length?learnerProfile.issuedReports.map(report=><div key={report.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"><div><p className="text-sm font-bold">{report.year} · {report.term}</p><p className="mt-1 text-xs text-slate-500">{report.report_number} · {report.published_at?date(report.published_at.slice(0,10)):'Published'}</p><p className="mt-1 text-xs font-semibold">{report.overall_percentage===null?'—':Number(report.overall_percentage).toFixed(1)+'%'} · {report.overall_grade||'No grade'}</p>{report.learner_snapshot?.promotion_decision?.recommendation&&<p className="mt-1 text-xs font-bold text-emerald-700">End-of-year: {report.learner_snapshot.promotion_decision.recommendation}{report.learner_snapshot.promotion_decision.next_class?' · '+report.learner_snapshot.promotion_decision.next_class:''}</p>}</div><a href={'/reports/verify/'+report.qr_token} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-blue-700">Verify report</a></div>):<Empty title="No official reports issued" detail="Published report cards will appear here after they are issued from the class reports register."/>}</div></Panel>
      <Panel title="Assessment history" detail="Individual assessment marks used to calculate term summaries.">
       {learnerProfile.marks.length?<div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-400"><th className="px-3 py-2">Assessment</th><th className="px-3 py-2">Subject</th><th className="px-3 py-2">Year / term</th><th className="px-3 py-2">Score</th><th className="px-3 py-2">Percentage</th></tr></thead><tbody>{learnerProfile.marks.map(item=><tr key={item.id} className="border-b border-slate-50"><td className="px-3 py-3">{cleanAssessmentTitle(item.title)}</td><td className="px-3 py-3">{item.subject}</td><td className="px-3 py-3">{item.year} · {item.term}</td><td className="px-3 py-3 font-bold">{item.score} / {item.max_score}</td><td className="px-3 py-3">{item.max_score?Math.round(item.score/item.max_score*100)+'%':'—'}</td></tr>)}</tbody></table></div>:<Empty title="No examination results yet" detail="Assessment marks will appear here as teachers enter results."/>}
      </Panel>
      <Panel title="Learner development observations" detail="Continuous competency observations recorded by teachers.">
       {learnerProfile.observations.length?<div className="space-y-2">{learnerProfile.observations.map(item=><div key={item.id} className="rounded-xl bg-slate-50 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{item.competency}</strong><span className="text-xs capitalize text-slate-500">{item.progress_level.replaceAll('_',' ')} · {date(item.observed_on)}</span></div>{cleanReportObservation(item.observation)&&<p className="mt-1 text-sm text-slate-600">{cleanReportObservation(item.observation)}</p>}</div>)}</div>:<Empty title="No development observations" detail="Teacher observations will appear here when recorded for this learner."/>}
      </Panel>
     </>}
    </div>
   </div>
  </div>}
  {section==='staff'&&!loading&&<>
   <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Staff accounts</p><p className="mt-2 text-2xl font-black">{staff.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Active access</p><p className="mt-2 text-2xl font-black">{staff.filter(item=>item.active).length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Suspended</p><p className="mt-2 text-2xl font-black">{staff.filter(item=>!item.active).length}</p></div></div>
   <Panel title="Assign a staff role" detail="The staff member must already have registered a Grobaltech school account with this email.">
    <form onSubmit={assignStaff} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]"><Field label="Staff email"><input required type="email" value={staffForm.email} onChange={e=>setStaffForm(v=>({...v,email:e.target.value}))} className={inputClass} placeholder="person@example.com"/></Field><Field label="School role"><select value={staffForm.role} onChange={e=>setStaffForm(v=>({...v,role:e.target.value}))} className={inputClass}>{roleOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field><div className="flex items-end"><button disabled={saving} className={buttonClass}><Plus size={16}/> Assign role</button></div></form>
   </Panel>
   <Panel title="School staff directory" detail="Manage role assignments and active access.">
    <div className="mb-4 max-w-md"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search staff…" className={inputClass+' pl-10'}/></div></div>
    {filteredStaff.length===0?<Empty title="No staff accounts yet" detail="Assign an existing registered account to begin building the directory."/>:<div className="space-y-2">{filteredStaff.map(member=><div key={member.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-4"><div className="min-w-0"><p className="truncate font-bold text-slate-800">{member.full_name||member.email}</p><p className="mt-1 truncate text-xs text-slate-500">{member.email}</p><p className="mt-1 text-xs font-bold capitalize" style={{color:primaryColor}}>{member.role.replaceAll('_',' ')}</p></div><div className="flex items-center gap-2"><span className={'rounded-full px-2.5 py-1 text-[10px] font-bold '+(member.active?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500')}>{member.active?'Active':'Suspended'}</span><button disabled={saving} onClick={()=>void setMemberActive(member,!member.active)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">{member.active?'Suspend':'Restore'}</button></div></div>)}</div>}
   </Panel>
   <SchoolStaffCompensation schoolId={schoolId} primaryColor={primaryColor} staff={staff} mode="appointments" />
  </>}

  {section==='academics'&&!loading&&<>
   <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Classes</p><p className="mt-2 text-2xl font-black">{classes.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Academic years</p><p className="mt-2 text-2xl font-black">{years.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Terms</p><p className="mt-2 text-2xl font-black">{terms.length}</p></div></div>
   <div className="grid gap-5 xl:grid-cols-2">
    <Panel title="School education structure" detail="Choose the sections your school offers. Grobaltech automatically creates the standard classes and connects the appropriate curriculum. Existing sections and classes are retained.">
     <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-blue-700">School category selected during registration</p>
      <p className="mt-2 text-base font-extrabold text-slate-900">{schoolCategory==='secondary'?'O-Level & A-Level':schoolCategory==='nursery_primary'?'Nursery & Primary':'Existing education sections'}</p>
      <p className="mt-1 text-xs leading-5 text-slate-600">{selectedCycles.includes('o_level')?'Senior 1–4 and Senior 5–6 will be generated from this category.':'Baby, Middle, Top and Primary 1–7 will be generated from this category.'} The category is set once during registration and is not selected again here.</p>
     </div>
     {selectedCycles.some(code=>code==='o_level'||code==='a_level')&&<div className="mt-5"><h3 className="mb-2 text-sm font-bold text-slate-800">Subjects offered by this school</h3><p className="mb-3 text-xs text-slate-500">Select the subjects available at your school. CRE and IRE are separate options. Compulsory curriculum requirements remain identified centrally.</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{catalogueSubjects.filter(subject=>subject.category!=='primary'&&(selectedCycles.includes('a_level')||!['a_level','subsidiary'].includes(subject.category))).map(subject=><label key={subject.id} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm"><input type="checkbox" checked={selectedSubjects.includes(subject.code)} onChange={e=>setSelectedSubjects(current=>e.target.checked?[...current,subject.code]:current.filter(code=>code!==subject.code))} className="h-4 w-4 accent-blue-600"/><span>{subject.name}</span></label>)}</div></div>}
     {selectedCycles.includes('primary')&&<div className="mt-5 space-y-4"><div><h3 className="text-sm font-bold text-slate-800">Primary subject structure</h3><p className="mt-1 text-xs text-slate-500">Subjects are assigned by primary class band and apply only to this school.</p></div>{([{key:'p1_p3',title:'Primary 1 to Primary 3',codes:['PENG','MATH','LIT1','LIT2','RE']},{key:'p4_p7',title:'Primary 4 to Primary 7',codes:['PENG','MATH','SCI','SST']}] as const).map(group=><div key={group.key} className="rounded-2xl border border-slate-200 p-4"><h4 className="mb-3 text-sm font-extrabold">{group.title}</h4><div className="grid gap-2 sm:grid-cols-2">{group.codes.map(code=>{const subject=catalogueSubjects.find(x=>x.code===code);if(!subject)return null;return <label key={code} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm"><input type="checkbox" checked={primarySubjectPolicy[group.key].includes(code)} onChange={e=>setPrimarySubjectPolicy(old=>({...old,[group.key]:e.target.checked?[...old[group.key],code]:old[group.key].filter(x=>x!==code)}))} className="h-4 w-4 accent-blue-600"/><span>{subject.name}</span></label>})}</div></div>)}</div>}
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
    <Panel title="Create academic year" detail="New academic years start closed. Open a year when the school is ready to accept admissions, even before Term 1 begins."><form onSubmit={addYear} className="grid gap-3 sm:grid-cols-2"><Field label="Year label"><input required value={yearForm.name} onChange={e=>setYearForm(v=>({...v,name:e.target.value}))} placeholder="2027" className={inputClass}/></Field><Field label="Starts on"><input required type="date" value={yearForm.starts_on} onChange={e=>setYearForm(v=>({...v,starts_on:e.target.value}))} className={inputClass}/></Field><Field label="Ends on"><input required type="date" value={yearForm.ends_on} onChange={e=>setYearForm(v=>({...v,ends_on:e.target.value}))} className={inputClass}/></Field><button disabled={saving} className={buttonClass}><CalendarDays size={16}/> Save academic year</button></form></Panel>
    <Panel title="Create a term" detail="Connect each term to an academic year."><form onSubmit={addTerm} className="grid gap-3 sm:grid-cols-2"><Field label="Academic year"><select required value={termForm.academic_year_id} onChange={e=>setTermForm(v=>({...v,academic_year_id:e.target.value}))} className={inputClass}><option value="">Select year</option>{years.map(year=><option key={year.id} value={year.id}>{year.name}</option>)}</select></Field><Field label="Term number"><select value={termForm.number} onChange={e=>setTermForm(v=>({...v,number:e.target.value}))} className={inputClass}><option value="1">Term 1</option><option value="2">Term 2</option><option value="3">Term 3</option></select></Field><Field label="Starts on"><input required type="date" value={termForm.starts_on} onChange={e=>setTermForm(v=>({...v,starts_on:e.target.value}))} className={inputClass}/></Field><Field label="Ends on"><input required type="date" value={termForm.ends_on} onChange={e=>setTermForm(v=>({...v,ends_on:e.target.value}))} className={inputClass}/></Field><button disabled={saving||!years.length} className={buttonClass}><Plus size={16}/> Add term</button></form></Panel>
    <Panel title="Configured classes" detail="Automatically generated classes available to admissions and enrolment.">{classes.length?<div className="space-y-2">{classes.map(item=><div key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><strong className="text-sm text-slate-800">{item.name}</strong><span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-500">{item.level_code}</span></div>)}</div>:<Empty title="No classes configured" detail="Select the education sections above to generate the standard classes."/>}</Panel>
    <Panel title="Academic calendar" detail="The academic-year dates mark when staff begin and finish the school year. Open the year for staff operations and admissions; student attendance and teaching follow the separate term dates. Term status never determines academic-year status.">{years.length?<div className="space-y-3">{years.map(year=><div key={year.id} className="rounded-xl bg-slate-50 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><strong className="text-sm">{year.name}</strong><span className="ml-2 rounded-full bg-white px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-slate-600">{year.status}</span><p className="mt-1 text-xs text-slate-500">{date(year.starts_on)} – {date(year.ends_on)}</p></div>{canManageTerms&&<button type="button" disabled={saving} onClick={()=>void setAcademicYearStatus(year)} className={"rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50 "+(year.status==="open"?"border-amber-200 text-amber-800 hover:bg-amber-50":"border-emerald-200 text-emerald-800 hover:bg-emerald-50")}>{year.status==="open"?"Close academic year":"Open academic year"}</button>}</div><div className="mt-2 flex flex-wrap gap-2">{terms.filter(term=>term.academic_year_id===year.id).map(term=><div key={term.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-white px-2.5 py-1.5"><span className="text-xs font-semibold text-slate-600">Term {term.number}: {date(term.starts_on)} – {date(term.ends_on)}</span><span className={'rounded-full px-2 py-0.5 text-[10px] font-extrabold '+(term.status==='closed'?'bg-slate-200 text-slate-700':'bg-emerald-50 text-emerald-700')}>{term.status==='closed'?'Locked':'Open'}</span>{term.status==='open'&&canManageTerms&&<button type="button" disabled={saving} onClick={()=>void closeTerm(term)} className="rounded-lg border border-amber-200 px-2 py-1 text-[10px] font-bold text-amber-800 hover:bg-amber-50 disabled:opacity-50">Close & lock term</button>}</div>)}</div></div>)}</div>:<Empty title="No academic years configured" detail="Create the first academic year above."/>}</Panel>
   </div>
  </>}

  {section==='finance'&&!loading&&<>
   <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">
    <button type="button" onClick={()=>setFinanceTab('fees')} className={'rounded-xl px-4 py-2.5 text-sm font-bold transition '+(financeTab==='fees'?'bg-slate-900 text-white':'text-slate-600 hover:bg-slate-50')}>Fees & collections</button>
    <button type="button" onClick={()=>setFinanceTab('expenses')} className={'rounded-xl px-4 py-2.5 text-sm font-bold transition '+(financeTab==='expenses'?'bg-slate-900 text-white':'text-slate-600 hover:bg-slate-50')}>Expenses</button>
    <button type="button" onClick={()=>setFinanceTab('payroll')} className={'rounded-xl px-4 py-2.5 text-sm font-bold transition '+(financeTab==='payroll'?'bg-slate-900 text-white':'text-slate-600 hover:bg-slate-50')}>Staff payroll</button>
   </div>
   {financeTab==='fees'&&<>
   <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Fee schedules</p><p className="mt-2 text-2xl font-black">{feeItems.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Recent receipts loaded</p><p className="mt-2 text-2xl font-black">{payments.length}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Recent collections by currency</p><div className="mt-2 flex flex-wrap gap-2">{Object.entries(totalByCurrency).length?Object.entries(totalByCurrency).map(([currency,total])=><span key={currency} className="text-lg font-black">{money(total,currency)}</span>):<span className="text-sm text-slate-400">No receipts yet</span>}</div></div></div>
   <Panel title="Enrolment coverage" detail="Only active enrolments in the selected term receive bills. Registered learners without a term enrolment are not billed."><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold text-slate-500">Registered learners</p><p className="mt-1 text-xl font-black">{enrolledLearners.length}</p><p className="mt-1 text-xs text-slate-500">{registeredBoarders} boarders ({enrolledLearners.length?Math.round(registeredBoarders/enrolledLearners.length*100):0}%) · {registeredDayScholars} day scholars ({enrolledLearners.length?Math.round(registeredDayScholars/enrolledLearners.length*100):0}%)</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-bold text-slate-500">Active in selected term</p><p className="mt-1 text-xl font-black">{termEnrolments.length}</p><p className="mt-1 text-xs text-slate-500">{termEnrolments.filter(item=>item.boarding).length} boarders · {termEnrolments.filter(item=>!item.boarding).length} day scholars</p></div></div>{unassignedTermLearners>0&&<p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">{unassignedTermLearners} registered learners do not have an active enrolment in this term. They will not receive a bill until their enrolment is corrected.</p>}</Panel>
   <Panel title="Generate term assessments" detail="Create individual student bills from active class enrolments, the fee schedule, and each learner's boarding status. Existing bills are not duplicated."><div className="flex flex-wrap items-end gap-3"><Field label="Academic term"><select value={selectedFeeTerm} onChange={e=>{const termId=e.target.value;setSelectedFeeTerm(termId);void loadTermEnrolments(termId,students);void loadSchoolFeeTermData(schoolId,termId).then(data=>{setAssessments(data.assessments);setTermPaymentTotals(data.termPaymentTotals)}).catch(err=>setError(err instanceof Error?err.message:'Unable to load fee records for this term.'))}} className={inputClass}><option value="">Select term</option>{terms.map(t=><option key={t.id} value={t.id}>{years.find(y=>y.id===t.academic_year_id)?.name||"Academic year"} · Term {t.number}</option>)}</select></Field><button type="button" disabled={saving||!selectedFeeTerm||!feeItems.length} onClick={()=>void generateAssessments()} className={buttonClass}>Generate student bills</button></div><p className="mt-3 text-xs text-slate-500">{assessments.filter(a=>a.term_id===selectedFeeTerm).length} existing assessments for this term. Billing uses the configured boarder/day fee category and class assignment.</p></Panel>
   <div className="grid gap-5 xl:grid-cols-2">
    <Panel title="Create a fee item" detail="Set a fee for the whole school or target a class and academic year."><form onSubmit={addFeeItem} className="grid gap-3 sm:grid-cols-2"><Field label="Fee description"><input required value={feeForm.name} onChange={e=>setFeeForm(v=>({...v,name:e.target.value}))} placeholder="Tuition – Term 1" className={inputClass}/></Field><Field label="Amount"><input required min="1" type="number" value={feeForm.amount} onChange={e=>setFeeForm(v=>({...v,amount:e.target.value}))} className={inputClass}/></Field><Field label="Currency"><select value={feeForm.currency_code} onChange={e=>setFeeForm(v=>({...v,currency_code:e.target.value}))} className={inputClass}><option>UGX</option><option>USD</option><option>KES</option><option>RWF</option><option>TZS</option></select></Field><Field label="Academic year"><select value={feeForm.academic_year_id} onChange={e=>setFeeForm(v=>({...v,academic_year_id:e.target.value}))} className={inputClass}><option value="">All years</option>{years.map(year=><option key={year.id} value={year.id}>{year.name}</option>)}</select></Field><Field label="Class (optional)"><select value={feeForm.class_id} onChange={e=>setFeeForm(v=>({...v,class_id:e.target.value}))} className={inputClass}><option value="">All classes</option>{classes.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Due date"><input type="date" value={feeForm.due_date} onChange={e=>setFeeForm(v=>({...v,due_date:e.target.value}))} className={inputClass}/></Field><Field label="Applies to"><select value={feeForm.student_category} onChange={e=>setFeeForm(v=>({...v,student_category:e.target.value as 'all'|'boarder'|'day'}))} className={inputClass}><option value="all">All learners</option><option value="boarder">Boarders only</option><option value="day">Day scholars only</option></select></Field><button disabled={saving} className={buttonClass}><Plus size={16}/> Save fee item</button></form></Panel>
    <Panel title="Record a school payment" detail="Capture a receipt against one specific term assessment. Payments cannot be shifted between terms or exceed the bill balance."><form onSubmit={recordPayment} className="grid gap-3 sm:grid-cols-2"><Field label="Outstanding student bill"><select required value={paymentForm.assessment_id} onChange={e=>setPaymentForm(v=>({...v,assessment_id:e.target.value,amount:''}))} className={inputClass}><option value="">Select learner and term bill</option>{outstandingAssessments.map(item=>{const term=terms.find(t=>t.id===item.term_id);const year=years.find(y=>y.id===term?.academic_year_id);const balance=Math.max(0,Number(item.amount)-(paidByAssessment[item.id]||0));return <option key={item.id} value={item.id}>{studentName(item.student_id)} · {year?.name||'Year'} T{term?.number||'—'} · {feeItems.find(f=>f.id===item.fee_item_id)?.name||'Fee'} · {money(balance,item.currency_code)} due</option>})}</select></Field><Field label="Amount received"><input required min="0.01" max={selectedAssessmentBalance||undefined} step="0.01" type="number" value={paymentForm.amount} onChange={e=>setPaymentForm(v=>({...v,amount:e.target.value}))} className={inputClass}/></Field><Field label="Currency"><input readOnly value={selectedAssessment?.currency_code||'Select a bill'} className={inputClass}/></Field><Field label="Payment date"><input required type="date" value={paymentForm.paid_on} onChange={e=>setPaymentForm(v=>({...v,paid_on:e.target.value}))} className={inputClass}/></Field><Field label="Method"><select value={paymentForm.payment_method} onChange={e=>setPaymentForm(v=>({...v,payment_method:e.target.value}))} className={inputClass}><option value="cash">Cash</option><option value="mobile_money">Mobile money</option><option value="bank">Bank</option><option value="card">Card</option><option value="other">Other</option></select></Field><Field label="Reference / voucher"><input value={paymentForm.reference} onChange={e=>setPaymentForm(v=>({...v,reference:e.target.value}))} className={inputClass}/></Field><div className="flex items-end"><button disabled={saving||!selectedAssessment} className={buttonClass}><CircleDollarSign size={16}/> Record allocated payment</button></div></form>{!outstandingAssessments.length&&<p className="mt-3 text-xs text-amber-700">Generate term assessments before recording fee payments.</p>}{selectedAssessment&&<p className="mt-3 text-xs font-semibold text-slate-600">Outstanding balance: {money(selectedAssessmentBalance,selectedAssessment.currency_code)}</p>}</Panel>
    <Panel title="Fee schedule" detail="Configured fees for this school.">{feeItems.length?<div className="space-y-2">{feeItems.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"><div><strong className="text-sm text-slate-800">{item.name}</strong><p className="mt-1 text-xs text-slate-500">{item.due_date?'Due '+date(item.due_date):'No due date'} · {(item as any).student_category||'all learners'} · {item.active?'Active':'Inactive'}</p></div><strong className="text-sm" style={{color:primaryColor}}>{money(Number(item.amount),item.currency_code)}</strong></div>)}</div>:<Empty title="No fees configured" detail="Create the first fee item above."/>}</Panel>
    <Panel title="Student fee accounts" detail="Individual term bills with paid amounts and outstanding balances.">
     {assessments.filter(a=>!selectedFeeTerm||a.term_id===selectedFeeTerm).length?<div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b border-slate-200 text-xs uppercase text-slate-500"><th className="px-2 py-3">Learner</th><th className="px-2 py-3">Period</th><th className="px-2 py-3">Fee item</th><th className="px-2 py-3 text-right">Assessed</th><th className="px-2 py-3 text-right">Paid</th><th className="px-2 py-3 text-right">Balance</th></tr></thead><tbody>{assessments.filter(a=>!selectedFeeTerm||a.term_id===selectedFeeTerm).map(a=>{const paid=paidByAssessment[a.id]||0;const balance=Math.max(0,Number(a.amount)-paid);return <tr key={a.id} className="border-b border-slate-100"><td className="px-2 py-3 font-semibold">{studentName(a.student_id)}</td><td className="px-2 py-3">{years.find(y=>y.id===terms.find(t=>t.id===a.term_id)?.academic_year_id)?.name||'—'} · T{terms.find(t=>t.id===a.term_id)?.number||'—'}</td><td className="px-2 py-3">{feeItems.find(f=>f.id===a.fee_item_id)?.name||'Fee item'}</td><td className="px-2 py-3 text-right">{money(Number(a.amount),a.currency_code)}</td><td className="px-2 py-3 text-right">{money(paid,a.currency_code)}</td><td className="px-2 py-3 text-right font-extrabold">{money(balance,a.currency_code)}</td></tr>})}</tbody></table></div>:<Empty title="No student bills generated" detail="Configure fee items and generate assessments for an academic term to see individual balances."/>}
    </Panel>
    <Panel title="Recent receipts" detail="The 20 most recent school fee receipts. This list shows the 20 most recent receipts. Use the selected term account register to review billed balances.">{payments.length?<div className="space-y-2">{payments.slice(0,20).map(payment=><div key={payment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"><div><strong className="text-sm text-slate-800">{studentName(payment.student_id)}</strong><p className="mt-1 text-xs text-slate-500">Receipt {payment.receipt_no} · {date(payment.paid_on)} · {payment.payment_method.replaceAll('_',' ')}{payment.reference?' · '+payment.reference:''}</p></div><strong className="text-sm" style={{color:primaryColor}}>{money(Number(payment.amount),payment.currency_code)}</strong></div>)}</div>:<Empty title="No payments recorded" detail="Receipts will appear here after the bursar records a payment."/>}</Panel>
   </div>
   </>}
   {financeTab==='expenses'&&<>
    <div className="grid gap-4 sm:grid-cols-3">
     <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Expenses on this page</p><p className="mt-2 text-2xl font-black">{expenses.length}</p></div>
     <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Recent expenses by currency</p><div className="mt-2 flex flex-wrap gap-2">{Object.entries(expenses.reduce<Record<string,number>>((totals,item)=>{totals[item.currency_code]=(totals[item.currency_code]||0)+Number(item.amount);return totals},{})).map(([currency,total])=><span key={currency} className="text-lg font-black">{money(total,currency)}</span>)}</div></div>
     <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">Recurring expenses on this page</p><p className="mt-2 text-2xl font-black">{expenses.filter(item=>item.is_recurring).length}</p></div>
    </div>
    <Panel title="Record an expense" detail="Record feeding, transport, utilities and other operating costs. Salary payments made through payroll are added automatically, so do not enter them twice.">
     <form onSubmit={recordExpense} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="Expense date"><input required type="date" value={expenseForm.expense_date} onChange={e=>setExpenseForm(v=>({...v,expense_date:e.target.value}))} className={inputClass}/></Field>
      <Field label="Category"><select value={expenseForm.category} onChange={e=>setExpenseForm(v=>({...v,category:e.target.value}))} className={inputClass}>{expenseCategories.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field>
      <Field label="Description"><input required minLength={2} maxLength={240} value={expenseForm.description} onChange={e=>setExpenseForm(v=>({...v,description:e.target.value}))} placeholder="e.g. October staff salaries" className={inputClass}/></Field>
      <Field label="Amount"><input required min="1" step="0.01" type="number" value={expenseForm.amount} onChange={e=>setExpenseForm(v=>({...v,amount:e.target.value}))} className={inputClass}/></Field>
      <Field label="Currency"><select value={expenseForm.currency_code} onChange={e=>setExpenseForm(v=>({...v,currency_code:e.target.value}))} className={inputClass}><option>UGX</option><option>USD</option><option>KES</option><option>RWF</option><option>TZS</option></select></Field>
      <Field label="Paid to / supplier"><input value={expenseForm.payee} onChange={e=>setExpenseForm(v=>({...v,payee:e.target.value}))} placeholder="Staff member or supplier" className={inputClass}/></Field>
      <Field label="Payment method"><select value={expenseForm.payment_method} onChange={e=>setExpenseForm(v=>({...v,payment_method:e.target.value}))} className={inputClass}><option value="cash">Cash</option><option value="mobile_money">Mobile money</option><option value="bank">Bank transfer</option><option value="cheque">Cheque</option><option value="card">Card</option><option value="other">Other</option></select></Field>
      <Field label="Reference / voucher number"><input value={expenseForm.reference} onChange={e=>setExpenseForm(v=>({...v,reference:e.target.value}))} className={inputClass}/></Field>
      <Field label="Period / month covered"><input value={expenseForm.period_label} onChange={e=>setExpenseForm(v=>({...v,period_label:e.target.value}))} placeholder="e.g. November 2026" className={inputClass}/></Field>
      <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700"><input type="checkbox" checked={expenseForm.is_recurring} onChange={e=>setExpenseForm(v=>({...v,is_recurring:e.target.checked}))} className="h-4 w-4"/> Recurring expense</label>
      <Field label="Notes"><input value={expenseForm.notes} onChange={e=>setExpenseForm(v=>({...v,notes:e.target.value}))} placeholder="Optional details" className={inputClass}/></Field>
      <div className="flex items-end"><button disabled={saving} className={buttonClass}><Plus size={16}/> Record expense</button></div>
     </form>
    </Panel>
    <Panel title="Expense history" detail="Complete expense history, newest records first.">
     {expenses.length?<div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><th className="px-3 py-3">Date</th><th className="px-3 py-3">Category / description</th><th className="px-3 py-3">Payee</th><th className="px-3 py-3">Payment</th><th className="px-3 py-3 text-right">Amount</th></tr></thead><tbody>{expenses.map(item=><tr key={item.id} className="border-b border-slate-100"><td className="px-3 py-3 whitespace-nowrap">{date(item.expense_date)}</td><td className="px-3 py-3"><p className="font-bold text-slate-800">{expenseCategories.find(([value])=>value===item.category)?.[1]||item.category}</p><p className="mt-1 text-xs text-slate-500">{item.description}{item.period_label?' · '+item.period_label:''}{item.is_recurring?' · Recurring':''}</p></td><td className="px-3 py-3">{item.payee||'—'}</td><td className="px-3 py-3 capitalize">{item.payment_method.replaceAll('_',' ')}{visibleReference(item.reference)?' · '+visibleReference(item.reference):''}</td><td className="px-3 py-3 text-right font-extrabold whitespace-nowrap">{money(Number(item.amount),item.currency_code)}</td></tr>)}</tbody></table></div>:<Empty title="No expenses recorded" detail="Record the school's first expense above to start its expense history."/>}
     {hasMoreExpenses&&<div className="mt-4 flex justify-center"><button type="button" disabled={loadingMoreExpenses} onClick={()=>void loadMoreExpenses()} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-50">{loadingMoreExpenses?'Loading older expenses…':'Load older expenses'}</button></div>}
    </Panel>
   </>}
   {financeTab==='payroll'&&<SchoolStaffCompensation schoolId={schoolId} primaryColor={primaryColor} staff={staff} mode="payroll" onChange={load} />}
  </>}
 </div>
}
