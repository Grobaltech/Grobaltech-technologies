import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'
import StudentAIChat from '../ai/StudentAIChat'
import LearnerAdmissions from '../admissions/LearnerAdmissions'
import { ArrowLeft, BookOpen, CalendarDays, GraduationCap, LogOut, ShieldCheck, Users } from 'lucide-react'

type Student={id:string;school_id:string;person_id:string;admission_no:string|null;learner_id:string|null;boarding:boolean;isOwnAccount:boolean;name:string;schoolName:string;schoolSlug:string;schoolAddress:string|null;schoolDistrict:string|null;schoolCountry:string|null;schoolPhone:string|null;schoolEmail:string|null}
type SubjectOption={id:string;name:string;code:string}
type SubjectSelection={schoolId:string;academicYearId:string;academicYearName:string;selectionStartLevel:string;opensOn:string|null;closesOn:string|null;selectionOpen:boolean;alreadySubmitted:boolean;eligible:boolean;reason:string|null;subjects:SubjectOption[];selectedSubjectIds:string[]}
type Enrolment={student_id:string;roll_number:string|null;status:string;class_id:string;academic_year_id:string;term_id:string|null;enrolled_on:string;className:string;levelCode:string;yearName:string;termName:string}
type Mark={id:string;student_id:string;score:number;remarks:string|null;assessment_id:string;title:string;type:string;date:string|null;maxScore:number}
type Observation={id:string;student_id:string;competency:string;observation:string;progress_level:string;observed_on:string}

export type LearnerPortalAudience = 'student' | 'parent' | 'auto'

