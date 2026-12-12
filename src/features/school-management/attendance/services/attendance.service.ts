import { supabase } from '../../../../lib/supabase'

export type AttendanceStatus='present'|'absent'|'late'|'excused'|'sick'|'permission'
export type AttendanceSession='school_day'|'winter'|'prep'
export type AttendanceYear={id:string;name:string;starts_on:string;ends_on:string}
export type AttendanceTerm={id:string;number:number;starts_on:string;ends_on:string;status:string}
export type AttendanceClass={id:string;name:string;level_code:string}
export type AttendanceLearner={student_id:string;admission_no:string;first_name:string;last_name:string;other_names:string|null;boarding:boolean;roll_number:string|null;stream_id:string|null}
export type AttendanceEntry={student_id:string;status:AttendanceStatus;arrival_time:string|null;remarks:string|null;stream_id?:string|null}

export async function loadAttendanceSetup(schoolId:string){
 const [years,classes]=await Promise.all([
  supabase.from('academic_years').select('id,name,starts_on,ends_on').eq('school_id',schoolId).order('starts_on',{ascending:false}),
  supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('name')
 ])
 if(years.error)throw years.error
 if(classes.error)throw classes.error
 return {years:(years.data||[]) as AttendanceYear[],classes:(classes.data||[]) as AttendanceClass[]}
}
export async function loadAttendanceTerms(schoolId:string,yearId:string){
 const {data,error}=await supabase.from('terms').select('id,number,starts_on,ends_on,status').eq('school_id',schoolId).eq('academic_year_id',yearId).order('number')
 if(error)throw error
 return (data||[]) as AttendanceTerm[]
}
export async function loadClassAttendance(schoolId:string,yearId:string,termId:string,classId:string,date:string,session:AttendanceSession){
 const {data:enrolments,error:e1}=await supabase.from('school_student_enrolments').select('student_id,roll_number,stream_id').eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId).eq('class_id',classId).eq('status','active')
 if(e1)throw e1
 const enrolmentRows=enrolments||[],ids=enrolmentRows.map(x=>x.student_id)
 if(!ids.length)return {learners:[] as AttendanceLearner[],entries:[] as AttendanceEntry[]}
 const {data:students,error:e2}=await supabase.from('students').select('id,person_id,admission_no,boarding').eq('school_id',schoolId).in('id',ids)
 if(e2)throw e2
 const studentRows=students||[],personIds=studentRows.map(x=>x.person_id)
 const {data:persons,error:e3}=await supabase.from('persons').select('id,first_name,last_name,other_names').eq('school_id',schoolId).in('id',personIds)
 if(e3)throw e3
 const people=new Map((persons||[]).map(x=>[x.id,x])),enrolmentMap=new Map(enrolmentRows.map(x=>[x.student_id,x]))
 const learners:AttendanceLearner[]=studentRows.filter(s=>session==='school_day'||s.boarding).map(s=>{
  const p=people.get(s.person_id),en=enrolmentMap.get(s.id)
  return {student_id:s.id,admission_no:s.admission_no||'',first_name:p?.first_name||'',last_name:p?.last_name||'',other_names:p?.other_names||null,boarding:s.boarding,roll_number:en?.roll_number||null,stream_id:en?.stream_id||null}
 }).sort((a,b)=>(a.roll_number||a.admission_no).localeCompare(b.roll_number||b.admission_no,undefined,{numeric:true})||a.last_name.localeCompare(b.last_name))
 const {data:records,error:e4}=await supabase.from('student_attendance_records').select('student_id,status,arrival_time,remarks').eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId).eq('class_id',classId).eq('attendance_date',date).eq('session_type',session).in('student_id',learners.map(x=>x.student_id))
 if(e4)throw e4
 return {learners,entries:(records||[]) as AttendanceEntry[]}
}
export async function saveClassAttendance(schoolId:string,yearId:string,termId:string,classId:string,date:string,session:AttendanceSession,entries:AttendanceEntry[]){
 if(!entries.length)return
 const {data,error:authError}=await supabase.auth.getUser()
 if(authError)throw authError
 const rows=entries.map(x=>({school_id:schoolId,student_id:x.student_id,academic_year_id:yearId,term_id:termId,class_id:classId,stream_id:x.stream_id||null,attendance_date:date,session_type:session,status:x.status,arrival_time:x.arrival_time||null,remarks:x.remarks||null,recorded_by:data.user?.id||null}))
 const {error}=await supabase.from('student_attendance_records').upsert(rows,{onConflict:'school_id,student_id,attendance_date,session_type'})
 if(error)throw error
}

export type AttendanceHistoryRecord={student_id:string;attendance_date:string;session_type:AttendanceSession;status:AttendanceStatus;arrival_time:string|null;remarks:string|null}
export async function loadAttendanceHistory(schoolId:string,yearId:string,termId:string,classId:string,fromDate:string,toDate:string,session:AttendanceSession){
 const {data:enrolments,error:e1}=await supabase.from('school_student_enrolments').select('student_id').eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId).eq('class_id',classId)
 if(e1)throw e1
 const ids=[...new Set((enrolments||[]).map(x=>x.student_id))]
 if(!ids.length)return [] as AttendanceHistoryRecord[]
 const records:AttendanceHistoryRecord[]=[]
 for(let offset=0;;offset+=1000){
  const {data,error}=await supabase.from('student_attendance_records').select('student_id,attendance_date,session_type,status,arrival_time,remarks')
   .eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId).eq('class_id',classId).eq('session_type',session).in('student_id',ids).gte('attendance_date',fromDate).lte('attendance_date',toDate)
   .order('attendance_date',{ascending:false}).range(offset,offset+999)
  if(error)throw error
  records.push(...(data||[]) as AttendanceHistoryRecord[])
  if(!data||data.length<1000)break
 }
 return records
}
