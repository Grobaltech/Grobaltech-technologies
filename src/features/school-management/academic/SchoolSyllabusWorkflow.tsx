import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, FileText, LockKeyhole, RotateCcw, Send, ShieldCheck, XCircle } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

type Assignment = {
  id: string
  academic_year_id: string
  class_id: string
  subject_id: string
  academic_year: { name: string } | null
  class: { name: string; level_code: string } | null
  subject: { name: string; code: string } | null
}
type Syllabus = {
  id: string
  academic_year_id: string
  class_id: string
  subject_id: string
  teacher_user_id: string
  title: string
  content: string
  status: 'draft' | 'submitted' | 'locked'
  last_review_outcome: 'approved' | 'rejected' | 'failed' | null
  review_comment: string | null
  submitted_at: string | null
  reviewed_at: string | null
  academic_year?: { name: string } | null
  class?: { name: string; level_code: string } | null
  subject?: { name: string; code: string } | null
}
type Props = { schoolId: string; primaryColor: string; role: string }

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-[var(--school-primary)]'
const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50'

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String((error as { message?: string })?.message || 'Something went wrong.')
}
function labelForStatus(status: Syllabus['status']) {
  return status === 'locked' ? 'Locked · approved' : status === 'submitted' ? 'Submitted for review' : 'Draft'
}

