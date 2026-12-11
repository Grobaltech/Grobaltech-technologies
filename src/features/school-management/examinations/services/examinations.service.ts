import { supabase } from '../../../../lib/supabase'

export type SchoolAssessmentInput = {
  class_id: string
  subject_id: string
  academic_year_id: string
  term_id: string
  title: string
  assessment_type: string
  max_score: string | number
  weight: string | number
  scheduled_on: string
}

export async function insertSchoolAssessment(schoolId: string, exam: SchoolAssessmentInput) {
  const title = exam.title.trim()
  const maxScore = Number(exam.max_score)
  const weight = Number(exam.weight)
  if (!schoolId || !exam.class_id || !exam.subject_id || !exam.academic_year_id || !exam.term_id) {
    throw new Error('Choose the school, class, subject, academic year and term.')
  }
  if (!title) throw new Error('Enter an assessment title.')
  if (!['beginning_of_term','midterm','end_of_term'].includes(exam.assessment_type)) throw new Error('Choose beginning-of-term, midterm or end-of-term examination.')
  if (maxScore !== 100) throw new Error('School term examinations must be marked out of 100.')
  if (!Number.isFinite(weight) || weight !== 100) throw new Error('Each term examination uses a 100% weight.')
  const duplicate = await supabase.from('school_assessments').select('id').eq('school_id',schoolId).eq('class_id',exam.class_id).eq('subject_id',exam.subject_id).eq('academic_year_id',exam.academic_year_id).eq('term_id',exam.term_id).eq('assessment_type',exam.assessment_type).limit(1)
  if (duplicate.error) throw duplicate.error
  if (duplicate.data?.length) throw new Error('This examination has already been created for the selected subject, class and term.')
  const auth = await supabase.auth.getUser()
  if (auth.error) throw auth.error
  const { error } = await supabase.from('school_assessments').insert({
    school_id: schoolId,
    ...exam,
    title,
    max_score: maxScore,
    weight,
    scheduled_on: exam.scheduled_on || null,
    created_by: auth.data.user?.id || null,
  })
  if (error) throw error
}

export async function saveSchoolAssessmentMarks(input: {
  schoolId: string
  assessmentId: string
  maxScore: number
  learners: { student_id: string }[]
  scores: Record<string, { score: string; remarks: string }>
}) {
  if (!input.schoolId || !input.assessmentId) throw new Error('Select a school assessment.')
  const assessmentResult = await supabase
    .from('school_assessments')
    .select('id,max_score,status')
    .eq('id', input.assessmentId)
    .eq('school_id', input.schoolId)
    .single()
  if (assessmentResult.error) throw assessmentResult.error
  const maxScore = Number(assessmentResult.data.max_score)
  if (!Number.isFinite(maxScore) || maxScore <= 0) throw new Error('The assessment maximum mark is invalid.')

  const auth = await supabase.auth.getUser()
  if (auth.error) throw auth.error
  const enteredBy = auth.data.user?.id || null
  const rows = input.learners
    .filter(learner => input.scores[learner.student_id]?.score !== undefined && input.scores[learner.student_id]?.score.trim() !== '')
    .map(learner => {
      const score = Number(input.scores[learner.student_id].score)
      if (!Number.isFinite(score) || score < 0 || score > maxScore) {
        throw new Error('Every mark must be a valid number between zero and the assessment maximum.')
      }
      return {
        school_id: input.schoolId,
        assessment_id: input.assessmentId,
        student_id: learner.student_id,
        score,
        remarks: input.scores[learner.student_id].remarks.trim() || null,
        entered_by: enteredBy,
        updated_at: new Date().toISOString(),
      }
    })
  if (!rows.length) throw new Error('Enter at least one mark.')
  const result = await supabase.from('school_assessment_marks').upsert(rows, {
    onConflict: 'school_id,assessment_id,student_id',
  })
  if (result.error) throw result.error
  if (['draft','open'].includes(assessmentResult.data.status)) {
    const statusUpdate = await supabase.from('school_assessments')
      .update({ status: 'marked' })
      .eq('id', input.assessmentId)
      .eq('school_id', input.schoolId)
    if (statusUpdate.error) throw statusUpdate.error
  }
  // Later workflow stages are preserved, while mark corrections remain editable.
  // The database audit trigger records every change.
}

async function transitionSchoolAssessment(schoolId:string,assessmentId:string,status:string) {
  if(!schoolId||!assessmentId)throw new Error('Select an examination.')
  const {error}=await supabase.from('school_assessments')
    .update({status})
    .eq('id',assessmentId)
    .eq('school_id',schoolId)
  if(error)throw error
}

export async function submitSchoolAssessment(schoolId:string,assessmentId:string) {
  const assessment=await supabase.from('school_assessments')
    .select('id,class_id,academic_year_id,term_id')
    .eq('school_id',schoolId).eq('id',assessmentId).single()
  if(assessment.error)throw assessment.error
  const [enrolments,marks]=await Promise.all([
    supabase.from('school_student_enrolments').select('student_id')
      .eq('school_id',schoolId).eq('class_id',assessment.data.class_id)
      .eq('academic_year_id',assessment.data.academic_year_id).eq('term_id',assessment.data.term_id).eq('status','active'),
    supabase.from('school_assessment_marks').select('student_id')
      .eq('school_id',schoolId).eq('assessment_id',assessmentId)
  ])
  if(enrolments.error)throw enrolments.error
  if(marks.error)throw marks.error
  const entered=new Set((marks.data||[]).map(row=>row.student_id))
  const missing=(enrolments.data||[]).filter(row=>!entered.has(row.student_id))
  if(missing.length)throw new Error('Cannot submit yet. '+missing.length+' learner mark(s) are still missing.')
  if(!enrolments.data?.length)throw new Error('There are no active learners enrolled in this examination class and term.')
  await transitionSchoolAssessment(schoolId,assessmentId,'submitted')
}
export async function reviewSchoolAssessment(schoolId:string,assessmentId:string) {
  await transitionSchoolAssessment(schoolId,assessmentId,'dos_reviewed')
}
export async function approveSchoolAssessment(schoolId:string,assessmentId:string) {
  await transitionSchoolAssessment(schoolId,assessmentId,'approved')
}
export async function returnSchoolAssessmentForCorrection(schoolId:string,assessmentId:string) {
  await transitionSchoolAssessment(schoolId,assessmentId,'marked')
}
export async function publishSchoolAssessment(schoolId: string, assessmentId: string) {
  await transitionSchoolAssessment(schoolId,assessmentId,'published')
}

export async function saveAcademicTermReport(payload: Record<string, any>) {
  if (!payload.school_id || !payload.student_id || !payload.term_id) {
    throw new Error('A school, learner and term are required for a report.')
  }
  const result = await supabase.from('school_term_reports')
    .upsert(payload, { onConflict: 'school_id,student_id,term_id' })
    .select('id,student_id,term_id,report_number,qr_token,status,class_teacher_remarks,director_of_studies_remarks,headteacher_remarks,next_term_starts_on,next_term_ends_on,next_term_fees_note,stream_position,stream_population,class_position,class_population,exam_column_totals,results_snapshot,overall_percentage,overall_grade,published_at,published_by,learner_snapshot,school_snapshot,attendance_snapshot,competency_snapshot')
    .single()
  if (result.error) throw result.error
  return result.data
}
