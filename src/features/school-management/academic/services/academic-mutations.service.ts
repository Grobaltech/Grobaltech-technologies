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

export { insertSchoolAssessment, saveSchoolAssessmentMarks } from '../../examinations/services/examinations.service'
export { insertAcademicTimetableLesson } from '../../timetable/services/timetable.service'