export default function SchoolSyllabusWorkflow({ schoolId, primaryColor, role }: Props) {
  const isDos = role === 'director_of_studies'
  const [userId, setUserId] = useState('')
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [syllabuses, setSyllabuses] = useState<Syllabus[]>([])
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [selectedSyllabus, setSelectedSyllabus] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const selected = useMemo(() => syllabuses.find(item => item.id === selectedSyllabus) || null, [syllabuses, selectedSyllabus])
  const selectedAssignmentRow = useMemo(() => assignments.find(item => item.id === selectedAssignment) || null, [assignments, selectedAssignment])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError) throw authError
      if (!auth.user) throw new Error('Please sign in again.')
      setUserId(auth.user.id)

      const [assignmentResult, syllabusResult] = await Promise.all([
        supabase.from('school_teacher_assignments')
          .select('id,academic_year_id,class_id,subject_id,academic_year:academic_years(name),class:classes(name,level_code),subject:curriculum_subjects(name,code)')
          .eq('school_id', schoolId).eq('active', true)
          .order('academic_year_id').order('class_id'),
        supabase.from('school_syllabuses')
          .select('id,academic_year_id,class_id,subject_id,teacher_user_id,title,content,status,last_review_outcome,review_comment,submitted_at,reviewed_at,academic_year:academic_years(name),class:classes(name,level_code),subject:curriculum_subjects(name,code)')
          .eq('school_id', schoolId)
          .order('updated_at', { ascending: false }),
      ])
      if (assignmentResult.error) throw assignmentResult.error
      if (syllabusResult.error) throw syllabusResult.error
      const ownAssignments = (assignmentResult.data || []) as unknown as Assignment[]
      const rows = (syllabusResult.data || []) as unknown as Syllabus[]
      setAssignments(ownAssignments)
      setSyllabuses(rows)
      if (!isDos) {
        const ownDraft = rows.find(row => row.teacher_user_id === auth.user.id && row.status === 'draft')
        if (ownDraft) {
          setSelectedSyllabus(ownDraft.id)
          setTitle(ownDraft.title)
          setContent(ownDraft.content)
          const assignment = ownAssignments.find(item => item.academic_year_id === ownDraft.academic_year_id && item.class_id === ownDraft.class_id && item.subject_id === ownDraft.subject_id)
          setSelectedAssignment(assignment?.id || '')
        }
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [schoolId, isDos])

  useEffect(() => { void load() }, [load])

  function chooseAssignment(id: string) {
    setSelectedAssignment(id)
    setSelectedSyllabus('')
    setTitle('')
    setContent('')
    const assignment = assignments.find(item => item.id === id)
    const existing = assignment && syllabuses.find(row => row.academic_year_id === assignment.academic_year_id && row.class_id === assignment.class_id && row.subject_id === assignment.subject_id && row.teacher_user_id === userId)
    if (existing) {
      setSelectedSyllabus(existing.id)
      setTitle(existing.title)
      setContent(existing.content)
    }
  }

  async function saveDraft(submit: boolean) {
    if (!selectedAssignmentRow || !title.trim() || !content.trim()) {
      setError('Choose an assigned class and subject, then enter the syllabus title and content.')
      return
    }
    setSaving(true); setError(''); setNotice('')
    try {
      const payload = {
        school_id: schoolId,
        academic_year_id: selectedAssignmentRow.academic_year_id,
        class_id: selectedAssignmentRow.class_id,
        subject_id: selectedAssignmentRow.subject_id,
        teacher_user_id: userId,
        title: title.trim(),
        content: content.trim(),
        ...(submit ? { status: 'submitted' } : {}),
      }
      let result
      if (selectedSyllabus) {
        result = await supabase.from('school_syllabuses').update(payload).eq('id', selectedSyllabus).eq('school_id', schoolId).select('id').single()
      } else {
        result = await supabase.from('school_syllabuses').insert(payload).select('id').single()
      }
      if (result.error) throw result.error
      setSelectedSyllabus(result.data.id)
      setNotice(submit ? 'Syllabus submitted to the Director of Studies for review.' : 'Draft saved. You can continue editing before submission.')
      await load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function review(outcome: 'approved' | 'rejected' | 'failed') {
    if (!selected || selected.status !== 'submitted') return
    if (outcome !== 'approved' && !reviewComment.trim()) {
      setError('Add a comment explaining what the teacher must correct before returning this syllabus.')
      return
    }
    setSaving(true); setError(''); setNotice('')
    try {
      const result = await supabase.from('school_syllabuses').update({
        status: outcome === 'approved' ? 'locked' : 'draft',
        last_review_outcome: outcome,
        review_comment: outcome === 'approved' ? null : reviewComment.trim(),
      }).eq('id', selected.id).eq('school_id', schoolId).eq('status', 'submitted')
      if (result.error) throw result.error
      setNotice(outcome === 'approved' ? 'Syllabus approved and locked.' : 'Syllabus returned to the teacher’s draft with your feedback.')
      setReviewComment('')
      await load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const ownRows = syllabuses.filter(row => row.teacher_user_id === userId)
  const queue = syllabuses.filter(row => row.status === 'submitted')
  const visibleRows = isDos ? queue : ownRows
  const countRows = isDos ? syllabuses : ownRows

  return <div className="space-y-5" style={{ '--school-primary': primaryColor } as React.CSSProperties}>
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-extrabold uppercase tracking-wider text-[var(--school-primary)]">{isDos ? 'Academic quality control' : 'Teaching workspace'}</p>
          <h2 className="mt-2 text-xl font-extrabold text-slate-900">{isDos ? 'Syllabus review & approval' : 'My subject syllabuses'}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{isDos ? 'Review syllabuses submitted by subject teachers. Approval locks the syllabus; rejection or failure returns it to the teacher for correction.' : 'Prepare a syllabus for each assigned subject and class. Save it as a draft, then submit it to the Director of Studies.'}</p>
        </div>
        <div className="flex gap-2 text-xs font-bold"><span className="rounded-full bg-slate-100 px-3 py-1.5">{countRows.filter(row => row.status === 'draft').length} drafts</span><span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-800">{countRows.filter(row => row.status === 'submitted').length} awaiting review</span><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-800">{countRows.filter(row => row.status === 'locked').length} locked</span></div>
      </div>
    </section>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
    {loading ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading syllabus workspace…</div> : isDos ? <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <h3 className="font-extrabold text-slate-900">Submissions awaiting your review</h3>
        <div className="mt-4 space-y-2">{queue.length ? queue.map(row => <button key={row.id} onClick={() => { setSelectedSyllabus(row.id); setReviewComment(row.review_comment || '') }} className={`w-full rounded-2xl border p-3 text-left transition ${selectedSyllabus === row.id ? 'border-[var(--school-primary)] bg-[var(--school-primary)]/5' : 'border-slate-200 hover:border-slate-300'}`}>
          <span className="block text-sm font-bold text-slate-900">{row.title}</span><span className="mt-1 block text-xs text-slate-500">{row.class?.name || 'Class'} · {row.subject?.name || 'Subject'} · {row.academic_year?.name || 'Academic year'}</span>
          <span className="mt-2 inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-extrabold text-amber-800">Submitted for review</span>
        </button>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No syllabuses are awaiting review.</p>}</div>
      </section>
      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        {selected && selected.status === 'submitted' ? <>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-extrabold text-slate-900">{selected.title}</h3><p className="mt-1 text-sm text-slate-500">{selected.class?.name} · {selected.subject?.name} · {selected.academic_year?.name}</p></div><span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">Submitted</span></div>
          <div className="mt-5 whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">{selected.content}</div>
          <label className="mt-5 block text-sm font-bold text-slate-700">Review comments <span className="font-normal text-slate-400">(required when rejecting or marking failed)</span><textarea value={reviewComment} onChange={e => setReviewComment(e.target.value)} rows={4} className={`${inputClass} mt-2`} placeholder="Explain what needs correction…"/></label>
          <div className="mt-4 flex flex-wrap gap-2"><button disabled={saving} onClick={() => void review('approved')} className={`${buttonClass} bg-emerald-600 text-white hover:bg-emerald-700`}><CheckCircle2 size={16}/> Approve & lock</button><button disabled={saving} onClick={() => void review('rejected')} className={`${buttonClass} border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100`}><RotateCcw size={16}/> Reject & return to draft</button><button disabled={saving} onClick={() => void review('failed')} className={`${buttonClass} border border-red-200 bg-red-50 text-red-700 hover:bg-red-100`}><XCircle size={16}/> Mark failed</button></div>
        </> : <div className="grid min-h-64 place-items-center text-center"><div><ShieldCheck className="mx-auto text-slate-300" size={34}/><p className="mt-3 font-bold text-slate-700">Select a submitted syllabus</p><p className="mt-1 text-sm text-slate-500">Review its content and record your decision.</p></div></div>}
      </section>
    </div> : <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2"><FileText className="text-[var(--school-primary)]" size={20}/><h3 className="font-extrabold text-slate-900">Prepare your syllabus</h3></div>
        <div className="mt-4 space-y-4">
          <label className="block text-sm font-bold text-slate-700">Assigned class and subject<select value={selectedAssignment} onChange={e => chooseAssignment(e.target.value)} className={`${inputClass} mt-2`}><option value="">Select an assigned class and subject</option>{assignments.map(item => <option key={item.id} value={item.id}>{item.class?.name || 'Class'} · {item.subject?.name || 'Subject'} · {item.academic_year?.name || 'Academic year'}</option>)}</select></label>
          {selected && selected.status !== 'draft' && <div className="rounded-xl bg-slate-100 p-3 text-sm text-slate-600"><LockKeyhole className="mr-2 inline" size={15}/>{labelForStatus(selected.status)}. This syllabus cannot be edited in its current state.</div>}
          {selected?.last_review_outcome && <div className={`rounded-xl p-3 text-sm ${selected.last_review_outcome === 'approved' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}><strong>Last DOS decision: {selected.last_review_outcome}</strong>{selected.review_comment && <p className="mt-1">{selected.review_comment}</p>}</div>}
          <label className="block text-sm font-bold text-slate-700">Syllabus title<input disabled={Boolean(selected && selected.status !== 'draft')} value={title} onChange={e => setTitle(e.target.value)} className={`${inputClass} mt-2`} placeholder="e.g. Mathematics syllabus – Primary 5"/></label>
          <label className="block text-sm font-bold text-slate-700">Syllabus content<textarea disabled={Boolean(selected && selected.status !== 'draft')} value={content} onChange={e => setContent(e.target.value)} rows={14} className={`${inputClass} mt-2 leading-6`} placeholder={'Enter topics, learning objectives, term coverage, teaching activities and assessment plans…'}/></label>
          <div className="flex flex-wrap gap-2"><button disabled={saving || !selectedAssignmentRow || Boolean(selected && selected.status !== 'draft')} onClick={() => void saveDraft(false)} className={`${buttonClass} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}>Save draft</button><button disabled={saving || !selectedAssignmentRow || Boolean(selected && selected.status !== 'draft')} onClick={() => void saveDraft(true)} className={`${buttonClass} bg-[var(--school-primary)] text-white hover:opacity-90`}><Send size={15}/> Submit to DOS</button></div>
        </div>
      </section>
      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <h3 className="font-extrabold text-slate-900">My syllabus submissions</h3>
        <div className="mt-4 space-y-2">{ownRows.length ? ownRows.map(row => <button key={row.id} onClick={() => { setSelectedSyllabus(row.id); setSelectedAssignment(assignments.find(item => item.academic_year_id === row.academic_year_id && item.class_id === row.class_id && item.subject_id === row.subject_id)?.id || ''); setTitle(row.title); setContent(row.content) }} className={`w-full rounded-2xl border p-3 text-left ${selectedSyllabus === row.id ? 'border-[var(--school-primary)] bg-[var(--school-primary)]/5' : 'border-slate-200'}`}><span className="flex items-center justify-between gap-2"><strong className="text-sm text-slate-900">{row.title}</strong><span className="text-[10px] font-bold text-slate-500">{labelForStatus(row.status)}</span></span><span className="mt-1 block text-xs text-slate-500">{row.class?.name} · {row.subject?.name} · {row.academic_year?.name}</span>{row.review_comment && <span className="mt-2 block text-xs text-amber-800">DOS feedback: {row.review_comment}</span>}</button>) : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No syllabuses prepared yet. Choose an assigned subject to begin.</p>}</div>
      </section>
    </div>}
  </div>
}
