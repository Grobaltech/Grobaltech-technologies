import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ClipboardList, Printer, Plus, RefreshCw } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Props={section:'registers'|'prefects';schoolId:string;primaryColor:string}
type Student={id:string;person_id:string;admission_no:string|null;name:string}
type ClassRow={id:string;name:string;level_code:string}
type Enrolment={student_id:string;class_id:string;academic_year_id:string;status:string;roll_number:string|null}
type Prefect={id:string;student_id:string;class_id:string;academic_year_id:string;title:string;appointment_type:string;appointed_on:string;ends_on:string|null;active:boolean;notes:string|null}
type Term={id:string;academic_year_id:string;number:number;starts_on:string;ends_on:string;status:'open'|'closed'}
const field='w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400'
const button='inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50'
const prefectTypes=[['head_prefect','Head Prefect'],['deputy_head_prefect','Deputy Head Prefect'],['school_prefect','School Prefect'],['class_prefect','Class Prefect'],['games_prefect','Games Prefect'],['dining_prefect','Dining Prefect'],['library_prefect','Library Prefect'],['health_prefect','Health Prefect'],['other','Other']]
export default function SchoolRegisters({section,schoolId,primaryColor}:Props){
 const [classes,setClasses]=useState<ClassRow[]>([]),[students,setStudents]=useState<Student[]>([]),[enrolments,setEnrolments]=useState<Enrolment[]>([]),[years,setYears]=useState<{id:string;name:string}[]>([])
 const [attendance,setAttendance]=useState<Record<string,boolean>>({}),[prefects,setPrefects]=useState<Prefect[]>([]),[terms,setTerms]=useState<Term[]>([])
 const [classId,setClassId]=useState(''),[yearId,setYearId]=useState(''),[date,setDate]=useState(new Date().toISOString().slice(0,10)),[period,setPeriod]=useState<'week'|'month'|'term'>('week'),[termId,setTermId]=useState(''),[session,setSession]=useState('school_day')
 const [prefectForm,setPrefectForm]=useState({student_id:'',class_id:'',academic_year_id:'',appointment_type:'class_prefect',title:'Class Prefect',appointed_on:new Date().toISOString().slice(0,10),ends_on:'',notes:''})
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 async function load(){
  setLoading(true);setError('')
  try{
   const [c,y,s,e,t]=await Promise.all([
    supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('level_code'),
    supabase.from('academic_years').select('id,name').eq('school_id',schoolId).order('starts_on',{ascending:false}),
    supabase.from('students').select('id,person_id,admission_no').eq('school_id',schoolId).eq('status','enrolled'),
    supabase.from('school_student_enrolments').select('student_id,class_id,academic_year_id,status,roll_number').eq('school_id',schoolId).eq('status','active'),
    supabase.from('terms').select('id,academic_year_id,number,starts_on,ends_on,status').eq('school_id',schoolId).order('number')
   ])
   for(const r of [c,y,s,e,t])if(r.error)throw r.error
   const peopleIds=(s.data||[]).map(x=>x.person_id)
   const p=peopleIds.length?await supabase.from('persons').select('id,first_name,last_name,other_names').eq('school_id',schoolId).in('id',peopleIds):{data:[],error:null}
   if(p.error)throw p.error
   const names=new Map((p.data||[]).map(x=>[x.id,[x.first_name,x.other_names,x.last_name].filter(Boolean).join(' ')]))
   setClasses((c.data||[]) as ClassRow[]);setYears((y.data||[]) as {id:string;name:string}[])
   setStudents((s.data||[]).map(x=>({...x,name:names.get(x.person_id)||'Learner'})))
   setEnrolments((e.data||[]) as Enrolment[]);setTerms((t.data||[]) as Term[])
   if(!classId&&c.data?.length)setClassId(c.data[0].id)
   if(!yearId&&y.data?.length)setYearId(y.data[0].id)
   if(section==='registers'){
    // Date-range attendance is loaded by the range effect below.
   }else{
    const q=await supabase.from('school_prefect_appointments').select('id,student_id,class_id,academic_year_id,title,appointment_type,appointed_on,ends_on,active,notes').eq('school_id',schoolId).order('active',{ascending:false}).order('appointed_on',{ascending:false})
    if(q.error)throw q.error
    setPrefects((q.data||[]) as Prefect[])
   }
  }catch(e){setError(e instanceof Error?e.message:'Unable to load class records.')}
  finally{setLoading(false)}
 }
 useEffect(()=>{void load()},[schoolId,section])

 const selectedTerm=terms.find(t=>t.id===termId)
 const range=useMemo(()=>{
  if(period==='term'&&selectedTerm)return {from:selectedTerm.starts_on,to:selectedTerm.ends_on}
  if(period==='month'){const d=new Date(date+'T00:00:00');return {from:new Date(d.getFullYear(),d.getMonth(),1).toISOString().slice(0,10),to:new Date(d.getFullYear(),d.getMonth()+1,0).toISOString().slice(0,10)}}
  const d=new Date(date+'T00:00:00');const day=(d.getDay()+6)%7;const monday=new Date(d);monday.setDate(d.getDate()-day);const sunday=new Date(monday);sunday.setDate(monday.getDate()+6);return {from:monday.toISOString().slice(0,10),to:sunday.toISOString().slice(0,10)}
 },[period,date,selectedTerm?.id,selectedTerm?.starts_on,selectedTerm?.ends_on])
 const dates=useMemo(()=>{const out:string[]=[];const d=new Date(range.from+'T00:00:00');const last=new Date(range.to+'T00:00:00');while(d<=last&&out.length<40){out.push(d.toISOString().slice(0,10));d.setDate(d.getDate()+1)}return out},[range.from,range.to])
 useEffect(()=>{if(section!=='registers'||!schoolId||!range.from||!range.to)return;let live=true;void supabase.from('student_attendance_records').select('student_id,attendance_date,status').eq('school_id',schoolId).gte('attendance_date',range.from).lte('attendance_date',range.to).eq('session_type',session).then(({data,error})=>{if(!live)return;if(error)setError(error.message);else setAttendance(Object.fromEntries((data||[]).map(x=>[x.student_id+':'+x.attendance_date,x.status==='present'||x.status==='late']))) });return()=>{live=false}},[schoolId,section,range.from,range.to,session])

 const isAttendanceDateLocked=(day:string)=>terms.some(term=>term.status==='closed'&&day>=term.starts_on&&day<=term.ends_on)
 const classStudents=useMemo(()=>enrolments.filter(x=>x.class_id===classId&&x.academic_year_id===yearId).map(e=>({...students.find(s=>s.id===e.student_id)!,roll_number:e.roll_number})).filter(x=>x.id).sort((a,b)=>(a.roll_number||'').localeCompare(b.roll_number||'')||a.name.localeCompare(b.name)),[enrolments,students,classId,yearId])
 const name=(id:string)=>students.find(x=>x.id===id)?.name||'Learner'
 const className=(id:string)=>classes.find(x=>x.id===id)?.name||'Class'
 const yearName=(id:string)=>years.find(x=>x.id===id)?.name||'Academic year'
 async function saveAttendance(){
  setSaving(true);setError('');setNotice('')
  try{
   const editableDates=dates.filter(day=>!isAttendanceDateLocked(day))
   const rows=classStudents.flatMap(s=>editableDates.map(day=>({school_id:schoolId,student_id:s.id,attendance_date:day,session_type:session,status:attendance[s.id+':'+day]?'present':'absent'})))
   if(!rows.length)throw new Error('All dates in this register belong to closed terms. Attendance history is locked.')
   const r=await supabase.from('student_attendance_records').upsert(rows,{onConflict:'school_id,student_id,attendance_date,session_type'})
   if(r.error)throw r.error
   setNotice('Class attendance saved for '+editableDates.length+' open days.'+(editableDates.length<dates.length?' Closed-term dates were skipped.':''))
  }catch(e){setError(e instanceof Error?e.message:'Unable to save attendance.')}
  finally{setSaving(false)}
 }
 async function appointPrefect(e:FormEvent){
  e.preventDefault();setSaving(true);setError('');setNotice('')
  try{
   const r=await supabase.from('school_prefect_appointments').insert({school_id:schoolId,...prefectForm,class_id:classId,academic_year_id:yearId,ends_on:prefectForm.ends_on||null,notes:prefectForm.notes||null})
   if(r.error)throw r.error
   setNotice('Prefect appointment saved.')
   setPrefectForm(x=>({...x,student_id:'',notes:''}))
   await load()
  }catch(e){setError(e instanceof Error?e.message:'Unable to appoint prefect.')}
  finally{setSaving(false)}
 }
 async function endAppointment(id:string){
  setSaving(true);const r=await supabase.from('school_prefect_appointments').update({active:false}).eq('id',id).eq('school_id',schoolId)
  if(r.error)setError(r.error.message);else{setNotice('Prefect appointment ended.');await load()}setSaving(false)
 }
 if(loading)return <div className="grid min-h-56 place-items-center text-sm text-slate-500"><RefreshCw className="animate-spin" size={22}/>Loading school records…</div>
 return <div className="space-y-5">
  <style>{`
   .attendance-register-table{table-layout:fixed}
   .attendance-name-head{position:sticky;left:0;z-index:5;width:230px;min-width:230px;height:70px;padding:10px;border:1px solid #777;background:#fff;text-align:left;vertical-align:bottom;font-size:11px;font-weight:800}
   .attendance-date-heading{position:relative;width:29px;min-width:29px;height:112px;padding:0;border:0;border-bottom:1px solid #777;vertical-align:bottom;overflow:visible}
   .attendance-date-heading:before{content:"";position:absolute;bottom:0;left:0;height:104px;border-left:1px solid #777;transform:rotate(32deg);transform-origin:bottom left}
   .attendance-date-label{position:absolute;bottom:7px;left:3px;z-index:1;transform:rotate(-58deg);transform-origin:bottom left;white-space:nowrap;font-size:10px;font-weight:700;color:#333}
   .attendance-student-name{position:sticky;left:0;z-index:2;width:230px;min-width:230px;height:31px;padding:4px 8px;border:1px solid #888;background:#fff;font-size:11px;white-space:nowrap}
   .attendance-student-number{font-weight:700}
   .attendance-mark-cell{width:29px;min-width:29px;height:31px;padding:3px;text-align:center;border:1px solid #999}
   @media print{
    @page{size:A4 landscape;margin:8mm}
    body *{visibility:hidden!important}
    .attendance-print,.attendance-print *{visibility:visible!important}
    .attendance-print{position:absolute!important;left:0!important;top:0!important;width:100%!important;overflow:visible!important}
    .attendance-print .overflow-x-auto{overflow:visible!important;border:0!important}
    .attendance-register-table{width:auto!important;min-width:0!important}
    .attendance-name-head,.attendance-student-name{position:static!important}
    .attendance-date-heading{height:105px!important}
    .attendance-date-heading:before{height:98px!important}
    .attendance-student-name{font-size:9px!important}
    .attendance-mark-cell{height:25px!important;padding:1px!important}
    .attendance-mark-cell input{width:10px!important;height:10px!important;appearance:none!important;border:1px solid #555!important;border-radius:0!important}
    .attendance-print{color:#111!important}
   }
  `}</style>
  {error&&<div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
  {notice&&<div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black" style={{color:primaryColor}}>{section==='registers'?'Class registers':'Prefects'}</h2><p className="mt-1 text-sm text-slate-500">{section==='registers'?'Take attendance and print the official class list.':'Appoint, review and manage school and class prefects.'}</p></div><button className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold" onClick={()=>window.print()}><Printer size={14} className="mr-1 inline"/> Print</button></div>
  <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold text-slate-500">Class<select className={field+' mt-1'} value={classId} onChange={e=>setClassId(e.target.value)}><option value="">Choose class</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="text-xs font-bold text-slate-500">Academic year<select className={field+' mt-1'} value={yearId} onChange={e=>setYearId(e.target.value)}><option value="">Choose year</option>{years.map(y=><option key={y.id} value={y.id}>{y.name}</option>)}</select></label></div>
  {section==='registers'?<>
   <div className="grid gap-3 sm:grid-cols-4"><label className="text-xs font-bold text-slate-500">Register period<select className={field+' mt-1'} value={period} onChange={e=>setPeriod(e.target.value as 'week'|'month'|'term')}><option value="week">One week</option><option value="month">Whole month</option><option value="term">Whole term</option></select></label><label className="text-xs font-bold text-slate-500">{period==='term'?'Term':'Choose a date'}{period==='term'?<select className={field+' mt-1'} value={termId} onChange={e=>setTermId(e.target.value)}><option value="">Choose term</option>{terms.filter(t=>t.academic_year_id===yearId).map(t=><option key={t.id} value={t.id}>Term {t.number} ({t.starts_on} – {t.ends_on})</option>)}</select>:<input type="date" className={field+' mt-1'} value={date} onChange={e=>setDate(e.target.value)}/>}</label><label className="text-xs font-bold text-slate-500">Attendance session<select className={field+' mt-1'} value={session} onChange={e=>setSession(e.target.value)}><option value="school_day">School day</option><option value="winter">Winter</option><option value="prep">Prep</option></select></label><div className="flex items-end"><button className={button+' w-full'} disabled={saving||!classStudents.length||!dates.length} onClick={()=>void saveAttendance()}><ClipboardList size={15}/> Save register</button></div></div>
   <div className="attendance-print">
    {dates.some(isAttendanceDateLocked)&&<div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">Some dates fall within closed terms. Those attendance entries are read-only and will be skipped when saving.</div>}
    <div className="mb-3 border-b border-slate-300 pb-3">
     <h3 className="text-center text-lg font-extrabold tracking-wide text-slate-800">ATTENDANCE CONTROL</h3>
     <div className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 text-xs font-bold uppercase text-slate-700 sm:grid-cols-4">
      <div><span className="block text-[10px] text-slate-500">Course</span>{className(classId)}</div>
      <div><span className="block text-[10px] text-slate-500">Subject / Session</span>{session==='school_day'?'School Day':session==='winter'?'Winter':'Prep'}</div>
      <div><span className="block text-[10px] text-slate-500">Academic year</span>{yearName(yearId)}</div>
      <div><span className="block text-[10px] text-slate-500">Period</span>{period==='term'?'Term register':period==='month'?'Monthly register':'Weekly register'} · {range.from} – {range.to}</div>
     </div>
    </div>
    <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white">
     <table className="attendance-register-table w-full min-w-max border-collapse text-left text-xs">
      <thead>
       <tr>
        <th className="attendance-name-head">STUDENT NAME</th>
        {dates.map(day=><th key={day} className="attendance-date-heading"><span className="attendance-date-label">{new Date(day+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit'})}</span></th>)}
       </tr>
      </thead>
      <tbody>
       {classStudents.map((s,i)=><tr key={s.id}>
        <td className="attendance-student-name"><span className="attendance-student-number">{i+1}.</span> {s.name}</td>
        {dates.map(day=>{const key=s.id+':'+day;return <td key={day} className="attendance-mark-cell"><input aria-label={s.name+' '+day+' present'} type="checkbox" className="h-4 w-4 accent-emerald-600 print:appearance-none" checked={!!attendance[key]} disabled={isAttendanceDateLocked(day)} title={isAttendanceDateLocked(day)?'This term is closed; attendance is locked.':undefined} onChange={e=>setAttendance(x=>({...x,[key]:e.target.checked}))}/></td>})}
       </tr>)}
      </tbody>
     </table>
     {!classStudents.length&&<p className="p-8 text-center text-sm text-slate-500">No learners enrolled in this class for the selected year.</p>}
    </div>
    <p className="mt-2 text-xs text-slate-500">Class list: {classStudents.length} learners · {className(classId)} · {yearName(yearId)}</p>
   </div>
  </>:<>
   <div className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-extrabold">Appoint a prefect</h3><form onSubmit={appointPrefect} className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold text-slate-500">Learner<select required className={field+' mt-1'} value={prefectForm.student_id} onChange={e=>setPrefectForm(x=>({...x,student_id:e.target.value}))}><option value="">Choose learner</option>{classStudents.map(s=><option key={s.id} value={s.id}>{s.name} · {s.admission_no||'No admission no.'}</option>)}</select></label><label className="text-xs font-bold text-slate-500">Position<select className={field+' mt-1'} value={prefectForm.appointment_type} onChange={e=>{const value=e.target.value;setPrefectForm(x=>({...x,appointment_type:value,title:prefectTypes.find(t=>t[0]===value)?.[1]||'Prefect'}))}}>{prefectTypes.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label className="text-xs font-bold text-slate-500">Appointment date<input type="date" required className={field+' mt-1'} value={prefectForm.appointed_on} onChange={e=>setPrefectForm(x=>({...x,appointed_on:e.target.value}))}/></label><label className="text-xs font-bold text-slate-500">End date (optional)<input type="date" className={field+' mt-1'} value={prefectForm.ends_on} onChange={e=>setPrefectForm(x=>({...x,ends_on:e.target.value}))}/></label><label className="text-xs font-bold text-slate-500 sm:col-span-2">Notes<input className={field+' mt-1'} value={prefectForm.notes} onChange={e=>setPrefectForm(x=>({...x,notes:e.target.value}))}/></label><button className={button+' sm:col-span-2'} disabled={saving||!prefectForm.student_id}><Plus size={15}/> Appoint prefect</button></form></div>
   <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Learner</th><th className="p-3">Position</th><th className="p-3">Class</th><th className="p-3">Academic year</th><th className="p-3">Appointed</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody>{prefects.map(p=><tr key={p.id} className="border-t"><td className="p-3 font-semibold">{name(p.student_id)}</td><td className="p-3">{p.title}</td><td className="p-3">{className(p.class_id)}</td><td className="p-3">{yearName(p.academic_year_id)}</td><td className="p-3">{p.appointed_on}</td><td className="p-3">{p.active?'Active':'Ended'}</td><td className="p-3">{p.active&&<button disabled={saving} onClick={()=>void endAppointment(p.id)} className="text-xs font-bold text-red-700 underline">End appointment</button>}</td></tr>)}</tbody></table>{!prefects.length&&<p className="p-8 text-center text-sm text-slate-500">No prefect appointments have been recorded.</p>}</div>
  </>}
 </div>
}
