import { QRCodeSVG } from 'qrcode.react'
import Code39Barcode from '../reports/Code39Barcode'

type Props = {
  report: any
  child: any
  yearName: string
  termName: string
  className: string
  assessmentMarks?: any[]
  promotionDecision?: any | null
  nextClassName?: string
}

const displayDate = (value: string | null | undefined) => value
  ? new Date(value + (value.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })
  : '—'
const scoreText = (value: unknown) => value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? '—' : Number(value).toLocaleString('en', { maximumFractionDigits: 1 })
const subjectKey = (value: unknown) => {
  const name = String(value || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ')
  // Treat common naming variants as the same curriculum subject.
  if (name === 'english language' || name === 'language english') return 'english'
  if (name === 'social studies' || name === 'social studies sst' || name === 'sst') return 'sst'
  return name
}
const examColumn = (type: unknown, title: unknown): 'beginning_of_term' | 'midterm' | 'end_of_term' | null => {
  const value = (String(type || '') + ' ' + String(title || '')).toLowerCase().replace(/[-_]+/g, ' ')
  if (value.includes('beginning')) return 'beginning_of_term'
  if (value.includes('midterm') || value.includes('mid term')) return 'midterm'
  if (value.includes('end of term') || value.includes('end term') || value.includes('mock')) return 'end_of_term'
  return null
}

export default function ParentIssuedReportCard({ report, child, yearName, termName, className, assessmentMarks = [], promotionDecision = null, nextClassName = '' }: Props) {
  const learner = report.learner_snapshot || {}
  const school = report.school_snapshot || {}
  const rawResults = report.results_snapshot
  const snapshotSubjects = Array.isArray(rawResults) ? rawResults : Array.isArray(rawResults?.subjects) ? rawResults.subjects : Array.isArray(rawResults?.results) ? rawResults.results : []
  // Use the issued snapshot first, then fill any missing exam columns from the
  // learner's actual published assessments for this exact year and term.
  const subjectRows = new Map<string, any>()
  const mergeSubject = (name: string, id: unknown, values: Record<string, any>) => {
    const key = subjectKey(name)
    if (!key) return
    const existing = subjectRows.get(key) || {
      subject_id: id || key,
      subject_name: name,
      beginning_of_term: null,
      midterm: null,
      end_of_term: null,
    }
    // Prefer a fuller curriculum label when two records describe the same subject.
    if (name.length > String(existing.subject_name || '').length) existing.subject_name = name
    if (!existing.subject_id && id) existing.subject_id = id
    for (const column of ['beginning_of_term', 'midterm', 'end_of_term']) {
      if ((existing[column] === null || existing[column] === undefined || existing[column] === '') &&
          values[column] !== null && values[column] !== undefined && values[column] !== '') {
        existing[column] = values[column]
      }
    }
    subjectRows.set(key, existing)
  }
  snapshotSubjects.forEach((subject: any) => {
    const name = subject.subject_name || subject.subject || subject.learning_area || 'Subject'
    mergeSubject(name, subject.subject_id || subject.subject_code, {
      beginning_of_term: subject.beginning_of_term ?? null,
      midterm: subject.midterm ?? null,
      end_of_term: subject.end_of_term ?? null,
    })
  })
  assessmentMarks.forEach((mark: any) => {
    const column = examColumn(mark.assessmentType, mark.title)
    if (!column) return
    const name = mark.subjectName || mark.subject_name || mark.title || 'Subject'
    mergeSubject(name, mark.subjectId || mark.subject_id, { [column]: mark.score })
  })
  const subjects = [...subjectRows.values()]
  const attendanceRows = Array.isArray(report.attendance_snapshot)
    ? report.attendance_snapshot
    : report.attendance_snapshot ? [report.attendance_snapshot] : []
  const attendance = attendanceRows.reduce((total: any, row: any) => ({
    present: total.present + Number(row.present || 0),
    absent: total.absent + Number(row.absent || 0),
    late: total.late + Number(row.late || 0),
    sick: total.sick + Number(row.sick || 0),
    days: total.days + Number(row.days_recorded ?? row.total ?? 0),
  }), { present: 0, absent: 0, late: 0, sick: 0, days: 0 })
  const schoolName = school.name || child.schoolName || 'School'
  const schoolLogo = school.logo_url || school.logoUrl || child.logoUrl || child.logo_url || null
  const hasSimulatedMarks = subjects.some((subject: any) => /simulated historical mark|not an actual examination result/i.test(String(subject.remarks || ''))) || assessmentMarks.some((mark: any) => /simulated historical mark|not an actual examination result/i.test(String(mark.remarks || '')))
  const learnerName = [learner.first_name, learner.other_names, learner.last_name].filter(Boolean).join(' ') || learner.name || child.name
  const isTermThree = /term\s*3/i.test(termName) || Number(report.term_number) === 3
  const verificationUrl = report.qr_token ? window.location.origin + '/reports/verify/' + report.qr_token : ''
  const examColumns = [
    { key: 'beginning_of_term', label: 'Beginning-of-Term (/100)' },
    { key: 'midterm', label: 'Mid-Term (/100)' },
    { key: 'end_of_term', label: 'End-of-Term (/100)' },
  ] as const
  const summary = report.exam_column_totals || {}
  const columnValues = (key: typeof examColumns[number]['key']) => subjects.map((subject: any) => subject[key]).filter((value: any) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))).map(Number)
  const columnTotal = (key: typeof examColumns[number]['key']) => {
    const values = columnValues(key)
    const stored = summary[key]?.total
    return stored !== undefined && stored !== null ? Number(stored) : values.reduce((sum, value) => sum + value, 0)
  }
  const columnAverage = (key: typeof examColumns[number]['key']) => {
    const values = columnValues(key)
    const stored = summary[key]?.average
    return stored !== undefined && stored !== null ? Number(stored) : values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
  }
  return <>
    <style>{'@page { size: A4 portrait; margin: 8mm; } @media print { html, body { width: 210mm !important; min-height: 297mm !important; } body * { visibility: hidden !important; } .parent-issued-report-card, .parent-issued-report-card * { visibility: visible !important; } .parent-issued-report-card { position: absolute !important; left: 0 !important; top: 0 !important; width: 194mm !important; max-width: none !important; min-height: 280mm !important; margin: 0 !important; padding: 5mm !important; box-shadow: none !important; } .parent-report-actions { display: none !important; } .parent-issued-report-card table { min-width: 0 !important; font-size: 8pt !important; } .parent-issued-report-card th, .parent-issued-report-card td { padding: 4pt !important; } }'}</style>
    <div className="parent-report-actions mb-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
      <p className="text-xs text-slate-600">A4 portrait · Zoomable · Printable</p>
      <button type="button" onClick={() => window.print()} className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white">Open / Print A4 PDF</button>
    </div>
    <article className="parent-issued-report-card mx-auto w-full max-w-[794px] min-h-[1123px] overflow-hidden border border-slate-800 bg-white p-5 text-slate-900 shadow-sm sm:p-6 print:max-w-none print:p-3 print:shadow-none">
      <header className="grid grid-cols-[82px_1fr_76px] items-center gap-2 border-b-2 border-slate-800 pb-3 sm:grid-cols-[104px_1fr_82px] sm:gap-3 sm:pb-4">
        <div className="flex flex-col items-center gap-1">
          {verificationUrl ? <QRCodeSVG value={verificationUrl} size={88} level="H" includeMargin/> : <div className="grid h-[88px] w-[88px] place-items-center border border-dashed border-slate-400 text-center text-[10px]">QR unavailable</div>}
          <span className="text-center text-[8px] font-bold uppercase">Report verification</span>
        </div>
        <div className="min-w-0 text-center">
          {schoolLogo ? <img src={schoolLogo} alt={schoolName + ' logo'} className="mx-auto mb-1 h-16 w-16 object-contain" onError={event => { event.currentTarget.style.visibility = 'hidden' }}/> : <div className="mx-auto mb-1 grid h-16 w-16 place-items-center border border-dashed border-slate-400 text-[8px] font-bold text-slate-500">School logo</div>}
          <h1 className="text-base font-black uppercase tracking-wide sm:text-xl">GROBALTECH SCHOOL REPORT CARD</h1>
          <h2 className="mt-1 text-sm font-extrabold uppercase sm:text-base">{schoolName}</h2>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest sm:text-xs">{termName} · {yearName}</p>
          <p className="mt-1 text-[9px] sm:text-xs">{[school.address || child.schoolAddress, school.district || child.schoolDistrict, school.country || child.schoolCountry].filter(Boolean).join(', ')}</p>
          <p className="text-[9px] sm:text-xs">{[school.contact_phone || child.schoolPhone, school.contact_email || child.schoolEmail].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="flex justify-center">
          {child.passportPhotoUrl ? <img src={child.passportPhotoUrl} alt="Learner passport photograph" className="h-24 w-[76px] rounded border border-slate-400 object-cover"/> : <div className="grid h-24 w-[76px] place-items-center border border-dashed border-slate-400 text-center text-[9px]">Passport photo</div>}
        </div>
      </header>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-slate-400 py-3 text-[10px] sm:grid-cols-4 sm:text-xs">
        <div><b>Learner</b><p>{learnerName}</p></div><div><b>Admission No.</b><p>{learner.admission_no || child.admission_no || '—'}</p></div>
        <div><b>Class / Stream</b><p>{learner.class_name || className || '—'}{learner.stream_name ? ' / ' + learner.stream_name : ''}</p></div><div><b>Academic year</b><p>{yearName}</p></div>
        <div><b>Term</b><p>{termName}</p></div><div><b>Date of birth</b><p>{learner.date_of_birth ? displayDate(learner.date_of_birth) : '—'}</p></div>
        <div><b>Sex</b><p className="capitalize">{learner.sex || child.sex || '—'}</p></div><div><b>Report No.</b><p>{report.report_number || '—'}</p></div>
      </div>
      <div className="mt-3 border border-emerald-700 px-3 py-2 text-center text-[10px] font-black uppercase text-emerald-800">Official published report · {displayDate(report.published_at)}</div>
      {hasSimulatedMarks && <div className="mt-3 border-2 border-amber-600 bg-amber-50 px-3 py-2 text-center text-[10px] font-black uppercase text-amber-900">Demonstration data — these marks are simulated and are not genuine examination results.</div>}
      <section className="mt-4">
        <h3 className="mb-2 text-xs font-black uppercase tracking-wide">Academic results</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] border-collapse text-left text-[10px] sm:text-xs">
            <thead><tr className="border-y-2 border-slate-800"><th className="py-2 pr-2">Subject / learning area</th>{examColumns.map(column => <th key={column.key} className="px-2 text-center">{column.label}</th>)}</tr></thead>
            <tbody>{subjects.map((subject: any, index: number) => <tr key={(subject.subject_id || subject.subject_name || 'subject') + index} className="border-b border-slate-300">
              <td className="py-2 pr-2 font-bold">{subject.subject_name || subject.subject || subject.learning_area || 'Subject'}</td>
              {examColumns.map(column => <td key={column.key} className="px-2 py-2 text-center font-semibold">{scoreText(subject[column.key])}</td>)}
            </tr>)}</tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-800 font-black"><th className="py-2 pr-2">Column totals</th>{examColumns.map(column => <td key={column.key} className="px-2 py-2 text-center">{scoreText(columnTotal(column.key))}</td>)}</tr>
              <tr className="border-b-2 border-slate-800 font-bold"><th className="py-2 pr-2">Column averages</th>{examColumns.map(column => <td key={column.key} className="px-2 py-2 text-center">{scoreText(columnAverage(column.key))}</td>)}</tr>
            </tfoot>
          </table>
        </div>
        {!subjects.length && <p className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">No published subject marks were attached to this issued report.</p>}
      </section>
      <div className="mt-3 grid grid-cols-2 gap-2 border-y-2 border-slate-800 py-3 text-xs sm:grid-cols-4">
        <div><b>Overall performance</b><p>{report.overall_percentage == null ? '—' : Number(report.overall_percentage).toFixed(1) + '%'}</p></div>
        <div><b>Overall grade</b><p>{report.overall_grade || '—'}</p></div>
        <div><b>Stream position</b><p>{report.stream_position ? report.stream_position + ' out of ' + (report.stream_population || '—') : '—'}</p></div>
        <div><b>Class position</b><p>{report.class_position ? report.class_position + ' out of ' + (report.class_population || '—') : '—'}</p></div>
      </div>
      <div className="mt-4 grid gap-3 border-b border-slate-400 pb-3 text-xs sm:grid-cols-3">
        {[
          ['Class teacher’s remarks', report.class_teacher_remarks],
          ['Director of Studies’ remarks', report.director_of_studies_remarks],
          ['Headteacher’s remarks', report.headteacher_remarks],
        ].map(([label, value]) => <div key={label}><b className="text-[10px] uppercase">{label}</b><p className="mt-2 min-h-12 whitespace-pre-wrap">{value || '—'}</p><div className="mt-4 border-b border-slate-700"/><p className="mt-1 text-[9px]">Signature</p></div>)}
      </div>
      <div className="mt-3 grid gap-3 border-b border-slate-400 pb-3 text-xs sm:grid-cols-2">
        <div><b>Next term begins</b><p className="mt-1">{displayDate(report.next_term_starts_on)}</p></div>
        <div><b>Next term ends</b><p className="mt-1">{displayDate(report.next_term_ends_on)}</p></div>
        <div className="sm:col-span-2"><b>Next term fees note</b><p className="mt-1">{report.next_term_fees_note || '—'}</p></div>
      </div>
      {isTermThree && (promotionDecision || learner.promotion_decision) && <section className="mt-4 border-2 border-slate-800 p-3"><h4 className="text-xs font-black uppercase">End-of-year promotion decision</h4>{promotionDecision?.decision === 'promoted' ? <p className="mt-2 text-sm font-black uppercase text-emerald-800">PROMOTED{nextClassName ? ' TO ' + nextClassName : ''}</p> : <p className="mt-2 text-sm font-bold">{learner.promotion_decision?.recommendation || learner.promotion_decision || promotionDecision?.decision}</p>}</section>}
      <section className="mt-4 border-t border-slate-400 pt-3"><h4 className="text-xs font-black uppercase">Attendance summary</h4>
        {attendanceRows.length ? <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5"><span>Days: {attendance.days || '—'}</span><span>Present: {attendance.present}</span><span>Absent: {attendance.absent}</span><span>Late: {attendance.late}</span><span>Sick: {attendance.sick}</span></div> : <p className="mt-2 text-xs">No attendance summary recorded.</p>}
      </section>
      {Array.isArray(report.competency_snapshot) && report.competency_snapshot.length > 0 && <section className="mt-4 border-t border-slate-400 pt-3"><h4 className="text-xs font-black uppercase">Learner development</h4><div className="mt-2 grid gap-2 sm:grid-cols-2">{report.competency_snapshot.map((item: any, index: number) => <div key={item.id || index} className="border border-slate-300 p-2 text-xs"><b>{item.learning_area || item.competency || 'Learning area'}</b><p>{item.observation || item.progress_level || ''}</p></div>)}</div></section>}
      <footer className="mt-4 border-t border-slate-400 pt-3 text-center">
        <p className="text-[9px] font-black uppercase tracking-widest">Report barcode serial number</p>
        {report.report_number && <Code39Barcode value={report.report_number} className="mx-auto mt-1 h-12 w-full max-w-sm"/>}
        <p className="mt-2 text-[9px] font-semibold">{report.report_number || 'Report serial unavailable'}</p>
        <p className="mt-1 text-[9px]">This report is generated from the school’s approved assessment records. Scan the QR code to verify authenticity.</p>
      </footer>
    </article>
  </>
}
