import { supabase } from '../../../../lib/supabase'

const PAGE_SIZE = 500
const ID_BATCH_SIZE = 100

async function readPaged<T>(buildQuery:(from:number,to:number)=>any):Promise<T[]> {
  const rows:T[]=[]
  for(let offset=0;;offset+=PAGE_SIZE){
    const {data,error}=await buildQuery(offset,offset+PAGE_SIZE-1)
    if(error)throw error
    rows.push(...((data||[]) as T[]))
    if((data||[]).length<PAGE_SIZE)break
  }
  return rows
}

export async function loadAcademicWorkflowData(schoolId:string){
 const [classes,streams,streamSettings,years,terms,students,staff,offerings,assignments,settings,school,levels]=await Promise.all([
  supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('name'),
  supabase.from('streams').select('id,class_id,name,academic_year_id,active,sort_order').order('sort_order').eq('school_id',schoolId).order('name'),
  supabase.from('school_class_stream_settings').select('class_id,academic_year_id,stream_count,stream_names').eq('school_id',schoolId),
  supabase.from('academic_years').select('id,name,starts_on,ends_on').eq('school_id',schoolId).order('starts_on',{ascending:false}),
  supabase.from('terms').select('id,academic_year_id,number,starts_on,ends_on').eq('school_id',schoolId).order('number'),
  readPaged<any>((from,to)=>supabase.from('students')
    .select('id,person_id,admission_no,passport_photo_path,person:persons!students_person_id_school_id_fkey(id,first_name,last_name,other_names,date_of_birth,sex)')
    .eq('school_id',schoolId).order('id').range(from,to)),
  supabase.rpc('platform_list_school_members',{p_school_id:schoolId}),
  supabase.from('school_subject_offerings').select('subject_id,cycle_code').eq('school_id',schoolId).eq('enabled',true),
  supabase.from('school_teacher_assignments').select('id,teacher_user_id,class_id,subject_id,academic_year_id,is_class_teacher,is_demo_data').eq('school_id',schoolId).eq('active',true),
  supabase.from('school_academic_settings').select('report_grade_scale,primary_subject_policy,promotion_rules').eq('school_id',schoolId).maybeSingle(),
  supabase.from('schools').select('name,contact_phone,contact_email,address,district').eq('id',schoolId).maybeSingle(),
  supabase.from('levels').select('code,name,next_level_code,is_cycle_final,cycle_code').order('ordinal')
 ])
 for(const result of [classes,streams,streamSettings,years,terms,staff,offerings,assignments,settings,school,levels])if(result.error)throw result.error

 const studentRows=(students||[]) as any[]
 const learners=studentRows.map(student=>({...student,passport_photo_url:null}))
 const subjectIds=[...new Set((offerings.data||[]).map((row:any)=>row.subject_id).filter(Boolean))]
 const subjectBatches=Array.from({length:Math.ceil(subjectIds.length/ID_BATCH_SIZE)},(_,i)=>subjectIds.slice(i*ID_BATCH_SIZE,(i+1)*ID_BATCH_SIZE))
 const subjectResults=await Promise.all(subjectBatches.map(ids=>
  supabase.from('curriculum_subjects').select('id,name,code').in('id',ids).order('name')
 ))
 const subjectError=subjectResults.find(result=>result.error)?.error
 if(subjectError)throw subjectError
 const subjects=subjectResults.flatMap(result=>result.data||[])
 let branding:any=null
 if(school.data){
  const result=await supabase.from('school_branding').select('logo_url').eq('school_id',schoolId).maybeSingle()
  if(result.error)throw result.error
  branding=result.data
 }
 return {
  classes:classes.data||[],streams:streams.data||[],streamSettings:streamSettings.data||[],years:years.data||[],terms:terms.data||[],
  students:learners,staff:staff.data||[],subjects,assignments:assignments.data||[],
  settings:settings.data||null,school:school.data||null,branding,
  levels:levels.data||[]
 }
}

/**
 * Loads one selected academic year and term only. Historic records stay in the
 * database and are loaded on demand when the user changes the report period.
 */
