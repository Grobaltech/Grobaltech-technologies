import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../../lib/supabase'

type Placement = { id:string; academic_year_id:string; class_id:string; stream_id:string|null; term_id:string|null; year_name:string; class_name:string; stream_name:string; year_start:string|null; year_end:string|null }
type Section = 'guardians'|'attendance'|'results'|'reports'|'fees'|'admissions'|'progress'|'school-life'
type Props = { schoolId:string; studentId:string; personId:string }
type RecordRow = Record<string, any>
const sections:{id:Section;label:string}[] = [
 {id:'guardians',label:'Guardians'},
 {id:'attendance',label:'Attendance'},
 {id:'results',label:'Results'},
 {id:'reports',label:'Report cards'},
 {id:'fees',label:'Fees & payments'},
 {id:'admissions',label:'Admissions'},
 {id:'progress',label:'Promotions & certificates'},
 {id:'school-life',label:'School life'}
]
const selectClass='w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs'

function dateLabel(value:any){return value?new Date(value).toLocaleDateString():'—'}
function money(value:any,currency='UGX'){const amount=Number(value||0);return currency+' '+amount.toLocaleString(undefined,{maximumFractionDigits:2})}

export default function Student360Records({schoolId,studentId,personId}:Props){
 const [placements,setPlacements]=useState<Placement[]>([])
 const [active,setActive]=useState<Section>('attendance')
 const [yearId,setYearId]=useState('all'),[classId,setClassId]=useState('all'),[streamId,setStreamId]=useState('all')
 const [rows,setRows]=useState<RecordRow[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [reload,setReload]=useState(0)

 useEffect(()=>{
  let live=true
  setPlacements([]);setRows([]);setYearId('all');setClassId('all');setStreamId('all')
  void (async()=>{
   const enrolments=await supabase.from('school_student_enrolments').select('id,academic_year_id,class_id,stream_id,term_id').eq('school_id',schoolId).eq('student_id',studentId).order('created_at',{ascending:false})
   if(enrolments.error)throw enrolments.error
   const yearIds=[...new Set((enrolments.data||[]).map(x=>x.academic_year_id))]
   const classIds=[...new Set((enrolments.data||[]).map(x=>x.class_id))]
   const streamIds=[...new Set((enrolments.data||[]).map(x=>x.stream_id).filter(Boolean))]
   const [years,classes,streams]=await Promise.all([
    yearIds.length?supabase.from('academic_years').select('id,name,starts_on,ends_on').eq('school_id',schoolId).in('id',yearIds):Promise.resolve({data:[],error:null}),
    classIds.length?supabase.from('classes').select('id,name').eq('school_id',schoolId).in('id',classIds):Promise.resolve({data:[],error:null}),
    streamIds.length?supabase.from('streams').select('id,name').eq('school_id',schoolId).in('id',streamIds):Promise.resolve({data:[],error:null})
   ])
   const failure=[years,classes,streams].find(x=>x.error)?.error
   if(failure)throw failure
   const ym=new Map((years.data||[]).map(x=>[x.id,x]))
   const cm=new Map((classes.data||[]).map(x=>[x.id,x.name]))
   const sm=new Map((streams.data||[]).map(x=>[x.id,x.name]))
   const mapped=(enrolments.data||[]).map(x=>{const y=ym.get(x.academic_year_id);return {id:x.id,academic_year_id:x.academic_year_id,class_id:x.class_id,stream_id:x.stream_id,term_id:x.term_id,year_name:y?.name||'Academic year',class_name:cm.get(x.class_id)||'Class',stream_name:sm.get(x.stream_id)||'Unassigned',year_start:y?.starts_on||null,year_end:y?.ends_on||null}})
   if(live)setPlacements(mapped)
  })().catch(e=>{if(live)setError(e instanceof Error?e.message:'Unable to load the learner academic filters.')})
  return()=>{live=false}
 },[schoolId,studentId])

 const years=useMemo(()=>{const m=new Map<string,string>();placements.forEach(x=>m.set(x.academic_year_id,x.year_name));return [...m].map(([id,name])=>({id,name}))},[placements])
 const classes=useMemo(()=>{const m=new Map<string,string>();placements.filter(x=>yearId==='all'||x.academic_year_id===yearId).forEach(x=>m.set(x.class_id,x.class_name));return [...m].map(([id,name])=>({id,name}))},[placements,yearId])
 const streams=useMemo(()=>{const m=new Map<string,string>();placements.filter(x=>(yearId==='all'||x.academic_year_id===yearId)&&(classId==='all'||x.class_id===classId)).forEach(x=>{if(x.stream_id)m.set(x.stream_id,x.stream_name)});return [...m].map(([id,name])=>({id,name}))},[placements,yearId,classId])
 const matchingPlacements=placements.filter(x=>(yearId==='all'||x.academic_year_id===yearId)&&(classId==='all'||x.class_id===classId)&&(streamId==='all'||x.stream_id===streamId))
 
 useEffect(()=>{
  let live=true
  setRows([]);setError('');setNotice('')
  setLoading(true)
  void (async()=>{
   let data:RecordRow[]=[]
   if(active==='guardians'){
    const links=await supabase.from('student_guardians').select('guardian_id,relationship,pays_fees,primary_sms').eq('school_id',schoolId).eq('student_id',studentId)
    if(links.error)throw links.error
    const guardianIds=[...new Set((links.data||[]).map(x=>x.guardian_id))]
    const guardianRows=guardianIds.length?await supabase.from('guardians').select('id,person_id').eq('school_id',schoolId).in('id',guardianIds):{data:[],error:null}
    if(guardianRows.error)throw guardianRows.error
    const personIds=[...new Set((guardianRows.data||[]).map(x=>x.person_id))]
    const people=personIds.length?await supabase.from('persons').select('id,first_name,last_name,other_names,phone,email').eq('school_id',schoolId).in('id',personIds):{data:[],error:null}
    if(people.error)throw people.error
    const gm=new Map((guardianRows.data||[]).map(x=>[x.id,x.person_id])),pm=new Map((people.data||[]).map(x=>[x.id,x]))
    data=(links.data||[]).map(x=>{const p=pm.get(gm.get(x.guardian_id)||'');return {...x,name:p?[p.first_name,p.other_names,p.last_name].filter(Boolean).join(' '):'Guardian',phone:p?.phone||null,email:p?.email||null}})
   } else if(active==='attendance'){
    let q=supabase.from('student_attendance_records').select('attendance_date,session_type,status,arrival_time,remarks,created_at,academic_year_id,term_id,class_id,stream_id').eq('school_id',schoolId).eq('student_id',studentId).order('attendance_date',{ascending:false})
    const yearPlacements=yearId==='all'?placements:placements.filter(p=>p.academic_year_id===yearId)
    const yearStart=yearPlacements.map(p=>p.year_start).filter(Boolean).sort()[0]
    const yearEnd=yearPlacements.map(p=>p.year_end).filter(Boolean).sort().at(-1)
    if(yearStart)q=q.gte('attendance_date',yearStart)
    if(yearEnd)q=q.lte('attendance_date',yearEnd)
    q=q.limit(250)
    const r=await q
    if(r.error)throw r.error
    data=(r.data||[]).filter((row:RecordRow)=>{
     if(row.academic_year_id){
      return (yearId==='all'||row.academic_year_id===yearId)&&(classId==='all'||row.class_id===classId)&&(streamId==='all'||row.stream_id===streamId)
     }
     // Legacy rows without stored scope are safe to show only at learner/year level.
     // Do not guess their historical class or stream.
     if(classId!=='all'||streamId!=='all')return false
     return placements.some(p=>p.year_start&&p.year_end&&row.attendance_date>=p.year_start&&row.attendance_date<=p.year_end&&(yearId==='all'||p.academic_year_id===yearId))
    }) as RecordRow[]
    if((classId!=='all'||streamId!=='all')&&(r.data||[]).some((row:RecordRow)=>!row.academic_year_id)){
     setNotice('Some historical attendance records predate class/stream tagging. They are not shown under class or stream filters rather than being assigned to the wrong class.')
    }
   } else if(active==='results'){
    const marks=await supabase.from('school_assessment_marks').select('score,remarks,updated_at,assessment_id').eq('school_id',schoolId).eq('student_id',studentId).order('updated_at',{ascending:false}).limit(250)
    if(marks.error)throw marks.error
    const ids=[...new Set((marks.data||[]).map(x=>x.assessment_id))]
    if(ids.length){
     const assessments=await supabase.from('school_assessments').select('id,title,assessment_type,max_score,academic_year_id,term_id,class_id,subject_id,scheduled_on,status').eq('school_id',schoolId).in('id',ids)
     if(assessments.error)throw assessments.error
     const selectedAssessments=(assessments.data||[]).filter(a=>(yearId==='all'||a.academic_year_id===yearId)&&(classId==='all'||a.class_id===classId)&&matchingPlacements.some(p=>p.academic_year_id===a.academic_year_id&&p.class_id===a.class_id&&(streamId==='all'||p.stream_id===streamId)))
     const subjectIds=[...new Set(selectedAssessments.map(a=>a.subject_id))]
     const [subjects,terms]=await Promise.all([
      subjectIds.length?supabase.from('curriculum_subjects').select('id,name').in('id',subjectIds):Promise.resolve({data:[],error:null}),
      supabase.from('terms').select('id,number').eq('school_id',schoolId)
     ])
     if(subjects.error)throw subjects.error;if(terms.error)throw terms.error
     const sm=new Map((subjects.data||[]).map(x=>[x.id,x.name])),tm=new Map((terms.data||[]).map(x=>[x.id,x.number])),am=new Map(selectedAssessments.map(x=>[x.id,x]))
     data=(marks.data||[]).filter(m=>am.has(m.assessment_id)).map(m=>{const a=am.get(m.assessment_id)!;return {...m,title:a.title,type:a.assessment_type,max_score:a.max_score,year_id:a.academic_year_id,class_id:a.class_id,subject:sm.get(a.subject_id)||'Subject',term:tm.get(a.term_id)||'—',scheduled_on:a.scheduled_on,assessment_status:a.status}})
    }
   } else if(active==='reports'){
    let q=supabase.from('school_term_reports').select('academic_year_id,class_id,stream_id,term_id,report_number,status,overall_percentage,overall_grade,published_at,class_teacher_remarks,headteacher_remarks').eq('school_id',schoolId).eq('student_id',studentId).order('created_at',{ascending:false}).limit(150)
    if(yearId!=='all')q=q.eq('academic_year_id',yearId)
    if(classId!=='all')q=q.eq('class_id',classId)
    if(streamId!=='all')q=q.eq('stream_id',streamId)
    const r=await q;if(r.error)throw r.error
    const termIds=[...new Set((r.data||[]).map(x=>x.term_id))]
    const termRows=termIds.length?await supabase.from('terms').select('id,number').eq('school_id',schoolId).in('id',termIds):{data:[],error:null}
    if(termRows.error)throw termRows.error
    const tm=new Map((termRows.data||[]).map(x=>[x.id,x.number]))
    data=(r.data||[]).map(x=>({...x,term_number:tm.get(x.term_id)||'—',year_name:years.find(y=>y.id===x.academic_year_id)?.name||'Academic year',class_name:classes.find(c=>c.id===x.class_id)?.name||'Class',stream_name:streams.find(s=>s.id===x.stream_id)?.name||'Unassigned'}))
   } else if(active==='fees'){
    let q=supabase.from('school_fee_assessments').select('id,academic_year_id,term_id,fee_item_id,amount,currency_code,assessed_on,due_date,status').eq('school_id',schoolId).eq('student_id',studentId).order('assessed_on',{ascending:false}).limit(250)
    if(yearId!=='all')q=q.eq('academic_year_id',yearId)
    const r=await q;if(r.error)throw r.error
    if((classId!=='all'||streamId!=='all')&&!matchingPlacements.some(p=>p.academic_year_id===(yearId==='all'?p.academic_year_id:yearId))){data=[]} else {
    const assessmentIds=(r.data||[]).map(x=>x.id),itemIds=[...new Set((r.data||[]).map(x=>x.fee_item_id))]
    const [payments,items,terms]=await Promise.all([
     assessmentIds.length?supabase.from('school_fee_payments').select('assessment_id,amount,paid_on,payment_method,reference,receipt_no,currency_code').eq('school_id',schoolId).eq('student_id',studentId).in('assessment_id',assessmentIds):Promise.resolve({data:[],error:null}),
     itemIds.length?supabase.from('school_fee_items').select('id,name').eq('school_id',schoolId).in('id',itemIds):Promise.resolve({data:[],error:null}),
     supabase.from('terms').select('id,number').eq('school_id',schoolId)
    ])
    if(payments.error)throw payments.error;if(items.error)throw items.error;if(terms.error)throw terms.error
    const paid=new Map<string,number>();(payments.data||[]).forEach(p=>paid.set(p.assessment_id,(paid.get(p.assessment_id)||0)+Number(p.amount)))
    const im=new Map((items.data||[]).map(x=>[x.id,x.name])),tm=new Map((terms.data||[]).map(x=>[x.id,x.number]))
    data=(r.data||[]).map(x=>({...x,item_name:im.get(x.fee_item_id)||'Fee item',term_number:tm.get(x.term_id)||'—',year_name:years.find(y=>y.id===x.academic_year_id)?.name||'Academic year',paid:paid.get(x.id)||0,balance:Math.max(0,Number(x.amount)-(paid.get(x.id)||0)),payments:(payments.data||[]).filter(p=>p.assessment_id===x.id)}))
    }
   } else if(active==='admissions'){
    const r=await supabase.from('school_admission_applications').select('id,application_reference,capture_source,applicant_type,learner_first_name,learner_last_name,learner_other_names,learner_date_of_birth,learner_sex,requested_class_id,requested_academic_year_id,boarding,guardian_details,documents,application_note,status,decision_note,submitted_at,updated_at').eq('school_id',schoolId).or('student_id.eq.'+studentId+',person_id.eq.'+personId).order('submitted_at',{ascending:false}).limit(100)
    if(r.error)throw r.error
    const appIds=(r.data||[]).map(x=>x.id)
    const statuses=appIds.length?await supabase.from('school_admission_status_history').select('application_id,from_status,to_status,note,actor_role,created_at').eq('school_id',schoolId).in('application_id',appIds).order('created_at',{ascending:true}):{data:[],error:null}
    if(statuses.error)throw statuses.error
    data=(r.data||[]).filter(x=>(yearId==='all'||x.requested_academic_year_id===yearId)&&(classId==='all'||x.requested_class_id===classId)).map(x=>({...x,status_history:(statuses.data||[]).filter(h=>h.application_id===x.id)}))
   } else if(active==='progress'){
    const [promotions,certificates,subjects]=await Promise.all([
     supabase.from('school_learner_promotion_decisions').select('from_academic_year_id,to_academic_year_id,from_class_id,to_class_id,from_term_id,decision,annual_average,calculation_method,passmark,decision_note,approved_at,created_at').eq('school_id',schoolId).eq('student_id',studentId).order('created_at',{ascending:false}).limit(100),
     supabase.from('completions').select('cycle_code,kind,issued_on,certificate_no,index_no').eq('school_id',schoolId).eq('student_id',studentId).order('issued_on',{ascending:false}).limit(50),
     supabase.from('school_student_subject_selections').select('academic_year_id,subject_ids,submitted_at').eq('school_id',schoolId).eq('student_id',studentId).order('created_at',{ascending:false}).limit(50)
    ])
    if(promotions.error)throw promotions.error;if(certificates.error)throw certificates.error;if(subjects.error)throw subjects.error
    const p=(promotions.data||[]).filter(x=>(yearId==='all'||x.from_academic_year_id===yearId)&&(classId==='all'||x.from_class_id===classId))
    data=[...p.map(x=>({...x,record_type:'Promotion',year_name:years.find(y=>y.id===x.from_academic_year_id)?.name||'Academic year',class_name:classes.find(c=>c.id===x.from_class_id)?.name||'Class'})),...(certificates.data||[]).map(x=>({...x,record_type:'Certificate'})),...(subjects.data||[]).filter(x=>yearId==='all'||x.academic_year_id===yearId).map(x=>({...x,record_type:'Subject selection',year_name:years.find(y=>y.id===x.academic_year_id)?.name||'Academic year'}))]
   } else if(active==='school-life'){
    const [prefects,boarding,loans,transport,competencies]=await Promise.all([
     supabase.from('school_prefect_appointments').select('title,appointment_type,academic_year_id,class_id,appointed_on,ends_on,active,notes').eq('school_id',schoolId).eq('student_id',studentId).order('appointed_on',{ascending:false}).limit(100),
     supabase.from('school_boarding_allocations').select('bed_id,allocated_from,allocated_until,status,notes').eq('school_id',schoolId).eq('student_id',studentId).order('allocated_from',{ascending:false}).limit(100),
     supabase.from('school_library_loans').select('copy_id,issued_at,due_on,returned_at,status,issue_notes,return_notes').eq('school_id',schoolId).eq('student_id',studentId).order('issued_at',{ascending:false}).limit(100),
     supabase.from('school_transport_learner_allocations').select('route_id,stop_id,academic_year_id,term_id,pickup_required,dropoff_required,guardian_contact,monthly_fee,starts_on,ends_on,status,notes').eq('school_id',schoolId).eq('student_id',studentId).order('starts_on',{ascending:false}).limit(100),
     supabase.from('student_competency_observations').select('observed_on,competency,observation,progress_level,evidence_url').eq('school_id',schoolId).eq('student_id',studentId).order('observed_on',{ascending:false}).limit(100)
    ])
    for(const x of [prefects,boarding,loans,transport,competencies])if(x.error)throw x.error
    data=[...(prefects.data||[]).filter(x=>(yearId==='all'||x.academic_year_id===yearId)&&(classId==='all'||x.class_id===classId)).map(x=>({...x,record_type:'Prefect appointment',year_name:years.find(y=>y.id===x.academic_year_id)?.name||'Academic year',class_name:classes.find(c=>c.id===x.class_id)?.name||'Class'})),...(boarding.data||[]).map(x=>({...x,record_type:'Boarding allocation'})),...(loans.data||[]).map(x=>({...x,record_type:'Library loan'})),...(transport.data||[]).filter(x=>yearId==='all'||x.academic_year_id===yearId).map(x=>({...x,record_type:'Transport allocation'})),...(competencies.data||[]).map(x=>({...x,record_type:'Competency observation'}))]
    setNotice('Discipline incident records are not yet a separate module in the current school database. Existing learner welfare-adjacent records (competencies, boarding, prefects, library and transport) are shown here without inventing disciplinary history.')
   }
   if(live)setRows(data)
  })().catch(e=>{if(live)setError(e instanceof Error?e.message:'Unable to load this learner record section.')})
   .finally(()=>{if(live)setLoading(false)})
  return()=>{live=false}
 },[active,schoolId,studentId,personId,yearId,classId,streamId,placements,years,classes,streams,reload])

 const title=sections.find(x=>x.id===active)?.label||'Records'
 return <section className="rounded-xl border border-slate-200 p-3">
  <div className="flex flex-wrap items-center justify-between gap-2"><div><h4 className="text-sm font-extrabold">Complete school records</h4><p className="text-[10px] text-slate-500">Sections load only when opened; records stay scoped to this learner.</p></div><button type="button" className="rounded-lg border px-2.5 py-1.5 text-xs font-bold" onClick={()=>setReload(x=>x+1)}>Refresh section</button></div>
  <div className="mt-3 flex flex-wrap gap-1.5">{sections.map(s=><button type="button" key={s.id} onClick={()=>setActive(s.id)} className={'rounded-lg px-2.5 py-2 text-[11px] font-bold '+(active===s.id?'bg-slate-900 text-white':'bg-slate-100 text-slate-600')}>{s.label}</button>)}</div>
  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
   <label className="text-[10px] font-bold text-slate-500">Academic year<select className={selectClass} value={yearId} onChange={e=>{setYearId(e.target.value);setClassId('all');setStreamId('all')}}><option value="all">All years</option>{years.map(y=><option key={y.id} value={y.id}>{y.name}</option>)}</select></label>
   <label className="text-[10px] font-bold text-slate-500">Class<select className={selectClass} value={classId} onChange={e=>{setClassId(e.target.value);setStreamId('all')}}><option value="all">All classes</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
   <label className="text-[10px] font-bold text-slate-500">Stream<select className={selectClass} value={streamId} onChange={e=>setStreamId(e.target.value)}><option value="all">All streams</option>{streams.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
  </div>
  {error&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">{error}</p>}
  {notice&&<p className="mt-3 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">{notice}</p>}
  <div className="mt-3">
   {loading?<p className="py-6 text-center text-xs text-slate-500">Loading {title.toLowerCase()}…</p>:rows.length===0?<p className="py-6 text-center text-xs text-slate-500">No {title.toLowerCase()} records found for this learner and filter.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr>{active==='guardians'?<><th className="p-2">Guardian</th><th className="p-2">Relationship</th><th className="p-2">Telephone / email</th><th className="p-2">Responsibilities</th></>:active==='attendance'?<><th className="p-2">Date</th><th className="p-2">Session</th><th className="p-2">Status</th><th className="p-2">Arrival</th><th className="p-2">Remarks</th></>:active==='results'?<><th className="p-2">Assessment</th><th className="p-2">Subject</th><th className="p-2">Year / Term</th><th className="p-2">Score</th><th className="p-2">Status</th></>:active==='reports'?<><th className="p-2">Report</th><th className="p-2">Year / Class / Stream</th><th className="p-2">Term</th><th className="p-2">Average</th><th className="p-2">Status</th></>:active==='fees'?<><th className="p-2">Fee item</th><th className="p-2">Year / Term</th><th className="p-2">Assessed</th><th className="p-2">Paid</th><th className="p-2">Balance</th></>:active==='admissions'?<><th className="p-2">Reference</th><th className="p-2">Application</th><th className="p-2">Status</th><th className="p-2">Submitted</th></>:active==='progress'?<><th className="p-2">Record</th><th className="p-2">Academic year / class</th><th className="p-2">Decision / details</th><th className="p-2">Date</th></>:<><th className="p-2">Record</th><th className="p-2">Description</th><th className="p-2">Period / status</th><th className="p-2">Date</th></>}</tr></thead><tbody>
    {rows.map((r,i)=><tr key={r.id||r.assessment_id||r.application_reference||r.record_type+'-'+i} className="border-t align-top">
     {active==='guardians'?<><td className="p-2 font-semibold">{r.name}</td><td className="p-2 capitalize">{r.relationship}</td><td className="p-2">{r.phone||'—'}<br/>{r.email||''}</td><td className="p-2">{[r.primary_sms?'Primary SMS contact':null,r.pays_fees?'Pays fees':null].filter(Boolean).join(' · ')||'—'}</td></>:active==='attendance'?<><td className="p-2">{dateLabel(r.attendance_date)}</td><td className="p-2 capitalize">{r.session_type}</td><td className="p-2 capitalize">{r.status}</td><td className="p-2">{r.arrival_time||'—'}</td><td className="p-2">{r.remarks||'—'}</td></>:active==='results'?<><td className="p-2">{r.title}</td><td className="p-2">{r.subject}</td><td className="p-2">{years.find(y=>y.id===r.year_id)?.name||'—'} / {r.term}</td><td className="p-2 font-bold">{r.score} / {r.max_score}</td><td className="p-2 capitalize">{r.assessment_status}</td></>:active==='reports'?<><td className="p-2">{r.report_number}</td><td className="p-2">{r.year_name} / {r.class_name} / {r.stream_name}</td><td className="p-2">{r.term_number}</td><td className="p-2 font-bold">{r.overall_percentage===null?'—':Number(r.overall_percentage).toFixed(1)+'%'} {r.overall_grade||''}</td><td className="p-2 capitalize">{r.status}</td></>:active==='fees'?<><td className="p-2">{r.item_name}</td><td className="p-2">{r.year_name} / {r.term_number}</td><td className="p-2">{money(r.amount,r.currency_code)}</td><td className="p-2">{money(r.paid,r.currency_code)}</td><td className="p-2 font-bold">{money(r.balance,r.currency_code)}<details className="mt-1"><summary className="cursor-pointer text-blue-700">Receipts ({r.payments.length})</summary>{r.payments.map((p:RecordRow,i:number)=><p key={p.receipt_no||i} className="mt-1 text-[10px]">{p.receipt_no} · {dateLabel(p.paid_on)} · {money(p.amount,p.currency_code)} · {p.payment_method}</p>)}</details></td></>:active==='admissions'?<><td className="p-2">{r.application_reference}</td><td className="p-2"><p>{[r.learner_first_name,r.learner_other_names,r.learner_last_name].filter(Boolean).join(' ')}</p><p className="mt-1 text-[10px] text-slate-500">{r.capture_source} · {r.applicant_type}</p><details className="mt-1"><summary className="cursor-pointer text-blue-700">Application details</summary><pre className="max-w-sm whitespace-pre-wrap break-words text-[10px]">{JSON.stringify({guardian_details:r.guardian_details,documents:r.documents,application_note:r.application_note,decision_note:r.decision_note,status_history:r.status_history},null,2)}</pre></details></td><td className="p-2 capitalize">{r.status}</td><td className="p-2">{dateLabel(r.submitted_at)}</td></>:active==='progress'?<><td className="p-2">{r.record_type}</td><td className="p-2">{r.year_name||r.cycle_code||'—'} {r.class_name||''}</td><td className="p-2">{r.decision||r.kind||((r.subject_ids||[]).length+' subject selections')}{r.annual_average!==undefined&&r.annual_average!==null?' · '+Number(r.annual_average).toFixed(1)+'%':''}{r.certificate_no?' · '+r.certificate_no:''}</td><td className="p-2">{dateLabel(r.created_at||r.issued_on||r.submitted_at)}</td></>:<><td className="p-2">{r.record_type}</td><td className="p-2">{r.title||r.competency||r.issue_notes||r.route_id||r.bed_id||r.notes||r.observation||r.copy_id||'—'}</td><td className="p-2 capitalize">{r.status||r.progress_level||r.appointment_type||'—'}</td><td className="p-2">{dateLabel(r.appointed_on||r.allocated_from||r.issued_at||r.starts_on||r.observed_on)}</td></>}
    </tr>)}
   </tbody></table></div>}
  </div>
  <p className="mt-2 text-[10px] text-slate-400">Showing up to 250 recent records per section. Use the academic year, class and stream filters to narrow historical results.</p>
 </section>
}
