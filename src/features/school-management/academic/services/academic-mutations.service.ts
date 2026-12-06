import { supabase } from '../../../../lib/supabase'

export async function saveSchoolPromotionRules(schoolId:string,rules:{minimum_average:number;require_all_subjects:boolean}){
 const {error}=await supabase.from('school_academic_settings').upsert({school_id:schoolId,promotion_rules:rules,updated_at:new Date().toISOString()},{onConflict:'school_id'})
 if(error)throw error
}
export async function saveSchoolGradeScale(schoolId:string,gradeScale:any[]){
 const {error}=await supabase.from('school_academic_settings').upsert({school_id:schoolId,report_grade_scale:gradeScale,updated_at:new Date().toISOString()},{onConflict:'school_id'})
 if(error)throw error
}
export async function saveAcademicEnrolment(schoolId:string,enrol:{student_id:string;class_id:string;stream_id:string;academic_year_id:string;term_id:string}){
 const {error}=await supabase.from('school_student_enrolments').upsert({school_id:schoolId,...enrol,status:'active'},{onConflict:'school_id,student_id,academic_year_id,term_id'})
 if(error)throw error
}
export async function saveAcademicTeacherAssignment(schoolId:string,teacher:{teacher_user_id:string;class_id:string;subject_id:string;academic_year_id:string;is_class_teacher:boolean}){
 const {error}=await supabase.from('school_teacher_assignments').upsert({school_id:schoolId,...teacher},{onConflict:'school_id,teacher_user_id,class_id,subject_id,academic_year_id'})
 if(error)throw error
}
export async function insertAcademicTimetableLesson(input:{schoolId:string;classId:string;subjectId:string;teacherUserId:string;academicYearId:string;termId:string;dayOfWeek:number;startsAt:string;endsAt:string;room:string}){
 const {error}=await supabase.from('school_timetable_entries').insert({school_id:input.schoolId,class_id:input.classId,subject_id:input.subjectId,teacher_user_id:input.teacherUserId,academic_year_id:input.academicYearId,term_id:input.termId,day_of_week:input.dayOfWeek,starts_at:input.startsAt,ends_at:input.endsAt,room:input.room||null})
 if(error)throw error
}
export async function insertSchoolAssessment(schoolId:string,exam:{class_id:string;subject_id:string;academic_year_id:string;term_id:string;title:string;assessment_type:string;max_score:string|number;weight:string|number;scheduled_on:string}){
 const auth=await supabase.auth.getUser()
 if(auth.error)throw auth.error
 const {error}=await supabase.from('school_assessments').insert({school_id:schoolId,...exam,max_score:Number(exam.max_score),weight:Number(exam.weight),scheduled_on:exam.scheduled_on||null,created_by:auth.data.user?.id||null})
 if(error)throw error
}
export async function saveSchoolAssessmentMarks(input:{schoolId:string;assessmentId:string;maxScore:number;learners:{student_id:string}[];scores:Record<string,{score:string;remarks:string}>}){
 const auth=await supabase.auth.getUser()
 if(auth.error)throw auth.error
 const enteredBy=auth.data.user?.id||null
 const rows=input.learners.filter(x=>input.scores[x.student_id]?.score!=='').map(x=>({school_id:input.schoolId,assessment_id:input.assessmentId,student_id:x.student_id,score:Number(input.scores[x.student_id].score),remarks:input.scores[x.student_id].remarks||null,entered_by:enteredBy,updated_at:new Date().toISOString()}))
 if(!rows.length)throw new Error('Enter at least one mark.')
 if(rows.some(x=>x.score<0||x.score>input.maxScore))throw new Error('A mark is outside the allowed score range.')
 const result=await supabase.from('school_assessment_marks').upsert(rows,{onConflict:'school_id,assessment_id,student_id'})
 if(result.error)throw result.error
 const statusUpdate=await supabase.from('school_assessments').update({status:'marked'}).eq('id',input.assessmentId).eq('school_id',input.schoolId)
 if(statusUpdate.error)throw new Error('Marks were saved, but the assessment status could not be updated: '+statusUpdate.error.message)
}