export default function SchoolPortal({ audience = 'auto', schoolSlug }: { audience?: LearnerPortalAudience; schoolSlug?: string }){
 const navigate=useNavigate()
 const [params]=useSearchParams()
 const legacySchoolId=params.get('schoolId')||''
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [userEmail,setUserEmail]=useState('')
 const [isParent,setIsParent]=useState(false)
 const [students,setStudents]=useState<Student[]>([])
 const [enrolments,setEnrolments]=useState<Enrolment[]>([])
 const [marks,setMarks]=useState<Mark[]>([])
 const [observations,setObservations]=useState<Observation[]>([])
 const [subjectSelections,setSubjectSelections]=useState<Record<string,SubjectSelection>>({})
 const [selectionSaving,setSelectionSaving]=useState<string|null>(null)
 const [selectionError,setSelectionError]=useState('')
 const [selectionNotice,setSelectionNotice]=useState('')
 useEffect(()=>{let alive=true;async function load(){
  setLoading(true);setError('');setSubjectSelections({});setSelectionError('');setSelectionNotice('')
  let schoolId=legacySchoolId
  if(schoolSlug){
   const {data:schoolRecord,error:schoolError}=await supabase.from('schools').select('id').eq('slug',schoolSlug).is('deleted_at',null).maybeSingle()
   if(schoolError||!schoolRecord){setError('This school portal address could not be verified. Please return to the school website and sign in again.');setLoading(false);return}
   schoolId=schoolRecord.id
  }
  const {data:auth}=await supabase.auth.getUser()
  if(!auth.user){navigate(schoolSlug?'/'+schoolSlug+'/login':'/schools/login',{replace:true});return}
  setUserEmail(auth.user.email||'')
  const [ownStudents,guardians]=await Promise.all([
   supabase.from('students').select('id,school_id,person_id,admission_no,learner_id,boarding,auth_user_id').eq('auth_user_id',auth.user.id),
   supabase.from('guardians').select('id,school_id,person_id').eq('auth_user_id',auth.user.id)
  ])
  if(!alive)return
  if(ownStudents.error||guardians.error){setError('We could not verify your school portal profile. Please contact the school office.');setLoading(false);return}
  const guardianRows=guardians.data||[]
  if(schoolSlug && audience === 'parent' && !guardianRows.some(g=>g.school_id===schoolId)){setError('This parent account is not linked to the selected school. Please open the portal from the correct school website.');setLoading(false);return}
  setIsParent(audience === 'parent' ? true : audience === 'student' ? false : guardianRows.length>0)
  let studentRows=(audience === 'parent' ? [] : (ownStudents.data||[])) as any[]
  if(guardianRows.length && audience !== 'student'){
   const links=await supabase.from('student_guardians').select('student_id,relationship').in('guardian_id',guardianRows.map(g=>g.id))
   if(links.error){setError('We could not load the children linked to this account.');setLoading(false);return}
   const ids=[...new Set((links.data||[]).map(x=>x.student_id))]
   if(ids.length){const children=await supabase.from('students').select('id,school_id,person_id,admission_no,learner_id,boarding,auth_user_id').in('id',ids);if(children.error){setError('We could not load linked learner records.');setLoading(false);return}studentRows=[...studentRows,...(children.data||[])]}
  }
  // A parent may have children in more than one school. The school URL provides
  // entry context, but must not hide the parent's other authorised learners.
  if(schoolId && audience !== 'parent')studentRows=studentRows.filter(s=>s.school_id===schoolId)
  const unique=[...new Map(studentRows.map(s=>[s.id,s])).values()]
  const personIds=[...new Set(unique.map(s=>s.person_id).filter(Boolean))]
  const schoolIds=[...new Set(unique.map(s=>s.school_id))]
  const [people,schools]=await Promise.all([
   personIds.length?supabase.from('persons').select('id,first_name,last_name,other_names').in('id',personIds):Promise.resolve({data:[],error:null}),
   schoolIds.length?supabase.from('schools').select('id,name,slug,address,district,country,contact_phone,contact_email').in('id',schoolIds):Promise.resolve({data:[],error:null})
  ])
  const names=new Map((people.data||[]).map((p:any)=>[p.id,[p.first_name,p.other_names,p.last_name].filter(Boolean).join(' ')]))
  const schoolNames=new Map((schools.data||[]).map((s:any)=>[s.id,s]))
  const mapped:Student[]=unique.map(s=>({...s,isOwnAccount:s.auth_user_id===auth.user.id,name:(names.get(s.person_id) as string)||'Learner',schoolName:(schoolNames.get(s.school_id) as any)?.name||'School',schoolSlug:(schoolNames.get(s.school_id) as any)?.slug||'',schoolAddress:(schoolNames.get(s.school_id) as any)?.address||null,schoolDistrict:(schoolNames.get(s.school_id) as any)?.district||null,schoolCountry:(schoolNames.get(s.school_id) as any)?.country||null,schoolPhone:(schoolNames.get(s.school_id) as any)?.contact_phone||null,schoolEmail:(schoolNames.get(s.school_id) as any)?.contact_email||null}))
  if(!alive)return
  setStudents(mapped)
  const ids=mapped.map(s=>s.id)
  if(ids.length){
   const [enr,markRows,obs]=await Promise.all([
    supabase.from('school_student_enrolments').select('student_id,roll_number,status,class_id,academic_year_id,term_id,enrolled_on').in('student_id',ids).order('enrolled_on',{ascending:false}),
    supabase.from('school_assessment_marks').select('id,student_id,score,remarks,assessment_id').in('student_id',ids).order('updated_at',{ascending:false}).limit(100),
    supabase.from('student_competency_observations').select('id,student_id,competency,observation,progress_level,observed_on').in('student_id',ids).order('observed_on',{ascending:false}).limit(100)
   ])
   const classIds=[...new Set((enr.data||[]).map(x=>x.class_id))]
   const yearIds=[...new Set((enr.data||[]).map(x=>x.academic_year_id))]
   const termIds=[...new Set((enr.data||[]).map(x=>x.term_id).filter(Boolean))]
   const assessmentIds=[...new Set((markRows.data||[]).map(x=>x.assessment_id))]
   const [classes,years,terms,assessments,allSchoolYears]=await Promise.all([
    classIds.length?supabase.from('classes').select('id,name,level_code').in('id',classIds):Promise.resolve({data:[],error:null}),
    yearIds.length?supabase.from('academic_years').select('id,name').in('id',yearIds):Promise.resolve({data:[],error:null}),
    termIds.length?supabase.from('terms').select('id,number').in('id',termIds as string[]):Promise.resolve({data:[],error:null}),
    assessmentIds.length?supabase.from('school_assessments').select('id,title,assessment_type,scheduled_on,max_score').in('id',assessmentIds):Promise.resolve({data:[],error:null}),
    schoolIds.length?supabase.from('academic_years').select('id,name,starts_on,ends_on').in('school_id',schoolIds):Promise.resolve({data:[],error:null})
   ])
   const classMap=new Map((classes.data||[]).map((x:any)=>[x.id,x.name]))
   const classLevelMap=new Map((classes.data||[]).map((x:any)=>[x.id,x.level_code]))
   const yearMap=new Map((years.data||[]).map((x:any)=>[x.id,x.name]))
   const termMap=new Map((terms.data||[]).map((x:any)=>[x.id,'Term '+x.number]))
   const assessmentMap=new Map((assessments.data||[]).map((x:any)=>[x.id,x]))
   if(!alive)return
   setEnrolments((enr.data||[]).map((x:any)=>({...x,className:(classMap.get(x.class_id) as string)||'Class pending',levelCode:(classLevelMap.get(x.class_id) as string)||'',yearName:(yearMap.get(x.academic_year_id) as string)||'Academic year',termName:(termMap.get(x.term_id) as string)||'All terms'})))
   setMarks((markRows.data||[]).map((x:any)=>{const a=assessmentMap.get(x.assessment_id) as any;return {...x,title:a?.title||'Assessment',type:a?.assessment_type||'Assessment',date:a?.scheduled_on||null,maxScore:Number(a?.max_score||0)}}))
   setObservations((obs.data||[]) as Observation[])

   const yearRows=(allSchoolYears.data||[]) as {id:string;name:string;starts_on:string;ends_on:string}[]
   const selectionPairs=mapped.filter(student=>student.isOwnAccount).flatMap(student=>{
    const history=(enr.data||[]).filter((row:any)=>row.student_id===student.id).sort((a:any,b:any)=>b.enrolled_on.localeCompare(a.enrolled_on))
    const current=history[0]
    if(!current||classLevelMap.get(current.class_id)!=='S2')return []
    const currentYear=yearRows.find(year=>year.id===current.academic_year_id)
    if(!currentYear)return []
    const targetYear=yearRows.filter(year=>year.starts_on>currentYear.starts_on).sort((a,b)=>a.starts_on.localeCompare(b.starts_on))[0]
    return targetYear?[{student,targetYear}]:[]
   })
   const selectionResults=await Promise.all(selectionPairs.map(async({student,targetYear})=>{
    const result=await supabase.rpc('get_student_o_level_subject_options',{p_school_id:student.school_id,p_academic_year_id:targetYear.id})
    if(result.error)return {studentId:student.id,selection:null,error:result.error.message}
    const value=result.data as any
    return {studentId:student.id,error:null,selection:{schoolId:student.school_id,academicYearId:targetYear.id,academicYearName:targetYear.name,selectionStartLevel:value.selection_start_level||'S3',opensOn:value.opens_on||null,closesOn:value.closes_on||null,selectionOpen:Boolean(value.selection_open),alreadySubmitted:Boolean(value.already_submitted),eligible:Boolean(value.eligible),reason:value.reason||null,subjects:(value.subjects||[]) as SubjectOption[],selectedSubjectIds:(value.selected_subject_ids||[]) as string[]}}
   }))
   setSubjectSelections(Object.fromEntries(selectionResults.filter(x=>x.selection).map(x=>[x.studentId,x.selection as SubjectSelection])))
   const selectionFailure=selectionResults.find(x=>x.error)
   if(selectionFailure)setSelectionError(selectionFailure.error||'Unable to load subject-selection options.')
  }
  setLoading(false)
 }void load();return()=>{alive=false}},[navigate,legacySchoolId,schoolSlug,audience])
 async function signOut(){await supabase.auth.signOut();navigate(schoolSlug?'/'+schoolSlug+'/login':'/',{replace:true})}
 async function submitSubjectSelection(studentId:string){
  const selection=subjectSelections[studentId]
  if(!selection)return
  if(selection.selectedSubjectIds.length!==2){setSelectionError('Choose exactly two elective subjects before submitting.');return}
  setSelectionSaving(studentId);setSelectionError('');setSelectionNotice('')
  const {error:saveError}=await supabase.rpc('submit_student_o_level_subject_selection',{
   p_school_id:selection.schoolId,p_academic_year_id:selection.academicYearId,p_subject_ids:selection.selectedSubjectIds
  })
  if(saveError)setSelectionError(saveError.message)
  else{setSubjectSelections(current=>({...current,[studentId]:{...current[studentId],alreadySubmitted:true}}));setSelectionNotice('Your two subject choices have been submitted for '+selection.academicYearName+'.')}
  setSelectionSaving(null)
 }
 const latestEnrolment=(id:string)=>enrolments.find(e=>e.student_id===id)
 if(loading)return <main className="grid min-h-screen place-items-center bg-slate-50 text-sm font-semibold text-slate-500">Preparing your secure school portal…</main>
 return <main className="min-h-screen bg-slate-50 text-slate-900">
  <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-600 text-white"><GraduationCap size={23}/></span><div><p className="text-[10px] font-black uppercase tracking-[.2em] text-primary-600">School portal</p><h1 className="font-extrabold">{isParent?'Parent & Guardian':'Student'} dashboard</h1></div></div><button onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"><LogOut size={15}/> Sign out</button></div></header>
  <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6">
   <div className="rounded-[28px] bg-gradient-to-br from-slate-900 to-slate-700 p-7 text-white sm:p-9"><p className="text-xs font-bold uppercase tracking-[.2em] text-white/60">Signed in as {userEmail}</p><h2 className="mt-3 text-2xl font-black sm:text-3xl">{isParent?'Your family school space':'Your learning space'}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">{isParent?'Follow your children’s school progress, class placement and published assessment results.':'View your class placement, assessment results and learning progress.'}</p></div>
   {error&&<div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{error}</div>}
   {!students.length&&!error&&<div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center"><ShieldCheck size={32} className="mx-auto text-slate-400"/><h3 className="mt-3 font-extrabold">Your portal account is not linked yet</h3><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">Your login is valid, but the school has not linked it to a learner record. Please contact the school office and provide this email address.</p></div>}
   {students.map(student=>{const current=latestEnrolment(student.id);const studentMarks=marks.filter(m=>m.student_id===student.id);const studentObs=observations.filter(o=>o.student_id===student.id);return <section key={student.id} className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-primary-600">{student.schoolName}</p><h3 className="mt-1 text-xl font-black">{student.name}</h3><p className="mt-1 text-xs text-slate-500">Admission no. {student.admission_no||student.learner_id||'Pending'} · {student.boarding?'Boarding':'Day scholar'}</p></div><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">Linked learner</span></div>
    <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-slate-50 p-4"><BookOpen className="text-primary-600" size={19}/><p className="mt-2 text-xs text-slate-500">Current class</p><p className="mt-1 font-extrabold">{current?.className||'Not yet enrolled'}</p></div><div className="rounded-2xl bg-slate-50 p-4"><CalendarDays className="text-primary-600" size={19}/><p className="mt-2 text-xs text-slate-500">Academic year</p><p className="mt-1 font-extrabold">{current?.yearName||'Not assigned'}</p></div><div className="rounded-2xl bg-slate-50 p-4"><Users className="text-primary-600" size={19}/><p className="mt-2 text-xs text-slate-500">Roll number</p><p className="mt-1 font-extrabold">{current?.roll_number||'Pending'}</p></div></div>
    {student.isOwnAccount&&subjectSelections[student.id]?.eligible&&<section className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 sm:p-5">
     <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-black uppercase tracking-widest text-indigo-700">O-Level subject selection</p><h4 className="mt-1 text-base font-extrabold">Choose your two elective subjects</h4><p className="mt-1 text-xs leading-5 text-slate-600">Your compulsory subjects are already set by the school. Choose exactly two electives for {subjectSelections[student.id].academicYearName} before entering {subjectSelections[student.id].selectionStartLevel}.</p></div><span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-indigo-700">{subjectSelections[student.id].selectedSubjectIds.length} / 2 selected</span></div>
     {(subjectSelections[student.id].opensOn||subjectSelections[student.id].closesOn)&&<p className="mt-3 text-xs text-slate-500">Selection window: {subjectSelections[student.id].opensOn||'Open now'} – {subjectSelections[student.id].closesOn||'No closing date'}</p>}
     {subjectSelections[student.id].subjects.length?<div className="mt-4 grid gap-2 sm:grid-cols-2">{subjectSelections[student.id].subjects.map(subject=>{const checked=subjectSelections[student.id].selectedSubjectIds.includes(subject.id);return <label key={subject.id} className={'flex items-center gap-3 rounded-xl border p-3 '+(checked?'border-indigo-300 bg-white':'border-white bg-white/70')}><input type="checkbox" disabled={!subjectSelections[student.id].selectionOpen||selectionSaving===student.id||(!checked&&subjectSelections[student.id].selectedSubjectIds.length>=2)} checked={checked} onChange={e=>setSubjectSelections(current=>({...current,[student.id]:{...current[student.id],selectedSubjectIds:e.target.checked?[...current[student.id].selectedSubjectIds,subject.id]:current[student.id].selectedSubjectIds.filter(id=>id!==subject.id)}}))} className="h-4 w-4 accent-indigo-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{subject.name}</span><span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{subject.code}</span></span></label>})}</div>:<p className="mt-3 rounded-xl bg-white p-3 text-xs text-slate-500">Your school has not yet published its elective subjects. Please contact the school office.</p>}
     {selectionError&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{selectionError}</p>}{selectionNotice&&<p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{selectionNotice}</p>}
     <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-semibold text-slate-600">{subjectSelections[student.id].alreadySubmitted?'Your choices have been submitted. You may revise them while the selection window remains open.':subjectSelections[student.id].selectionOpen?'Select two subjects, then submit your choices.':'The school selection window is currently closed.'}</p><button type="button" disabled={!subjectSelections[student.id].selectionOpen||subjectSelections[student.id].selectedSubjectIds.length!==2||selectionSaving===student.id} onClick={()=>void submitSubjectSelection(student.id)} className="rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{selectionSaving===student.id?'Submitting…':subjectSelections[student.id].alreadySubmitted?'Update choices':'Submit two choices'}</button></div>
    </section>}
    <div><h4 className="font-extrabold">Assessment results</h4>{studentMarks.length?<div className="mt-3 overflow-x-auto rounded-2xl border border-slate-100"><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-4 py-3">Assessment</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Score</th><th className="px-4 py-3">Remarks</th></tr></thead><tbody>{studentMarks.map(m=><tr key={m.id} className="border-t border-slate-100"><td className="px-4 py-3 font-semibold">{m.title}</td><td className="px-4 py-3">{m.date||'—'}</td><td className="px-4 py-3 font-bold">{m.score}{m.maxScore?' / '+m.maxScore:''}</td><td className="px-4 py-3 text-slate-500">{m.remarks||'—'}</td></tr>)}</tbody></table></div>:<p className="mt-2 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">No published assessment marks are available yet.</p>}</div>
    {studentObs.length>0&&<div><h4 className="font-extrabold">Learning progress</h4><div className="mt-3 grid gap-3 sm:grid-cols-2">{studentObs.map(o=><article key={o.id} className="rounded-2xl border border-slate-100 p-4"><div className="flex items-center justify-between gap-2"><strong className="text-sm">{o.competency}</strong><span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">{o.progress_level}</span></div><p className="mt-2 text-sm leading-6 text-slate-500">{o.observation}</p><p className="mt-2 text-[11px] text-slate-400">{o.observed_on}</p></article>)}</div></div>}
    <StudentAIChat schoolId={student.school_id} schoolName={student.schoolName} studentName={student.name} primaryColor="#4338ca"/>
   </section>})}
   <LearnerAdmissions mode="tracking" />
   <button onClick={()=>navigate(schoolSlug?'/'+schoolSlug+'/':'/')} className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900"><ArrowLeft size={16}/> Return to {schoolSlug?'school website':'Grobaltech'}</button>
   <footer className="mt-10 border-t border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-500">{[...new Map(students.map(student=>[student.school_id,student])).values()].map(student=><div key={student.school_id} className="mb-4 last:mb-0"><p className="font-extrabold text-slate-800">{student.schoolName}</p>{(student.schoolAddress||student.schoolDistrict||student.schoolCountry)&&<p className="mt-1">{[student.schoolAddress,student.schoolDistrict,student.schoolCountry].filter(Boolean).join(', ')}</p>}<div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">{student.schoolPhone&&<a href={`tel:${student.schoolPhone}`} className="font-semibold text-blue-700">{student.schoolPhone}</a>}{student.schoolEmail&&<a href={`mailto:${student.schoolEmail}`} className="font-semibold text-blue-700">{student.schoolEmail}</a>}</div><p className="mt-2 text-[10px] text-slate-400">School portal powered by Grobaltech Technologies.</p></div>)}</footer>
  </div>
 </main>
}
