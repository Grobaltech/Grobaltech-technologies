import { supabase } from '../../../../lib/supabase'

export async function loadAcademicWorkflowData(schoolId:string){
 const [classes,streams,years,terms,students,staff,offerings,assignments,assessments,enrolments,marks,lessons,reports,settings,school,attendance,competencies,levels]=await Promise.all([
  supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('name'),
  supabase.from('streams').select('id,class_id,name').eq('school_id',schoolId).order('name'),
  supabase.from('academic_years').select('id,name').eq('school_id',schoolId).order('name',{ascending:false}),
  supabase.from('terms').select('id,academic_year_id,number,starts_on,ends_on').eq('school_id',schoolId).order('number'),
  supabase.from('students').select('id,person_id,admission_no,passport_photo_path').eq('school_id',schoolId).eq('status','enrolled'),
  supabase.rpc('platform_list_school_members',{p_school_id:schoolId}),
  supabase.from('school_subject_offerings').select('subject_id,cycle_code').eq('school_id',schoolId).eq('enabled',true),
  supabase.from('school_teacher_assignments').select('id,teacher_user_id,class_id,subject_id,academic_year_id,is_class_teacher,is_demo_data').eq('school_id',schoolId).eq('active',true),
  supabase.from('school_assessments').select('id,class_id,subject_id,academic_year_id,term_id,title,assessment_type,max_score,weight,status').eq('school_id',schoolId).order('created_at',{ascending:false}),
  supabase.from('school_student_enrolments').select('id,student_id,class_id,stream_id,academic_year_id,term_id,status').eq('school_id',schoolId).eq('status','active'),
  supabase.from('school_assessment_marks').select('id,assessment_id,student_id,score,remarks').eq('school_id',schoolId),
  supabase.from('school_timetable_entries').select('id,class_id,subject_id,teacher_user_id,term_id,day_of_week,starts_at,ends_at,room,is_demo_data').eq('school_id',schoolId).order('day_of_week').order('starts_at'),
  supabase.from('school_term_reports').select('id,student_id,stream_id,term_id,report_number,qr_token,status,class_teacher_remarks,headteacher_remarks,next_term_starts_on,next_term_ends_on,results_snapshot,overall_percentage,overall_grade,published_at,learner_snapshot,school_snapshot,attendance_snapshot,competency_snapshot').eq('school_id',schoolId),
  supabase.from('school_academic_settings').select('report_grade_scale,primary_subject_policy,promotion_rules').eq('school_id',schoolId).maybeSingle(),
  supabase.from('schools').select('name,contact_phone,contact_email,address,district').eq('id',schoolId).maybeSingle(),
  supabase.from('student_attendance_records').select('id,student_id,attendance_date,session_type,status,remarks,is_demo_data').eq('school_id',schoolId),
  supabase.from('student_competency_observations').select('id,student_id,observed_on,competency,observation,progress_level').eq('school_id',schoolId),
  supabase.from('levels').select('code,name,next_level_code,is_cycle_final').order('ordinal')
 ])
 // Staff-directory failure remains non-fatal so academic-record access is not broadened.
 for(const result of [classes,years,terms,students,streams,offerings,assignments,assessments,enrolments,marks,lessons,reports,settings,school,attendance,competencies,levels])if(result.error)throw result.error
 const studentRows=(students.data||[]) as any[]
 const personIds=studentRows.map(x=>x.person_id)
 let people:any[]=[]
 if(personIds.length){
  const result=await supabase.from('persons').select('id,first_name,last_name,other_names,date_of_birth,sex').eq('school_id',schoolId).in('id',personIds)
  if(result.error)throw result.error
  people=result.data||[]
 }
 const personById=new Map(people.map(person=>[person.id,person]))
 const subjectIds=[...new Set((offerings.data||[]).map((row:any)=>row.subject_id))]
 let subjects:any[]=[]
 if(subjectIds.length){
  const result=await supabase.from('curriculum_subjects').select('id,name,code').in('id',subjectIds).order('name')
  if(result.error)throw result.error
  subjects=result.data||[]
 }
 const learners=await Promise.all(studentRows.map(async student=>{
  const signed=student.passport_photo_path?await supabase.storage.from('learner-passport-photos').createSignedUrl(student.passport_photo_path,3600):{data:null}
  return {...student,passport_photo_url:signed.data?.signedUrl||null,person:personById.get(student.person_id)}
 }))
 let branding:any=null
 if(school.data){
  const result=await supabase.from('school_branding').select('logo_url').eq('school_id',schoolId).maybeSingle()
  branding=result.data
 }
 return {
  classes:classes.data||[],streams:streams.data||[],years:years.data||[],terms:terms.data||[],
  students:learners,staff:staff.data||[],subjects,assignments:assignments.data||[],
  assessments:assessments.data||[],enrolments:enrolments.data||[],marks:marks.data||[],
  lessons:lessons.data||[],reports:reports.data||[],settings:settings.data||null,
  school:school.data||null,branding,attendance:attendance.data||[],
  competencies:competencies.data||[],levels:levels.data||[]
 }
}

export async function getAcademicWorkflowUserId(){
 const {data,error}=await supabase.auth.getUser()
 if(error)throw error
 return data.user?.id||null
}

export async function createLearnerPhotoSignedUrl(path:string){
 const {data,error}=await supabase.storage.from('learner-passport-photos').createSignedUrl(path,3600)
 if(error)throw error
 return data?.signedUrl||''
}

export async function saveAcademicTermReport(payload:Record<string,any>){
 const result=await supabase.from('school_term_reports').upsert(payload,{onConflict:'school_id,student_id,term_id'}).select('id,student_id,term_id,report_number,qr_token,status,class_teacher_remarks,headteacher_remarks,next_term_starts_on,next_term_ends_on,results_snapshot,overall_percentage,overall_grade,published_at,learner_snapshot,school_snapshot,attendance_snapshot,competency_snapshot').single()
 if(result.error)throw result.error
 return result.data
}

export async function publishSchoolAssessment(schoolId:string,assessmentId:string){
 const {error}=await supabase.from('school_assessments').update({status:'published'}).eq('id',assessmentId).eq('school_id',schoolId)
 if(error)throw error
}