export async function loadAcademicPeriodData(schoolId:string,yearId:string,termId:string){
 const termResult=termId
  ? await supabase.from('terms').select('id,starts_on,ends_on,academic_year_id').eq('school_id',schoolId).eq('id',termId).maybeSingle()
  : {data:null,error:null}
 if(termResult.error)throw termResult.error
 const term=termResult.data
 const [enrolments,assessments,lessons,reports,attendance,competencies]=await Promise.all([
  readPaged<any>((from,to)=>supabase.from('school_student_enrolments')
    .select('id,student_id,class_id,stream_id,academic_year_id,term_id,status')
    .eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId).eq('status','active')
    .order('id').range(from,to)),
  readPaged<any>((from,to)=>supabase.from('school_assessments')
    .select('id,class_id,subject_id,academic_year_id,term_id,title,assessment_type,max_score,weight,status')
    .eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId)
    .order('created_at',{ascending:false}).range(from,to)),
  readPaged<any>((from,to)=>supabase.from('school_timetable_entries')
    .select('id,class_id,subject_id,teacher_user_id,term_id,day_of_week,starts_at,ends_at,room,is_demo_data')
    .eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId)
    .order('day_of_week').order('starts_at').range(from,to)),
  readPaged<any>((from,to)=>supabase.from('school_term_reports')
    .select('id,student_id,stream_id,term_id,report_number,qr_token,status,class_teacher_remarks,director_of_studies_remarks,headteacher_remarks,next_term_starts_on,next_term_ends_on,next_term_fees_note,stream_position,stream_population,class_position,class_population,exam_column_totals,results_snapshot,overall_percentage,overall_grade,published_at,published_by,learner_snapshot,school_snapshot,attendance_snapshot,competency_snapshot')
    .eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId).order('created_at',{ascending:false}).range(from,to)),
  term?readPaged<any>((from,to)=>supabase.from('student_attendance_records')
    .select('id,student_id,attendance_date,session_type,status,remarks,is_demo_data')
    .eq('school_id',schoolId).gte('attendance_date',term.starts_on).lte('attendance_date',term.ends_on)
    .order('id').range(from,to)):Promise.resolve([]),
  term?readPaged<any>((from,to)=>supabase.from('student_competency_observations')
    .select('id,student_id,observed_on,competency,observation,progress_level')
    .eq('school_id',schoolId).gte('observed_on',term.starts_on).lte('observed_on',term.ends_on)
    .order('id').range(from,to)):Promise.resolve([])
 ])
 const assessmentRows=assessments as any[]
 const assessmentIds=assessmentRows.filter(a=>!termId||a.term_id===termId).map(a=>a.id)
 const assessmentBatches=Array.from({length:Math.ceil(assessmentIds.length/50)},(_,i)=>assessmentIds.slice(i*50,(i+1)*50))
 const markResults=await Promise.all(assessmentBatches.map(ids=>
  readPaged<any>((from,to)=>supabase.from('school_assessment_marks')
    .select('id,assessment_id,student_id,score,remarks').eq('school_id',schoolId)
    .in('assessment_id',ids).order('id').range(from,to))
 ))
 const marks=markResults.flat()
 return {enrolments,assessments,marks,lessons,reports,attendance,competencies}
}

export async function loadAcademicReportCohort(schoolId:string,yearId:string,termId:string,classId:string){
 return readPaged<any>((from,to)=>supabase.from('school_student_enrolments')
  .select('id,student_id,class_id,stream_id,academic_year_id,term_id,status')
  .eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId)
  .eq('class_id',classId).eq('status','active').order('student_id').range(from,to))
}

export async function loadAcademicAssessmentEnrolments(schoolId:string,classId:string,yearId:string,termId:string){
 return readPaged<any>((from,to)=>supabase.from('school_student_enrolments')
  .select('id,student_id,class_id,stream_id,academic_year_id,term_id,status')
  .eq('school_id',schoolId).eq('class_id',classId).eq('academic_year_id',yearId)
  .eq('term_id',termId).eq('status','active').order('student_id').range(from,to))
}

