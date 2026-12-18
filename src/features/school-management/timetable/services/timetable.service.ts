import { supabase } from '../../../../lib/supabase'

export type TimetableLessonInput = {
  schoolId:string; classId:string; subjectId:string; teacherUserId:string
  academicYearId:string; termId:string; dayOfWeek:number
  startsAt:string; endsAt:string; room:string; streamId?:string|null
}

export async function insertAcademicTimetableLesson(input:TimetableLessonInput) {
  if(!input.schoolId||!input.classId||!input.subjectId||!input.teacherUserId||!input.academicYearId||!input.termId)
    throw new Error('Choose the school, class, subject, teacher, academic year and term.')
  if(!Number.isInteger(input.dayOfWeek)||input.dayOfWeek<1||input.dayOfWeek>6)
    throw new Error('Choose a valid school day from Monday to Saturday.')
  const timePattern=/^(?:[01]\d|2[0-3]):[0-5]\d$/
  if(!timePattern.test(input.startsAt)||!timePattern.test(input.endsAt)||input.endsAt<=input.startsAt)
    throw new Error('Lesson end time must be later than its start time.')
  const {error}=await supabase.from('school_timetable_entries').insert({
    school_id:input.schoolId,class_id:input.classId,stream_id:input.streamId||null,
    subject_id:input.subjectId,teacher_user_id:input.teacherUserId,
    academic_year_id:input.academicYearId,term_id:input.termId,day_of_week:input.dayOfWeek,
    starts_at:input.startsAt,ends_at:input.endsAt,room:input.room.trim()||null,
  })
  if(error)throw error
}

export async function insertGeneratedTimetableLessons(input:{schoolId:string;academicYearId:string;termId:string;lessons:{classId:string;streamId:string|null;subjectId:string;teacherUserId:string;dayOfWeek:number;startsAt:string;endsAt:string;room?:string}[]}) {
  const rows=input.lessons.map(lesson=>({
    school_id:input.schoolId,class_id:lesson.classId,stream_id:lesson.streamId,
    subject_id:lesson.subjectId,teacher_user_id:lesson.teacherUserId,
    academic_year_id:input.academicYearId,term_id:input.termId,day_of_week:lesson.dayOfWeek,
    starts_at:lesson.startsAt,ends_at:lesson.endsAt,room:lesson.room||null,status:'draft',
  }))
  for(let offset=0;offset<rows.length;offset+=100){
    const {error}=await supabase.from('school_timetable_entries').insert(rows.slice(offset,offset+100))
    if(error)throw error
  }
}

export async function publishSchoolTimetableDraft(input:{schoolId:string;academicYearId:string;termId:string}){
 const {error}=await supabase.from('school_timetable_entries').update({status:'published'})
  .eq('school_id',input.schoolId).eq('academic_year_id',input.academicYearId)
  .eq('term_id',input.termId).eq('status','draft')
 if(error)throw error
}
