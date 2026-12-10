import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../../lib/supabase'

type Props = { schoolId: string; studentId: string }
type Row = Record<string, any>

const panel = 'rounded-xl border border-slate-200 bg-white p-3'
const label = 'text-[11px] font-semibold uppercase tracking-wide text-slate-500'

export default function StudentHistoricalRecord({ schoolId, studentId }: Props) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [enrolments, setEnrolments] = useState<Row[]>([])
  const [reports, setReports] = useState<Row[]>([])
  const [promotions, setPromotions] = useState<Row[]>([])
  const [attendance, setAttendance] = useState<Row[]>([])
  const [assessments, setAssessments] = useState<Row[]>([])
  const [marks, setMarks] = useState<Row[]>([])
  const [markChanges, setMarkChanges] = useState<Row[]>([])
  const [years, setYears] = useState<Row[]>([])
  const [terms, setTerms] = useState<Row[]>([])
  const [classes, setClasses] = useState<Row[]>([])
  const [streams, setStreams] = useState<Row[]>([])
  const [subjects, setSubjects] = useState<Row[]>([])

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const results = await Promise.all([
          supabase.from('school_student_enrolments').select('id,academic_year_id,class_id,stream_id,term_id,status,enrolled_on,created_at,roll_number').eq('school_id', schoolId).eq('student_id', studentId).order('enrolled_on', { ascending: true }),
          supabase.from('school_term_reports').select('id,academic_year_id,class_id,term_id,status,report_number,overall_percentage,overall_grade,class_teacher_remarks,director_of_studies_remarks,headteacher_remarks,results_snapshot,attendance_snapshot,learner_snapshot,published_at').eq('school_id', schoolId).eq('student_id', studentId),
          supabase.from('school_learner_promotion_decisions').select('id,from_academic_year_id,to_academic_year_id,from_class_id,to_class_id,from_term_id,decision,annual_average,calculation_method,passmark,decision_note,approved_at,created_at').eq('school_id', schoolId).eq('student_id', studentId).order('created_at'),
          supabase.from('student_attendance_records').select('id,attendance_date,session_type,status,remarks,is_demo_data').eq('school_id', schoolId).eq('student_id', studentId).order('attendance_date'),
          supabase.from('school_assessment_marks').select('id,assessment_id,score,remarks,updated_at').eq('school_id', schoolId).eq('student_id', studentId),
          supabase.from('school_assessments').select('id,academic_year_id,term_id,class_id,subject_id,title,assessment_type,max_score,status').eq('school_id', schoolId),
          supabase.from('school_assessment_mark_history').select('id,assessment_id,previous_score,new_score,previous_remarks,new_remarks,changed_at').eq('school_id', schoolId).eq('student_id', studentId).order('changed_at', { ascending: false }),
          supabase.from('academic_years').select('id,name').eq('school_id', schoolId),
          supabase.from('terms').select('id,number').eq('school_id', schoolId),
          supabase.from('classes').select('id,name,level_code').eq('school_id', schoolId),
          supabase.from('streams').select('id,name').eq('school_id', schoolId),
          supabase.from('curriculum_subjects').select('id,name,code')
        ])
        const failed = results.find(result => result.error)?.error
        if (failed) throw failed
        if (!active) return
        setEnrolments(results[0].data || [])
        setReports(results[1].data || [])
        setPromotions(results[2].data || [])
        setAttendance(results[3].data || [])
        setMarks(results[4].data || [])
        setAssessments(results[5].data || [])
        setMarkChanges(results[6].data || [])
        setYears(results[7].data || [])
        setTerms(results[8].data || [])
        setClasses(results[9].data || [])
        setStreams(results[10].data || [])
        setSubjects(results[11].data || [])
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load the learner historical record.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [schoolId, studentId])

  const yearMap = useMemo(() => new Map(years.map(row => [row.id, row.name])), [years])
  const termMap = useMemo(() => new Map(terms.map(row => [row.id, Number(row.number)])), [terms])
  const classMap = useMemo(() => new Map(classes.map(row => [row.id, row.name])), [classes])
  const streamMap = useMemo(() => new Map(streams.map(row => [row.id, row.name])), [streams])
  const subjectMap = useMemo(() => new Map(subjects.map(row => [row.id, row.name])), [subjects])
  const assessmentMap = useMemo(() => new Map(assessments.map(row => [row.id, row])), [assessments])
  const reportMap = useMemo(() => new Map(reports.map(row => [row.term_id, row])), [reports])
  const promotionMap = useMemo(() => new Map(promotions.map(row => [row.from_academic_year_id, row])), [promotions])

  const firstEnrolment = enrolments[0]
  const attendanceSummary = useMemo(() => {
    const counts = new Map<string, number>()
    for (const row of attendance) {
      const key = String(row.status || 'unmarked').toLowerCase()
      counts.set(key, (counts.get(key) || 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [attendance])

  const timeline = useMemo(() => {
    const grouped = new Map<string, { yearId: string; classId: string; streamId: string | null; enrolments: Row[] }>()
    for (const row of enrolments) {
      const key = [row.academic_year_id, row.class_id, row.stream_id || ''].join(':')
      if (!grouped.has(key)) grouped.set(key, { yearId: row.academic_year_id, classId: row.class_id, streamId: row.stream_id, enrolments: [] })
      grouped.get(key)!.enrolments.push(row)
    }
    return [...grouped.values()].sort((a, b) => String(yearMap.get(a.yearId)).localeCompare(String(yearMap.get(b.yearId)), undefined, { numeric: true }))
  }, [enrolments, yearMap])

  if (loading) return <p className="mt-3 text-xs text-slate-500">Loading the complete learner history…</p>
  if (error) return <p role="alert" className="mt-3 text-xs text-red-600">{error}</p>

  return <div className="mt-3 space-y-4">
    <section className={panel}>
      <p className={label}>First recorded admission</p>
      {firstEnrolment ? <>
        <p className="mt-1 text-sm font-extrabold">{yearMap.get(firstEnrolment.academic_year_id) || 'Academic year'} · {classMap.get(firstEnrolment.class_id) || 'Class unavailable'}</p>
        <p className="mt-1 text-xs text-slate-600">First enrolment date: {firstEnrolment.enrolled_on || 'Not recorded'} · Term {termMap.get(firstEnrolment.term_id) || 'not specified'}</p>
      </> : <p className="mt-1 text-xs text-slate-500">No enrolment history found.</p>}
    </section>

    <section className={panel}>
      <div className="flex items-center justify-between"><h4 className="text-sm font-extrabold">Class and promotion history</h4><span className="text-xs text-slate-500">{timeline.length} school-year placements</span></div>
      <div className="mt-3 space-y-3">
        {timeline.map((item, index) => {
          const yearName = yearMap.get(item.yearId) || 'Academic year'
          const decision = promotionMap.get(item.yearId)
          const termRows = item.enrolments.filter(row => row.term_id)
          const finalStatus = item.enrolments.find(row => !row.term_id)?.status
          const next = timeline[index + 1]
          return <div key={item.yearId + item.classId + (item.streamId || '')} className="border-l-2 border-slate-200 pl-3">
            <p className="text-xs font-extrabold">{yearName} · {classMap.get(item.classId) || 'Class unavailable'} {item.streamId ? '· ' + (streamMap.get(item.streamId) || '') : ''}</p>
            <p className="mt-1 text-[11px] text-slate-500">{termRows.length} term enrolment record(s){finalStatus ? ' · Year-end: ' + finalStatus : ''}</p>
            {decision ? <p className="mt-1 text-[11px] text-slate-700">Decision: <b className="capitalize">{decision.decision}</b>{decision.annual_average !== null ? ' · Annual average ' + Number(decision.annual_average).toFixed(1) + '%' : ''}{decision.decision_note ? ' · ' + decision.decision_note : ''}</p> : next ? <p className="mt-1 text-[11px] text-amber-700">Next-year placement exists, but no formal promotion decision was found.</p> : null}
          </div>
        })}
      </div>
    </section>

    <section className={panel}>
      <h4 className="text-sm font-extrabold">Term marks and report cards</h4>
      {timeline.map(item => item.enrolments.filter(row => row.term_id).map(row => {
        const termNo = termMap.get(row.term_id)
        const report = reportMap.get(row.term_id)
        const termAssessments = assessments.filter(a => a.term_id === row.term_id && a.class_id === row.class_id)
        const termMarks = marks.filter(mark => termAssessments.some(a => a.id === mark.assessment_id))
        return <div key={row.id} className="mt-3 rounded-lg bg-slate-50 p-2">
          <p className="text-xs font-bold">{yearMap.get(row.academic_year_id)} · {classMap.get(row.class_id)} · Term {termNo || '—'}</p>
          {report ? <p className="mt-1 text-[11px] text-slate-600">Report: {report.report_number || 'Recorded'} · {report.overall_percentage === null ? 'Average not recorded' : Number(report.overall_percentage).toFixed(1) + '%'} · {report.overall_grade || 'No grade'} · {report.status}</p> : <p className="mt-1 text-[11px] text-amber-700">No term report linked.</p>}
          {termMarks.length ? <div className="mt-2 space-y-1">{termMarks.map(mark => {
            const assessment = assessmentMap.get(mark.assessment_id)
            return <div key={mark.id} className="flex justify-between gap-2 text-[11px]"><span>{subjectMap.get(assessment?.subject_id) || assessment?.title || 'Assessment'}{assessment?.title ? ' · ' + assessment.title : ''}</span><b>{mark.score}{assessment?.max_score ? ' / ' + assessment.max_score : ''}</b></div>
          })}</div> : <p className="mt-1 text-[11px] text-slate-500">No individual assessment marks linked for this term.</p>}
          {report?.class_teacher_remarks ? <p className="mt-1 text-[11px] text-slate-600">Teacher: {report.class_teacher_remarks}</p> : null}
          {report?.headteacher_remarks ? <p className="mt-1 text-[11px] text-slate-600">Headteacher: {report.headteacher_remarks}</p> : null}
        </div>
      })) }
    </section>

    <section className={panel}>
      <div className="flex items-center justify-between"><h4 className="text-sm font-extrabold">Mark correction history</h4><span className="text-xs text-slate-500">{markChanges.length} changes</span></div>
      {markChanges.length ? <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">{markChanges.map(change => <div key={change.id} className="border-t border-slate-100 py-2 text-[11px]"><p><b>{change.previous_score ?? '—'} → {change.new_score ?? '—'}</b> · {new Date(change.changed_at).toLocaleString()}</p>{change.previous_remarks || change.new_remarks ? <p className="text-slate-500">Remarks: {change.previous_remarks || '—'} → {change.new_remarks || '—'}</p> : null}</div>)}</div> : <p className="mt-2 text-xs text-slate-500">No mark corrections have been logged.</p>}
    </section>

    <section className={panel}>
      <div className="flex items-center justify-between"><h4 className="text-sm font-extrabold">Attendance history</h4><span className="text-xs text-slate-500">{attendance.length.toLocaleString()} entries</span></div>
      <div className="mt-2 flex flex-wrap gap-2">{attendanceSummary.map(([status, count]) => <span key={status} className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] capitalize">{status}: <b>{count}</b></span>)}</div>
      <div className="mt-3 max-h-52 space-y-1 overflow-y-auto">{attendance.slice().reverse().map(row => <div key={row.id} className="flex justify-between gap-2 border-t border-slate-100 py-1 text-[11px]"><span>{row.attendance_date} · {row.session_type || 'School'}</span><b className="capitalize">{row.status}</b></div>)}</div>
      {!attendance.length ? <p className="mt-2 text-xs text-slate-500">No attendance records found.</p> : null}
    </section>
  </div>
}