export async function loadAcademicAssessmentMarks(schoolId:string,assessmentId:string){
 return readPaged<any>((from,to)=>supabase.from('school_assessment_marks')
  .select('id,assessment_id,student_id,score,remarks').eq('school_id',schoolId)
  .eq('assessment_id',assessmentId).order('id').range(from,to))
}


export async function loadLearnerAnnualAssessmentData(schoolId:string,yearId:string,classId:string,studentId:string){
 const [terms,assessments]=await Promise.all([
  supabase.from('terms').select('id,number').eq('school_id',schoolId).eq('academic_year_id',yearId).order('number'),
  supabase.from('school_assessments')
   .select('id,class_id,subject_id,academic_year_id,term_id,title,assessment_type,max_score,weight,status')
   .eq('school_id',schoolId).eq('academic_year_id',yearId).eq('class_id',classId)
   .order('term_id').order('subject_id')
 ])
 if(terms.error)throw terms.error
 if(assessments.error)throw assessments.error
 const ids=(assessments.data||[]).map((item:any)=>item.id)
 const marks=ids.length?await supabase.from('school_assessment_marks').select('id,assessment_id,student_id,score,remarks')
  .eq('school_id',schoolId).eq('student_id',studentId).in('assessment_id',ids):{data:[],error:null}
 if(marks.error)throw marks.error
 return {terms:terms.data||[],assessments:assessments.data||[],marks:marks.data||[]}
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

export { saveAcademicTermReport, publishSchoolAssessment } from '../../examinations/services/examinations.service'


/** Small timetable landing query: do not fetch student histories or all-year assignments. */
export async function loadTimetableIndexData(schoolId:string){
 const [classes,years]=await Promise.all([
  supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('name'),
  supabase.from('academic_years').select('id,name,starts_on,ends_on').eq('school_id',schoolId).order('starts_on',{ascending:false})
 ])
 if(classes.error)throw classes.error
 if(years.error)throw years.error
 return {classes:classes.data||[],years:years.data||[]}
}

/** Load only the selected academic year's timetable setup and teacher coverage. */
export async function loadTimetableYearData(schoolId:string,yearId:string){
 const [streams,terms,staff,offerings,assignments]=await Promise.all([
  supabase.from('streams').select('id,class_id,name,academic_year_id,active,sort_order').eq('school_id',schoolId).order('sort_order').order('name'),
  supabase.from('terms').select('id,academic_year_id,number,starts_on,ends_on').eq('school_id',schoolId).eq('academic_year_id',yearId).order('number'),
  supabase.rpc('platform_list_school_members',{p_school_id:schoolId}),
  supabase.from('school_subject_offerings').select('subject_id,cycle_code').eq('school_id',schoolId).eq('enabled',true),
  supabase.from('school_teacher_assignments').select('id,teacher_user_id,class_id,subject_id,academic_year_id,is_class_teacher,active,is_demo_data').eq('school_id',schoolId).eq('academic_year_id',yearId).eq('active',true)
 ])
 for(const result of [streams,terms,staff,offerings,assignments])if(result.error)throw result.error
 const subjectIds=[...new Set((offerings.data||[]).map((row:any)=>row.subject_id).filter(Boolean))]
 const subjectsResult=subjectIds.length
  ? await supabase.from('curriculum_subjects').select('id,name,code').in('id',subjectIds).order('name')
  : {data:[],error:null}
 if(subjectsResult.error)throw subjectsResult.error
 return {streams:streams.data||[],terms:terms.data||[],staff:staff.data||[],subjects:subjectsResult.data||[],assignments:assignments.data||[]}
}

/** Retrieve timetable lessons for one selected term only. */
export async function loadTimetableTermLessons(schoolId:string,yearId:string,termId:string){
 const {data,error}=await supabase.from('school_timetable_entries')
  .select('id,class_id,stream_id,subject_id,teacher_user_id,term_id,day_of_week,starts_at,ends_at,room,is_demo_data')
  .eq('school_id',schoolId).eq('academic_year_id',yearId).eq('term_id',termId)
  .order('day_of_week').order('starts_at')
 if(error)throw error
 return data||[]
}
