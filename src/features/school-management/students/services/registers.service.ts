import { supabase } from '../../../../lib/supabase'

export type RegisterClass = { id:string; name:string; level_code:string }
export type RegisterStudent = { id:string; person_id:string; admission_no:string|null; name:string }
export type RegisterEnrolment = { student_id:string; class_id:string; academic_year_id:string; term_id:string|null; stream_id:string|null; status:string; roll_number:string|null }
export type RegisterTerm = { id:string; academic_year_id:string; number:number; starts_on:string; ends_on:string; status:'open'|'closed' }
export type PrefectAppointment = { id:string; student_id:string; class_id:string; academic_year_id:string; title:string; appointment_type:string; appointed_on:string; ends_on:string|null; active:boolean; notes:string|null }

export async function loadSchoolRegisterData(schoolId:string, includePrefects:boolean) {
  const [classes,years,terms] = await Promise.all([
    supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('level_code'),
    supabase.from('academic_years').select('id,name').eq('school_id',schoolId).order('starts_on',{ascending:false}),
    supabase.from('terms').select('id,academic_year_id,number,starts_on,ends_on,status').eq('school_id',schoolId).order('number')
  ])
  for (const result of [classes,years,terms]) if (result.error) throw result.error

  // Read all permanent learner rows in bounded pages; PostgREST caps a response
  // at the configured max-rows value (often 1,000).
  const studentRows: any[] = []
  for (let offset=0;;offset+=500) {
    const page = await supabase.from('students').select('id,person_id,admission_no,passport_photo_path')
      .eq('school_id',schoolId).order('id').range(offset,offset+499)
    if (page.error) throw page.error
    studentRows.push(...(page.data||[]))
    if ((page.data||[]).length < 500) break
  }

  // Keep PostgREST URL sizes bounded: thousands of learner IDs in one .in()
  // filter can exceed gateway/request limits and fail the entire class register.
  const personIds = [...new Set(studentRows.map(row=>row.person_id).filter(Boolean))]
  const personBatches = Array.from({length:Math.ceil(personIds.length/100)},(_,i)=>personIds.slice(i*100,(i+1)*100))
  const peopleResults = await Promise.all(personBatches.map(ids=>
    supabase.from('persons').select('id,first_name,last_name,other_names').eq('school_id',schoolId).in('id',ids)
  ))
  const peopleError = peopleResults.find(result=>result.error)?.error
  if (peopleError) throw peopleError
  const people = peopleResults.flatMap(result=>result.data||[])

  const names = new Map(people.map(person=>[
    person.id,[person.first_name,person.other_names,person.last_name].filter(Boolean).join(' ')
  ]))
  let prefects:PrefectAppointment[] = []
  if (includePrefects) {
    const result = await supabase.from('school_prefect_appointments')
      .select('id,student_id,class_id,academic_year_id,title,appointment_type,appointed_on,ends_on,active,notes')
      .eq('school_id',schoolId).order('active',{ascending:false}).order('appointed_on',{ascending:false})
    if (result.error) throw result.error
    prefects = (result.data||[]) as PrefectAppointment[]
  }

  return {
    classes:(classes.data||[]) as RegisterClass[],
    years:(years.data||[]) as {id:string;name:string}[],
    students:studentRows.map(row=>({...row,name:names.get(row.person_id)||'Learner'})) as RegisterStudent[],
    terms:(terms.data||[]) as RegisterTerm[],
    prefects
  }
}

export async function loadClassYearEnrolments(schoolId:string,classId:string,academicYearId:string):Promise<RegisterEnrolment[]> {
  const rows: RegisterEnrolment[] = []
  for (let offset=0;;offset+=500) {
    const {data,error} = await supabase.from('school_student_enrolments')
      .select('student_id,class_id,academic_year_id,term_id,stream_id,status,roll_number')
      .eq('school_id',schoolId).eq('class_id',classId).eq('academic_year_id',academicYearId)
      .order('roll_number').range(offset,offset+499)
    if(error)throw error
    rows.push(...((data||[]) as RegisterEnrolment[]))
    if((data||[]).length<500)break
  }
  return rows
}

export async function loadAttendanceRange(schoolId:string,academicYearId:string,classId:string,from:string,to:string,session:string,studentIds:string[]):Promise<Record<string,boolean>> {
  const result:Record<string,boolean> = {}
  const uniqueIds=[...new Set(studentIds.filter(Boolean))]
  for(let start=0;start<uniqueIds.length;start+=100){
    const ids=uniqueIds.slice(start,start+100)
    for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from('student_attendance_records')
        .select('student_id,attendance_date,status').eq('school_id',schoolId).eq('academic_year_id',academicYearId).eq('class_id',classId).in('student_id',ids)
        .gte('attendance_date',from).lte('attendance_date',to).eq('session_type',session)
        .range(offset,offset+499)
      if(error)throw error
      for(const row of data||[])result[row.student_id+':'+row.attendance_date]=row.status==='present'||row.status==='late'
      if((data||[]).length<500)break
    }
  }
  return result
}

export async function saveClassAttendance(rows:Array<{
  school_id:string;student_id:string;academic_year_id:string;term_id:string;class_id:string;stream_id:string|null;attendance_date:string;session_type:string;status:'present'|'absent'
}>) {
  const {error} = await supabase.from('student_attendance_records')
    .upsert(rows,{onConflict:'school_id,student_id,attendance_date,session_type'})
  if (error) throw error
}

export async function createPrefectAppointment(input:{
  school_id:string;student_id:string;class_id:string;academic_year_id:string;
  appointment_type:string;title:string;appointed_on:string;ends_on:string|null;notes:string|null
}) {
  const {error} = await supabase.from('school_prefect_appointments').insert(input)
  if (error) throw error
}

export async function endPrefectAppointment(id:string,schoolId:string) {
  const {error} = await supabase.from('school_prefect_appointments')
    .update({active:false}).eq('id',id).eq('school_id',schoolId)
  if (error) throw error
}
