import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'
import ParentIssuedReportCard from './ParentIssuedReportCard'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay } from 'swiper/modules'
import 'swiper/css'
import 'animate.css/animate.min.css'
import {
  Activity, ArrowRight, Bell, BookOpen, CalendarDays,
  ChevronDown, CircleDollarSign, ClipboardList, GraduationCap,
  Heart, Home, Library, LogOut, Mail, Menu, MessageSquare, Settings, ShieldCheck,
  UserRound, Users, Wallet, X, Megaphone, TrendingUp,
  UserCircle2, ChevronRight, Globe2, HelpCircle, LockKeyhole, BellRing, Link2, Languages, FileText
} from 'lucide-react'

type Child = {
  id: string; school_id: string; person_id: string; admission_no: string | null
  learner_id: string | null; boarding: boolean; name: string; schoolName: string
  schoolSlug: string; schoolAddress: string | null; schoolDistrict: string | null; schoolCountry: string | null; schoolPhone: string | null; schoolEmail: string | null; logoUrl: string | null; primaryColor: string | null
  className: string; levelCode: string; yearName: string; rollNumber: string | null; sex: string | null
  classId: string | null; passportPhotoPath: string | null; passportPhotoUrl: string | null
}
type Announcement = { id: string; title: string; body: string; priority: string; created_at: string; class_id: string | null }
type Mark = { id: string; title: string; score: number; maxScore: number; date: string | null; studentId: string; studentName: string; subjectId: string | null; subjectName: string; academicYearId: string | null; termId: string | null; academicYearName: string; termName: string; assessmentType: string; assessmentStatus: string; remarks?: string | null }
type Fee = { id: string; amount: number; currency_code: string; due_date: string | null; student_id: string; studentName: string }
type Attendance = { studentId: string; studentName: string; present: number; total: number }
type Upcoming = { id: string; title: string; date: string; studentName: string }

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'children', label: 'My Children', icon: Users },
  { id: 'grades', label: 'Grades', icon: GraduationCap },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'attendance', label: 'Attendance', icon: Activity },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'fees', label: 'Fees & Payments', icon: Wallet },
  { id: 'resources', label: 'Resources', icon: Library },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const money = (value: number, currency = 'UGX') => new Intl.NumberFormat('en-UG', {
  style: 'currency', currency: currency || 'UGX', maximumFractionDigits: 0,
}).format(value || 0)
const shortDate = (value: string | null | undefined) => value
  ? new Date(value + (value.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
  : 'Date pending'
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase()

export default function ParentDashboard() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [parentName, setParentName] = useState('Parent')
  const [email, setEmail] = useState('')
  const [parentPhone, setParentPhone] = useState('')
  const [mobileTab, setMobileTab] = useState<'home' | 'children' | 'updates' | 'profile'>('home')
  const [children, setChildren] = useState<Child[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [marks, setMarks] = useState<Mark[]>([])
  const [allReportMarks, setAllReportMarks] = useState<Mark[]>([])
  const [termReports, setTermReports] = useState<any[]>([])
  const [promotionDecisions, setPromotionDecisions] = useState<any[]>([])
  const [fees, setFees] = useState<Fee[]>([])
  const [attendance, setAttendance] = useState<Attendance[]>([])
  const [attendanceHistory, setAttendanceHistory] = useState<any[]>([])
  const [historicalEnrolments, setHistoricalEnrolments] = useState<any[]>([])
  const [competencies, setCompetencies] = useState<any[]>([])
  const [upcoming, setUpcoming] = useState<Upcoming[]>([])
  const [mobileNav, setMobileNav] = useState(false)
  const [activeNav, setActiveNav] = useState(() => location.pathname.split('/portal/parents/')[1]?.split('/')[0] || 'dashboard')
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true); setError('')
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError || !auth.user) { navigate(`/school/${slug || ''}/login`, { replace: true }); return }
      setEmail(auth.user.email || '')
      const { data: guardians, error: guardianError } = await supabase
        .from('guardians').select('id,school_id,person_id').eq('auth_user_id', auth.user.id)
      if (guardianError) { if (alive) { setError('We could not verify your parent account. Please contact the school office.'); setLoading(false) }; return }
      const guardianRows = guardians || []
      if (!guardianRows.length) { if (alive) { setError('This account is not linked to a parent or guardian record.'); setLoading(false) }; return }
      const entrySchool = slug
        ? await supabase.from('schools').select('id').eq('slug', slug).is('deleted_at', null).maybeSingle()
        : null
      if (slug && (!entrySchool || entrySchool.error || !entrySchool.data || !guardianRows.some(g => g.school_id === entrySchool.data!.id))) {
        if (alive) { setError('This parent account is not linked to the school in this address. Open the portal from the correct school website.'); setLoading(false) }
        return
      }
      const personIds = [...new Set(guardianRows.map(g => g.person_id))]
      const [{ data: parentPeople }, { data: links, error: linksError }] = await Promise.all([
        supabase.from('persons').select('id,first_name,last_name,other_names,phone,email').in('id', personIds),
        supabase.from('student_guardians').select('student_id,guardian_id').in('guardian_id', guardianRows.map(g => g.id)),
      ])
      if (linksError) { if (alive) { setError('We could not load the learners linked to your account.'); setLoading(false) }; return }
      const studentIds = [...new Set((links || []).map(x => x.student_id))]
      if (!studentIds.length) { if (alive) { setParentName(parentPeople?.[0] ? [parentPeople[0].first_name, parentPeople[0].other_names, parentPeople[0].last_name].filter(Boolean).join(' ') : 'Parent'); setLoading(false) }; return }
      const [{ data: studentRows, error: studentsError }, { data: schoolRows }, { data: personRows }] = await Promise.all([
        supabase.from('students').select('id,school_id,person_id,admission_no,learner_id,boarding,passport_photo_path').in('id', studentIds),
        supabase.from('schools').select('id,name,slug,address,district,country,contact_phone,contact_email').in('id', guardianRows.map(g => g.school_id)),
        supabase.from('persons').select('id,first_name,last_name,other_names,sex').in('id', studentIds.length ? (await supabase.from('students').select('person_id').in('id', studentIds)).data?.map(x => x.person_id) || [] : []),
      ])
      if (studentsError) { if (alive) { setError('We could not load your children. Please contact the school office.'); setLoading(false) }; return }
      const schoolMap = new Map((schoolRows || []).map(s => [s.id, s]))
      const peopleMap = new Map((personRows || []).map(p => [p.id, { name: [p.first_name, p.other_names, p.last_name].filter(Boolean).join(' '), sex: p.sex || null }]))
      const schoolIds = [...new Set((studentRows || []).map(s => s.school_id))]
      const [{ data: branding }, { data: enrolments }] = await Promise.all([
        supabase.from('school_branding').select('school_id,logo_url,primary_color').in('school_id', schoolIds),
        supabase.from('school_student_enrolments').select('student_id,school_id,class_id,academic_year_id,roll_number,enrolled_on').in('student_id', studentIds).order('enrolled_on', { ascending: false }),
      ])
      const brandingMap = new Map((branding || []).map(b => [b.school_id, b]))
      const enrolmentMap = new Map<string, any>()
      for (const row of enrolments || []) if (!enrolmentMap.has(row.student_id)) enrolmentMap.set(row.student_id, row)
      const classIds = [...new Set((enrolments || []).map(e => e.class_id).filter(Boolean))]
      const yearIds = [...new Set((enrolments || []).map(e => e.academic_year_id).filter(Boolean))]
      const [{ data: classes }, { data: years }] = await Promise.all([
        classIds.length ? supabase.from('classes').select('id,name,level_code').in('id', classIds) : Promise.resolve({ data: [] as any[] }),
        yearIds.length ? supabase.from('academic_years').select('id,name').in('id', yearIds) : Promise.resolve({ data: [] as any[] }),
      ])
      const classMap = new Map((classes || []).map(c => [c.id, c]))
      const yearMap = new Map((years || []).map(y => [y.id, y.name]))
      const mapped: Child[] = (studentRows || []).map(s => {
        const school = schoolMap.get(s.school_id) as any
        const brand = brandingMap.get(s.school_id) as any
        const current = enrolmentMap.get(s.id)
        const klass = classMap.get(current?.class_id) as any
        return {
          ...s, name: peopleMap.get(s.person_id)?.name || 'Learner', sex: peopleMap.get(s.person_id)?.sex || null,
          schoolName: school?.name || 'School', schoolSlug: school?.slug || '', schoolAddress: school?.address || null, schoolDistrict: school?.district || null, schoolCountry: school?.country || null, schoolPhone: school?.contact_phone || null, schoolEmail: school?.contact_email || null,
          logoUrl: brand?.logo_url || null, primaryColor: brand?.primary_color || null,
          className: klass?.name || 'Not yet enrolled', levelCode: klass?.level_code || '',
          yearName: yearMap.get(current?.academic_year_id) || 'Not assigned',
          rollNumber: current?.roll_number || null, classId: current?.class_id || null,
          passportPhotoPath: s.passport_photo_path || null, passportPhotoUrl: null,
        }
      })
      await Promise.all(mapped.map(async child => {
        if (!child.passportPhotoPath) return
        const { data } = await supabase.storage.from('learner-passport-photos').createSignedUrl(child.passportPhotoPath, 3600)
        child.passportPhotoUrl = data?.signedUrl || null
      }))
      const parent = parentPeople?.[0]
      const parentFullName = parent ? [parent.first_name, parent.other_names, parent.last_name].filter(Boolean).join(' ') : 'Parent'
      if (parent?.phone) setParentPhone(String(parent.phone))
      const currentStudentIds = mapped.map(x => x.id)
      const currentClassIds = [...new Set(mapped.map(x => x.classId).filter(Boolean))] as string[]
      const [
        { data: attendanceRows }, { data: feeRows }, { data: feePaymentRows },
        { data: announcementRows }, { data: markRows }, { data: competencyRows }, { data: reportRows }, { data: promotionRows },
      ] = await Promise.all([
        // Parent history must cover the learner's complete record, not an arbitrary recent window.
        supabase.from('student_attendance_records').select('student_id,status,attendance_date,academic_year_id,term_id,class_id,session_type,remarks').in('student_id', currentStudentIds).order('attendance_date', { ascending: false }),
        supabase.from('school_fee_assessments').select('id,student_id,amount,currency_code,due_date,status').in('student_id', currentStudentIds),
        supabase.from('school_fee_payments').select('assessment_id,amount').in('student_id', currentStudentIds),
        supabase.from('school_communication_announcements').select('id,title,body,priority,created_at,audience_type,class_id,publish_at,expires_at').in('school_id', schoolIds).eq('status', 'published').order('publish_at', { ascending: false }).limit(30),
        // Fetch marks by the linked learner IDs first. This avoids scanning a school's
        // entire assessment catalogue and then hoping the relevant assessments are in
        // the API response window.
        // One learner-scoped query returns each child's marks and the matching
        // assessment metadata through the FK. No school-wide results query is used.
        supabase.from('school_assessment_marks')
          .select('id,student_id,score,remarks,assessment_id,updated_at,assessment:school_assessments!school_assessment_marks_assessment_id_fkey(id,title,subject_id,max_score,scheduled_on,status,class_id,academic_year_id,term_id,assessment_type)')
          .in('student_id', currentStudentIds)
          .order('updated_at', { ascending: false }),
        supabase.from('student_competency_observations').select('id,student_id,observed_on,competency,observation,progress_level,learning_area_id').in('student_id', currentStudentIds).order('observed_on', { ascending: false }),
        supabase.from('school_term_reports').select('id,school_id,student_id,academic_year_id,term_id,class_id,stream_id,report_number,qr_token,status,results_snapshot,learner_snapshot,school_snapshot,exam_column_totals,competency_snapshot,overall_percentage,overall_grade,class_teacher_remarks,director_of_studies_remarks,headteacher_remarks,next_term_starts_on,next_term_ends_on,next_term_fees_note,attendance_snapshot,stream_position,stream_population,class_position,class_population,published_at').in('student_id', currentStudentIds).eq('status', 'published').order('published_at', { ascending: false }),
        // Promotion history is read only for the learners already verified as linked to this guardian.
        supabase.from('school_learner_promotion_decisions').select('student_id,from_academic_year_id,decision,to_class_id,decision_note').in('student_id', currentStudentIds),
      ])
      const studentNameMap = new Map(mapped.map(c => [c.id, c.name]))
      const reportAssessmentRows = (markRows || []).flatMap(m => {
        const a = Array.isArray(m.assessment) ? (m.assessment as any[])[0] : m.assessment as any
        return a ? [{ mark: m, assessment: a }] : []
      })
      const assessmentYearIds = [...new Set(reportAssessmentRows.map(x => x.assessment.academic_year_id).filter(Boolean))]
      const assessmentTermIds = [...new Set(reportAssessmentRows.map(x => x.assessment.term_id).filter(Boolean))]
      const assessmentSubjectIds = [...new Set(reportAssessmentRows.map(x => x.assessment.subject_id).filter(Boolean))]
      const [{ data: assessmentYears }, { data: assessmentTerms }, { data: assessmentSubjects }] = await Promise.all([
        assessmentYearIds.length ? supabase.from('academic_years').select('id,name').in('id', assessmentYearIds) : Promise.resolve({ data: [] as any[] }),
        assessmentTermIds.length ? supabase.from('terms').select('id,number,academic_year_id').in('id', assessmentTermIds) : Promise.resolve({ data: [] as any[] }),
        assessmentSubjectIds.length ? supabase.from('curriculum_subjects').select('id,name').in('id', assessmentSubjectIds) : Promise.resolve({ data: [] as any[] }),
      ])
      const assessmentYearMap = new Map((assessmentYears || []).map((year: any) => [year.id, year.name]))
      const assessmentTermMap = new Map((assessmentTerms || []).map((term: any) => [term.id, term.number]))
      const assessmentSubjectMap = new Map((assessmentSubjects || []).map((subject: any) => [subject.id, subject.name]))
      const allReportMarks: Mark[] = reportAssessmentRows.map(({ mark, assessment: a }) => {
        const dateYear = a.scheduled_on ? new Date(String(a.scheduled_on).slice(0, 10) + 'T00:00:00').getFullYear() : null
        const storedYearName = String(assessmentYearMap.get(a.academic_year_id) || 'Academic year not recorded')
        const resolvedYearName = dateYear && !storedYearName.includes(String(dateYear)) ? String(dateYear) : storedYearName
        return {
          id: mark.id, title: a.title, score: Number(mark.score || 0), maxScore: Number(a.max_score || 0),
          date: a.scheduled_on, studentId: mark.student_id, studentName: studentNameMap.get(mark.student_id) || 'Learner',
          subjectId: a.subject_id || null, subjectName: assessmentSubjectMap.get(a.subject_id) || a.title || 'Subject',
          academicYearId: a.academic_year_id || null, termId: a.term_id || null,
          academicYearName: resolvedYearName,
          termName: assessmentTermMap.has(a.term_id) ? 'Term ' + assessmentTermMap.get(a.term_id) : 'Term not recorded',
          assessmentType: String(a.assessment_type || 'Assessment').replace(/[_-]+/g, ' '),
          assessmentStatus: String(a.status || ''), remarks: mark.remarks || null,
        }
      })
      // The standalone results feed is restricted to approved, published assessments.
      // An already-issued official report card may still include the marks it formally
      // snapshots, including the school's completed BOT and mid-term columns.
      const publishedMarks = allReportMarks.filter(mark => mark.assessmentStatus === 'published')
      const announcementsVisible: Announcement[] = (announcementRows || []).filter(a => {
        if (a.expires_at && new Date(a.expires_at) < new Date()) return false
        const audience = String(a.audience_type || '').toLowerCase()
        if (!['all', 'everyone', 'parent', 'parents', 'guardian', 'guardians'].includes(audience)) return false
        return !a.class_id || currentClassIds.includes(a.class_id)
      }).map(a => ({ id: a.id, title: a.title, body: a.body, priority: a.priority, created_at: a.publish_at || a.created_at, class_id: a.class_id }))
      const attendanceByStudent = new Map<string, Attendance>()
      for (const child of mapped) {
        const rows = (attendanceRows || []).filter(a => a.student_id === child.id)
        const present = rows.filter(a => ['present', 'late'].includes(String(a.status).toLowerCase())).length
        attendanceByStudent.set(child.id, { studentId: child.id, studentName: child.name, present, total: rows.length })
      }
      const assessed = (feeRows || []).map(f => ({ ...f, amount: Number(f.amount || 0) }))
      const paidByAssessment = new Map<string, number>()
      for (const payment of feePaymentRows || []) if (payment.assessment_id) paidByAssessment.set(payment.assessment_id, (paidByAssessment.get(payment.assessment_id) || 0) + Number(payment.amount || 0))
      const outstandingFees: Fee[] = assessed.map(f => ({
        id: f.id, amount: Math.max(0, f.amount - (paidByAssessment.get(f.id) || 0)), currency_code: f.currency_code || 'UGX',
        due_date: f.due_date, student_id: f.student_id, studentName: studentNameMap.get(f.student_id) || 'Learner',
      })).filter(f => f.amount > 0)
      const upcomingItems: Upcoming[] = [...new Map((markRows || [])
        .flatMap(m => {
          const related: any = Array.isArray(m.assessment) ? (m.assessment as any[])[0] : m.assessment
          if (!related || related.status !== 'published' || !related.scheduled_on || new Date(related.scheduled_on) < new Date()) return []
          return [[related.id, { id: related.id, title: related.title, date: related.scheduled_on, studentName: studentNameMap.get(m.student_id) || 'Learner' }] as const]
        })).values()]
      if (!alive) return
      setParentName(parentFullName)
      setChildren(mapped)
      setSelectedId(current => current && mapped.some(x => x.id === current) ? current : mapped[0]?.id || '')
      setAnnouncements(announcementsVisible.slice(0, 8))
      // Standalone published results belong to the current calendar/academic year only.
      // On 1 January, the previous year's results disappear until new-year results are published.
      const currentCalendarYear = new Date().getFullYear()
      const visiblePublishedMarks = publishedMarks.filter(mark => {
        // The assessment date is authoritative; migrated academic-year labels can be stale.
        const assessmentYear = mark.date
          ? new Date(String(mark.date).slice(0, 10) + 'T00:00:00').getFullYear()
          : Number((String(mark.academicYearName || '').match(/\d{4}/) || [])[0] || 0)
        return assessmentYear === currentCalendarYear
      })
      setAllReportMarks(allReportMarks)
      setMarks(visiblePublishedMarks)
      setFees(outstandingFees)
      setAttendance([...attendanceByStudent.values()])
      setAttendanceHistory(attendanceRows || [])
      const historicalClassMap = new Map((classes || []).map((row: any) => [row.id, row.name]))
      const historicalYearMap = new Map((years || []).map((row: any) => [row.id, row.name]))
      setHistoricalEnrolments((enrolments || []).map((row: any) => ({ ...row, className: historicalClassMap.get(row.class_id) || 'Class not recorded', yearName: historicalYearMap.get(row.academic_year_id) || 'Academic year not assigned' })))
      setCompetencies(competencyRows || [])
      const reportTermIds = [...new Set((reportRows || []).map((r: any) => r.term_id).filter(Boolean))]
      const { data: reportTerms } = reportTermIds.length ? await supabase.from('terms').select('id,number').in('id', reportTermIds) : { data: [] as any[] }
      const reportTermMap = new Map((reportTerms || []).map((t: any) => [t.id, t.number]))
      const orderedReports = (reportRows || []).map((r: any) => {
        const yearName = historicalYearMap.get(r.academic_year_id) || yearMap.get(r.academic_year_id) || 'Academic year'
        return { ...r, yearName, className: historicalClassMap.get(r.class_id) || classMap.get(r.class_id)?.name || 'Class', term_number: reportTermMap.get(r.term_id) || null, termName: reportTermMap.has(r.term_id) ? 'Term ' + reportTermMap.get(r.term_id) : 'Term report' }
      }).sort((a: any, b: any) => {
        const yearValue = (value: string) => {
          const matches = String(value || '').match(/\d{4}/g)
          return matches?.length ? Number(matches[0]) : 0
        }
        const yearDifference = yearValue(b.yearName) - yearValue(a.yearName)
        if (yearDifference) return yearDifference
        const termDifference = Number(b.term_number || 0) - Number(a.term_number || 0)
        if (termDifference) return termDifference
        return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime()
      })
      setTermReports(orderedReports)
      setPromotionDecisions(promotionRows || [])
      setUpcoming(upcomingItems.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6))
      setLoading(false)
    }
    void load()
    return () => { alive = false }
  }, [navigate, slug])

  const selected = children.find(c => c.id === selectedId) || children[0]
  const childAttendance = attendance.find(a => a.studentId === selected?.id)
  const attendancePercent = childAttendance?.total ? Math.round(childAttendance.present / childAttendance.total * 100) : null
  const childMarks = marks.filter(m => m.studentId === selected?.id)
  const childFees = fees.filter(f => f.student_id === selected?.id)
  const totalDue = childFees.reduce((sum, f) => sum + f.amount, 0)
  const schoolName = selected?.schoolName || children[0]?.schoolName || 'School'
  const visibleAnnouncements = announcements.filter(a => !a.class_id || a.class_id === selected?.classId)
  const notificationCount = visibleAnnouncements.length + upcoming.length

  function goToSection(id: string) {
    setActiveNav(id); setMobileNav(false)
    if (id === 'children') setMobileTab('children')
    else if (id === 'calendar' || id === 'messages') setMobileTab('updates')
    else if (id === 'dashboard') setMobileTab('home')
    else if (id === 'profile') setMobileTab('profile')
    navigate('/school/' + (slug || selected?.schoolSlug || '') + '/portal/parents/' + (id === 'dashboard' ? '' : id))
    window.scrollTo({ top: 0, behavior: 'auto' })
  }
  async function signOut() { await supabase.auth.signOut(); navigate('/', { replace: true }) }
  function openProfile() { setMobileTab('profile'); setMobileNav(false); setActiveNav('profile'); navigate('/school/' + (slug || selected?.schoolSlug || '') + '/portal/parents/profile'); window.scrollTo({ top: 0, behavior: 'auto' }) }
  function openMobileTab(tab: 'home' | 'children' | 'updates' | 'profile') {
    const target = tab === 'home' ? 'dashboard' : tab === 'children' ? 'children' : tab === 'updates' ? 'calendar' : 'profile'
    if (target === 'profile') { openProfile(); return }
    goToSection(target)
  }

  useEffect(() => { const section = location.pathname.split('/portal/parents/')[1]?.split('/')[0] || 'dashboard'; setActiveNav(section); setMobileTab(section === 'profile' ? 'profile' : section === 'children' ? 'children' : section === 'calendar' || section === 'messages' ? 'updates' : 'home') }, [location.pathname])

  if (loading) return <main className="grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-sky-50 via-white to-indigo-50 px-6"><div className="w-full max-w-sm text-center"><span className="relative mx-auto grid h-20 w-20 place-items-center rounded-[28px] bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xl shadow-blue-600/20"><span className="absolute inset-0 animate-ping rounded-[28px] bg-blue-400/20"/><GraduationCap size={36} className="relative"/></span><p className="mt-7 text-lg font-black tracking-tight text-slate-900">Getting your child’s school story ready…</p><p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">We’re gathering and organising your child’s profile, attendance, academic progress and school updates so everything important is ready for you.</p><div className="mx-auto mt-6 h-1.5 w-36 overflow-hidden rounded-full bg-blue-100"><span className="block h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-blue-600 to-indigo-500"/></div><p className="mt-3 text-[11px] font-semibold uppercase tracking-[.16em] text-blue-700">A clearer view of your child’s journey</p></div></main>
  if (error) return <main className="grid min-h-screen place-items-center bg-slate-50 px-5"><div className="max-w-lg rounded-3xl border border-amber-200 bg-white p-7 text-center shadow-sm"><ShieldCheck size={34} className="mx-auto text-amber-600"/><h1 className="mt-3 text-xl font-black text-slate-900">Parent portal access</h1><p className="mt-2 text-sm leading-6 text-slate-600">{error}</p><button onClick={signOut} className="mt-5 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white">Sign out</button></div></main>

  const nav = <nav className="space-y-1">{navItems.map(item => {
    const Icon = item.icon
    return <button key={item.id} onClick={() => goToSection(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${activeNav === item.id ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}><Icon size={19}/><span>{item.label}</span>{item.id === 'messages' && <span className="ml-auto rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-white">•</span>}</button>
  })}</nav>

  return <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#f5f7fb] text-slate-900">
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="flex h-[72px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={() => setMobileNav(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu size={22}/></button>
          {selected?.logoUrl ? <img src={selected.logoUrl} alt="" className="h-11 w-11 rounded-xl object-contain"/> : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><GraduationCap size={25}/></span>}
          <div className="min-w-0"><p className="truncate text-base font-black tracking-tight text-slate-900 sm:text-lg">{schoolName}</p><p className="text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Parent & family portal</p></div>
        </div>
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <span className="hidden text-sm font-bold text-slate-700 md:block">{parentName}</span>
          <button onClick={openProfile} aria-label="Open profile" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-blue-100 bg-blue-50 text-sm font-black text-blue-800 shadow-sm">{initials(parentName)}</button>
          <div className="relative"><button onClick={() => setNotificationsOpen(!notificationsOpen)} className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Notifications"><Bell size={21}/>{notificationCount > 0 && <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-emerald-600 px-1 text-[10px] font-black text-white">{Math.min(notificationCount, 9)}</span>}</button>
            {notificationsOpen && <div className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"><p className="font-extrabold">Your updates</p><p className="mt-2 text-sm text-slate-600">{upcoming.length} upcoming assessments and {visibleAnnouncements.length} school announcements.</p><button onClick={() => { setNotificationsOpen(false); goToSection('calendar') }} className="mt-3 text-xs font-bold text-blue-700">View updates <ArrowRight size={13} className="inline"/></button></div>}
          </div>
          <button onClick={signOut} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"><LogOut size={15}/><span className="hidden sm:inline">Sign out</span></button>
        </div>
      </div>
    </header>

    <div className="mx-auto flex max-w-[1600px]">
      <aside className="sticky top-[72px] hidden h-[calc(100vh-72px)] w-[250px] shrink-0 flex-col border-r border-slate-200 bg-white p-4 lg:flex">
        {nav}
        <div className="mt-auto rounded-2xl border border-emerald-100 bg-emerald-50 p-4"><Heart size={22} className="text-emerald-700"/><p className="mt-2 text-sm font-extrabold text-slate-800">We're here to help</p><p className="mt-1 text-xs leading-5 text-slate-600">Contact the school office for assistance with your family account.</p><a href="mailto:grobaltechtechnologies@gmail.com" className="mt-3 inline-flex items-center gap-2 text-xs font-black text-emerald-800">Contact support <ArrowRight size={14}/></a></div>
      </aside>
      {mobileNav && <div className="fixed inset-0 z-50 bg-slate-950/40 lg:hidden" onClick={() => setMobileNav(false)}><aside className="h-full w-[min(85vw,320px)] bg-white p-4 shadow-2xl" onClick={e => e.stopPropagation()}><div className="mb-5 flex items-center justify-between"><span className="font-black">Family navigation</span><button onClick={() => setMobileNav(false)} className="rounded-lg p-2 hover:bg-slate-100"><X size={20}/></button></div>{nav}</aside></div>}

      <main className="min-w-0 w-full max-w-full flex-1 overflow-x-hidden px-4 pb-28 pt-5 sm:px-6 sm:py-7 lg:px-7 lg:pb-7">
        <div className={activeNav === 'profile' ? 'hidden' : ''}>
        <section id="parent-section-dashboard" className={activeNav === 'dashboard' ? 'scroll-mt-24' : 'hidden'}>
          <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-blue-50 via-sky-50 to-indigo-100 px-5 py-6 sm:px-8 sm:py-7">
            <div className="pointer-events-none absolute -right-8 -top-16 h-56 w-56 rounded-full border-[30px] border-white/40"/><div className="pointer-events-none absolute -bottom-24 right-1/4 h-48 w-48 rounded-full bg-white/30"/>
            <div className="relative flex flex-wrap items-center justify-between gap-4 animate__animated animate__fadeInUp"><div className="flex items-center gap-4"><span className="grid h-14 w-14 place-items-center rounded-full bg-white text-emerald-600 shadow-sm"><Heart size={27} fill="currentColor"/></span><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">Family engagement</p><h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Welcome back, {parentName.split(' ')[0]}!</h1><p className="mt-1 text-sm text-slate-600">Here’s what’s happening with {selected?.name || 'your child'}{selected?.sex?.toLowerCase() === 'female' || selected?.sex?.toLowerCase() === 'f' ? ', your daughter' : selected?.sex?.toLowerCase() === 'male' || selected?.sex?.toLowerCase() === 'm' ? ', your son' : ''} at {selected?.schoolName || schoolName}.</p></div></div><div className="rounded-xl border border-white bg-white/90 px-4 py-3 text-sm font-bold text-slate-700 shadow-sm"><CalendarDays size={17} className="mr-2 inline text-blue-700"/>{new Date().toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}</div></div>
          </div>
        </section>

        <section aria-label="Quick actions" className={activeNav === 'dashboard' ? 'mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5' : 'hidden'}>
          {[{label:'Attendance',icon:Activity,target:'attendance'},{label:'Grades',icon:GraduationCap,target:'grades'},{label:'Reports',icon:FileText,target:'reports'},{label:'Fees',icon:Wallet,target:'fees'},{label:'School updates',icon:Bell,target:'calendar'}].map(action => { const Icon = action.icon; return <button key={action.target} onClick={() => goToSection(action.target)} className="flex min-w-0 items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-left text-xs font-bold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon size={18}/></span><span className="min-w-0 truncate">{action.label}</span></button> })}
        </section>

        {!children.length ? <div className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center"><Users size={34} className="mx-auto text-slate-400"/><h2 className="mt-3 text-lg font-black">No learners linked yet</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Your parent account is active, but no learner records are linked to it yet. Please contact the school office.</p></div> : <>
          {children.length > 1 && <section id="parent-section-children" className={activeNav === 'children' ? 'mt-5 scroll-mt-24' : 'hidden'}><div className="mb-3 flex items-center justify-between"><h2 className="font-black">My Children</h2><span className="text-xs font-semibold text-slate-500">{children.length} linked learners</span></div><Swiper modules={[Autoplay]} spaceBetween={12} slidesPerView={1.15} autoplay={{ delay: 5000, disableOnInteraction: true }} breakpoints={{ 640: { slidesPerView: 2.1 }, 1024: { slidesPerView: 3.1 } }} className="!pb-2">{children.map(child => <SwiperSlide key={child.id}><button onClick={() => setSelectedId(child.id)} className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition ${selected?.id === child.id ? 'border-blue-400 bg-blue-50 shadow-sm' : 'border-slate-200 bg-white hover:border-blue-200'}`}><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-100 font-black text-blue-800">{initials(child.name)}</span><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{child.name}</strong><span className="block truncate text-xs text-slate-500">{child.className} · {child.schoolName}</span></span><ChevronDown size={16} className="rotate-[-90deg] text-slate-400"/></button></SwiperSlide>)}</Swiper></section>}

          <section id="parent-section-children-card" className={activeNav === 'children' ? 'mt-5 scroll-mt-24 rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm sm:p-5' : 'hidden'}>
            <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[auto_minmax(0,1fr)_180px]"><div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 to-sky-50 text-3xl font-black text-blue-800 sm:h-28 sm:w-28">{selected?.passportPhotoUrl ? <img src={selected.passportPhotoUrl} alt={selected.name} className="h-full w-full object-cover"/> : initials(selected?.name || 'Learner')}</div><div className="min-w-0 max-w-full"><h2 className="whitespace-normal break-normal text-xl font-black leading-tight tracking-tight sm:text-2xl">{selected?.name}</h2><p className="mt-1 break-normal text-xs leading-5 text-slate-500">Admission no. {selected?.admission_no || selected?.learner_id || 'Pending'}</p></div><div className="col-span-2 min-w-0 border-t border-slate-100 pt-3 sm:col-span-1 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0"><div className="flex items-center gap-2 text-sm font-bold"><UserRound size={18} className="shrink-0 text-blue-600"/> Class placement</div><p className="mt-2 text-lg font-black">{selected?.className}</p><p className="text-xs text-slate-500">Roll number: {selected?.rollNumber || 'Pending'}</p></div></div>
          </section>

          <section id="parent-section-calendar" className={activeNav === 'calendar' ? 'mt-5 grid gap-4 lg:grid-cols-2' : 'hidden'}>
            <article className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-extrabold"><CalendarDays size={19} className="text-blue-600"/> Upcoming events & assessments</h2><span className="text-xs font-bold text-blue-700">{upcoming.length} scheduled</span></div>
              <div className="mt-4 space-y-3">{upcoming.map(item => <div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-blue-600 text-center text-white"><span className="text-[9px] font-black uppercase">{new Date(item.date).toLocaleDateString('en', { month: 'short' })}</span><span className="text-lg font-black leading-5">{new Date(item.date).getDate()}</span></div><div className="min-w-0"><p className="text-sm font-bold">{item.title}</p><p className="text-xs text-slate-500">{item.studentName}</p></div></div>)}{!upcoming.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No upcoming assessments have been published. Homework and school events will appear here when published.</p>}</div>
            </article>
            <article className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-extrabold"><Megaphone size={19} className="text-blue-600"/> School announcements</h2><span className="text-xs text-slate-500">{visibleAnnouncements.length} updates</span></div><div className="mt-4 space-y-3">{visibleAnnouncements.map(item => <div key={item.id} className="rounded-xl bg-blue-50/70 p-3"><p className="text-[10px] font-black uppercase text-blue-700">{item.priority || 'School notice'} · {shortDate(item.created_at)}</p><p className="mt-1 text-sm font-extrabold">{item.title}</p><p className="mt-1 text-xs leading-5 text-slate-600">{item.body}</p></div>)}{!visibleAnnouncements.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No current announcements for this learner.</p>}</div></article>
          </section>

          <section className={activeNav === 'dashboard' ? 'mt-5 grid gap-4 xl:grid-cols-3' : 'hidden'}>
            <article id="parent-section-attendance" className="scroll-mt-24 rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h3 className="flex items-center gap-2 font-extrabold"><CalendarDays size={19} className="text-blue-600"/> Attendance summary</h3><span className="text-xs text-slate-500">Recorded</span></div><div className="mt-5 flex items-center justify-center"><div className="relative grid h-36 w-36 place-items-center rounded-full" style={{ background: attendancePercent === null ? '#e2e8f0' : `conic-gradient(#22a45a ${attendancePercent}%, #e5e7eb 0)` }}><div className="grid h-28 w-28 place-items-center rounded-full bg-white text-center"><div><p className="text-3xl font-black text-emerald-700">{attendancePercent === null ? '—' : attendancePercent + '%'}</p><p className="text-xs font-semibold text-slate-500">Present</p></div></div></div></div><p className="mt-3 text-center text-sm font-bold text-slate-700">{childAttendance?.present ?? 0} of {childAttendance?.total ?? 0} recorded sessions</p><p className="mt-1 text-center text-xs text-slate-500">Based on attendance records available to the school portal.</p></article>
            <article id="parent-section-grades" className="scroll-mt-24 rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h3 className="flex items-center gap-2 font-extrabold"><TrendingUp size={19} className="text-emerald-600"/> Recent grades</h3><button onClick={() => goToSection('grades')} className="text-xs font-bold text-blue-700">View all <ArrowRight size={13} className="inline"/></button></div><div className="mt-3 space-y-2">{childMarks.slice(0, 3).map(mark => <div key={mark.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div className="min-w-0"><p className="truncate text-sm font-bold">{mark.title}</p><p className="text-[11px] text-slate-500">{shortDate(mark.date)}</p></div><span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-black text-emerald-700">{mark.score}{mark.maxScore ? ' / ' + mark.maxScore : ''}</span></div>)}{!childMarks.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No published grades are available yet.</p>}</div><p className="mt-3 text-xs text-slate-500">Only results published by the school are shown.</p></article>
            <article id="parent-section-calendar" className="scroll-mt-24 rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h3 className="flex items-center gap-2 font-extrabold"><CalendarDays size={19} className="text-blue-600"/> Upcoming events & homework</h3><span className="text-xs font-bold text-blue-700">{upcoming.length} scheduled</span></div><div className="mt-3 space-y-2">{upcoming.slice(0, 3).map(item => <div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-blue-600 text-center text-white"><span className="text-[9px] font-black uppercase">{new Date(item.date).toLocaleDateString('en', { month: 'short' })}</span><span className="text-lg font-black leading-5">{new Date(item.date).getDate()}</span></div><div className="min-w-0"><p className="truncate text-sm font-bold">{item.title}</p><p className="text-[11px] text-slate-500">{item.studentName}</p></div></div>)}{!upcoming.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No upcoming assessments have been published. Homework will appear here when the school publishes it.</p>}</div></article>
          </section>


          <section id="parent-section-reports" className={activeNav === 'reports' ? 'mt-5 scroll-mt-24 space-y-4' : 'hidden'}>
            <div className="rounded-[24px] bg-gradient-to-r from-blue-700 to-indigo-700 p-5 text-white sm:p-6">
              <div className="flex items-start gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15"><FileText size={25}/></span><div><p className="text-xs font-bold uppercase tracking-[.16em] text-blue-100">Official school records</p><h2 className="mt-1 text-xl font-black sm:text-2xl">Reports & published results</h2><p className="mt-1 text-sm leading-6 text-blue-100">See published assessment results throughout the term and official report cards only after the school issues them.</p></div></div>
              <div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">{termReports.filter((r: any) => r.student_id === selected?.id).length} official report cards</span><span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">{selected?.name}</span></div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div><h3 className="text-base font-black">Published term results</h3><p className="mt-1 text-xs leading-5 text-slate-500">Published Beginning-of-Term, Midterm and End-of-Term results are shown up to the current calendar year. Future-year results are not displayed here; official report cards are listed separately.</p></div>
                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">{marks.filter((m) => m.studentId === selected?.id).length} published results</span>
              </div>
              {(() => {
                const childResults = marks.filter((m) => m.studentId === selected?.id)
                const groups = new Map<string, Mark[]>()
                for (const result of childResults) {
                  const key = [result.academicYearId || result.academicYearName, result.termId || result.termName].join('|')
                  groups.set(key, [...(groups.get(key) || []), result])
                }
                return groups.size ? <div className="space-y-3">{[...groups.entries()].map(([key, results]) => <details key={key} className="group rounded-xl border border-slate-100 bg-slate-50/70" open>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3"><div><p className="text-sm font-black">{results[0].academicYearName} · {results[0].termName}</p><p className="mt-1 text-[11px] capitalize text-slate-500">{results.length} published assessment results</p></div><ChevronDown size={18} className="text-slate-400 transition group-open:rotate-180"/></summary>
                  <div className="space-y-2 border-t border-slate-200 p-3">{results.map(result => <div key={result.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3"><div className="min-w-0"><p className="text-sm font-bold">{result.title}</p><p className="mt-1 text-[11px] capitalize text-slate-500">{result.assessmentType} · {shortDate(result.date)}</p></div><span className="shrink-0 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-black text-emerald-700">{result.score}{result.maxScore ? ' / ' + result.maxScore : ''}</span></div>)}</div>
                </details>)}</div> : <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No published term results are available for {selected?.name || 'this learner'} yet.</p>
              })()}
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-base font-black">Official school report cards</h3><p className="text-xs text-slate-500">Only report cards actually issued and published by the school appear here.</p></div>
              {termReports.filter((r: any) => r.student_id === selected?.id).map((report: any) => { const recordedPromotion = promotionDecisions.find((item: any) => item.student_id === report.student_id && item.from_academic_year_id === report.academic_year_id); const reportYearNumber = Number((String(report.yearName).match(/\\d{4}/) || [])[0] || 0); const nextYearPlacement = !recordedPromotion && reportYearNumber ? historicalEnrolments.find((item: any) => item.student_id === report.student_id && item.school_id === report.school_id && Number((String(item.yearName).match(/\\d{4}/) || [])[0] || 0) === reportYearNumber + 1 && item.class_id !== report.class_id) : null; const promotion = recordedPromotion?.decision === 'promoted' && recordedPromotion.to_class_id ? recordedPromotion : nextYearPlacement ? { decision: 'promoted', to_class_id: nextYearPlacement.class_id, decision_note: 'Verified from the learner’s next academic-year class enrolment.' } : null; const nextClassName = promotion ? (historicalEnrolments.find((item: any) => item.student_id === report.student_id && item.school_id === report.school_id && item.academic_year_id !== report.academic_year_id && item.class_id === promotion.to_class_id)?.className || nextYearPlacement?.className || '') : ''; return <details key={report.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                  <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-black text-blue-700">{report.yearName}</span><span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{report.termName}</span>{report.term_number === 3 && promotion && <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-black uppercase text-emerald-700">Promoted{nextClassName ? ' to ' + nextClassName : ''}</span>}</div><h3 className="mt-2 text-base font-black">{report.className} · {report.report_number || 'Term report'}</h3><p className="mt-1 text-xs text-slate-500">Officially published {shortDate(report.published_at ? report.published_at.slice(0, 10) : null)}</p></div>
                  <div className="flex items-center gap-3"><div className="text-right"><p className="text-xl font-black text-emerald-700">{report.overall_percentage == null ? '—' : Number(report.overall_percentage).toFixed(1) + '%'}</p><p className="text-xs font-bold text-slate-500">Grade {report.overall_grade || '—'}</p></div><ChevronDown className="text-slate-400 transition group-open:rotate-180" size={20}/></div>
                </summary>
                <div className="border-t border-slate-100 bg-slate-50 p-3 sm:p-5">
                  
                  <ParentIssuedReportCard report={report} child={selected} yearName={report.yearName} termName={report.termName} className={report.className} promotionDecision={report.term_number === 3 ? promotion : null} nextClassName={nextClassName} assessmentMarks={allReportMarks.filter((mark: Mark) => mark.studentId === report.student_id && mark.academicYearId === report.academic_year_id && mark.termId === report.term_id)}/>
                </div>
              </details>})}
              {!termReports.some((r: any) => r.student_id === selected?.id) && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center"><FileText size={30} className="mx-auto text-slate-400"/><h3 className="mt-3 font-black">No official report cards issued yet</h3><p className="mt-1 text-sm leading-6 text-slate-500">An official report card will appear here only after the school generates, issues and publishes it. Published assessment results remain available above even when no report card exists for a term.</p></div>}
            </div>
          </section>

          <section id="parent-section-history" className={activeNav === 'grades' || activeNav === 'attendance' ? 'mt-5 scroll-mt-24 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm' : 'hidden'}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="text-lg font-black">Your child’s school journey</h2><p className="mt-1 text-xs text-slate-500">Historical enrolments, published academic results and learning progress across school years.</p></div>
              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">{historicalEnrolments.filter((e: any) => e.student_id === selected?.id).length} enrolment records</span>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className={activeNav === 'attendance' ? '' : 'hidden'}><h3 className="mb-2 text-sm font-extrabold">Attendance history</h3><div className="max-h-72 space-y-2 overflow-y-auto">{attendanceHistory.filter((x: any) => x.student_id === selected?.id).map((x: any) => <div key={x.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div><p className="text-sm font-bold">{shortDate(x.attendance_date)}</p><p className="text-xs text-slate-500">{x.session_type || 'School session'}{x.remarks ? ' · ' + x.remarks : ''}</p></div><span className="text-xs font-bold capitalize text-slate-700">{x.status}</span></div>)}{!attendanceHistory.some((x: any) => x.student_id === selected?.id) && <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">No attendance records are available.</p>}</div></div>
              <div className={activeNav === 'children' ? '' : 'hidden'}><h3 className="mb-2 text-sm font-extrabold">Academic-year and class history</h3><div className="max-h-72 space-y-2 overflow-y-auto">{historicalEnrolments.filter((e: any) => e.student_id === selected?.id).map((e: any) => <div key={e.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div><p className="text-sm font-bold">{e.className}</p><p className="text-xs text-slate-500">{e.yearName}</p></div><span className="text-[11px] text-slate-500">{e.status || 'Enrolled'}</span></div>)}{!historicalEnrolments.some((e: any) => e.student_id === selected?.id) && <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">No historical enrolment records are available.</p>}</div></div>
              <div className={activeNav === 'grades' ? '' : 'hidden'}><h3 className="mb-2 text-sm font-extrabold">Learning and competency progress</h3><div className="max-h-72 space-y-2 overflow-y-auto">{competencies.filter((x: any) => x.student_id === selected?.id).map((x: any) => <div key={x.id} className="rounded-xl bg-slate-50 p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-bold">{x.competency}</p><span className="text-[10px] font-bold uppercase text-emerald-700">{x.progress_level || 'Progress recorded'}</span></div><p className="mt-1 text-xs leading-5 text-slate-600">{x.observation || 'Learning observation recorded.'}</p><p className="mt-1 text-[10px] text-slate-400">{shortDate(x.observed_on)}</p></div>)}{!competencies.some((x: any) => x.student_id === selected?.id) && <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">No competency observations are available.</p>}</div></div>
            </div>
            <div className={activeNav === 'grades' ? 'mt-4 border-t border-slate-100 pt-4' : 'hidden'}><h3 className="mb-2 text-sm font-extrabold">Published assessment history</h3><div className="grid gap-2 sm:grid-cols-2">{childMarks.map(mark => <div key={mark.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div className="min-w-0"><p className="truncate text-sm font-bold">{mark.title}</p><p className="text-[11px] text-slate-500">{shortDate(mark.date)}</p></div><strong className="shrink-0 text-sm text-emerald-700">{mark.score}{mark.maxScore ? ' / ' + mark.maxScore : ''}</strong></div>)}{!childMarks.length && <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">No published assessment results are available.</p>}</div><p className="mt-2 text-[11px] text-slate-500">Unpublished or draft results are intentionally not shown to parents.</p></div>
          </section>

          <section className="mt-4 grid gap-4 xl:grid-cols-3">
            <article className={activeNav === 'dashboard' ? 'rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm xl:col-span-1' : 'hidden'}><div className="flex items-center justify-between"><h3 className="flex items-center gap-2 font-extrabold"><Megaphone size={19} className="text-blue-600"/> Latest announcements</h3><span className="text-xs text-slate-500">{visibleAnnouncements.length} updates</span></div><div className="mt-3 space-y-3">{visibleAnnouncements.slice(0, 3).map(a => <div key={a.id} className="rounded-xl bg-blue-50/70 p-3"><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-black uppercase tracking-wider text-blue-700">{a.priority || 'School notice'}</span><span className="text-[10px] text-slate-500">{shortDate(a.created_at)}</span></div><p className="mt-1 text-sm font-extrabold">{a.title}</p><p className="mt-1 line-clamp-3 text-xs leading-5 text-slate-600">{a.body}</p></div>)}{!visibleAnnouncements.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No current announcements for this learner.</p>}</div></article>
            <article id="parent-section-fees" className={activeNav === 'fees' ? 'scroll-mt-24 rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm' : 'hidden'}><div className="flex items-center justify-between"><h3 className="flex items-center gap-2 font-extrabold"><CircleDollarSign size={19} className="text-blue-600"/> Fees & payments</h3><Wallet size={18} className="text-slate-400"/></div><p className="mt-4 text-xs font-semibold text-slate-500">Outstanding assessed balance</p><p className="mt-1 text-2xl font-black text-rose-600">{money(totalDue, childFees[0]?.currency_code || 'UGX')}</p><div className="mt-3 space-y-2">{childFees.slice(0, 3).map(f => <div key={f.id} className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs"><span className="text-slate-600">Fee assessment · due {shortDate(f.due_date)}</span><strong>{money(f.amount, f.currency_code)}</strong></div>)}{!childFees.length && <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">No fee assessments are currently available.</p>}</div><p className="mt-3 text-[11px] leading-5 text-slate-500">Outstanding amounts are calculated from payments allocated to each fee assessment. Unallocated legacy payments may not be reflected here; confirm your final statement with the school bursar.</p></article>
            <article id="parent-section-resources" className={activeNav === 'resources' ? 'scroll-mt-24 rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm' : 'hidden'}><div className="flex items-center justify-between"><h3 className="flex items-center gap-2 font-extrabold"><BookOpen size={19} className="text-emerald-600"/> Learning resources</h3><Library size={18} className="text-slate-400"/></div><div className="mt-4 rounded-xl bg-emerald-50 p-4"><ClipboardList size={23} className="text-emerald-700"/><p className="mt-2 text-sm font-extrabold">School library</p><p className="mt-1 text-xs leading-5 text-slate-600">Library loans, reading materials and digital resources will appear here when made available to parent accounts.</p></div><div className="mt-3 rounded-xl bg-slate-50 p-4"><MessageSquare size={21} className="text-blue-700"/><p className="mt-2 text-sm font-extrabold">Homework & classwork</p><p className="mt-1 text-xs leading-5 text-slate-500">Homework publishing is not yet connected to this parent dashboard.</p></div></article>
          </section>

          <section className={activeNav === 'messages' || activeNav === 'settings' ? 'mt-4 grid gap-4 lg:grid-cols-2' : 'hidden'}>
            <article id="parent-section-messages" className={activeNav === 'messages' ? 'scroll-mt-24 rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm' : 'hidden'}><h3 className="flex items-center gap-2 font-extrabold"><MessageSquare size={18} className="text-blue-600"/> School messages</h3><p className="mt-2 text-sm leading-6 text-slate-500">School announcements are shown above. Direct parent–school messaging will appear here when the school communication inbox is enabled.</p></article>
            <article id="parent-section-settings" className={activeNav === 'settings' ? 'scroll-mt-24 rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm' : 'hidden'}><h3 className="flex items-center gap-2 font-extrabold"><Settings size={18} className="text-slate-500"/> Parent account settings</h3><p className="mt-2 text-sm leading-6 text-slate-500">Your account: {email}. For password or contact-detail changes, please contact the school office.</p></article>
            <article className="hidden"><h3 className="font-extrabold">All linked learners</h3><div className="mt-3 divide-y divide-slate-100">{children.map(child => <button key={child.id} onClick={() => { setSelectedId(child.id); goToSection('dashboard') }} className="flex w-full items-center gap-3 py-3 text-left"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-sm font-black text-blue-700">{initials(child.name)}</span><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{child.name}</strong><span className="text-xs text-slate-500">{child.schoolName} · {child.className}</span></span><ArrowRight size={16} className="text-slate-400"/></button>)}</div></article>
            <article className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm"><h3 className="font-extrabold">Account details</h3><div className="mt-4 space-y-3 text-sm"><p className="flex items-center gap-3 text-slate-600"><UserRound size={17} className="text-slate-400"/>{parentName}</p><p className="flex items-center gap-3 break-all text-slate-600"><Mail size={17} className="shrink-0 text-slate-400"/>{email}</p><p className="flex items-center gap-3 text-slate-600"><ShieldCheck size={17} className="text-emerald-600"/> Verified school portal session</p></div></article>
          </section>
        </>}
        </div>
        {mobileTab === 'profile' && <section className={activeNav === 'profile' ? 'mx-auto w-full max-w-3xl space-y-5 pb-5' : 'hidden'}>
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-6 text-white shadow-lg sm:p-8"><div className="flex min-w-0 items-center gap-4"><div className="grid h-20 w-20 shrink-0 place-items-center rounded-full border-4 border-white/30 bg-white/15 text-2xl font-black">{initials(parentName)}</div><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[.18em] text-blue-100">Parent account</p><h1 className="mt-1 break-words text-2xl font-black">{parentName}</h1><p className="mt-1 break-all text-sm text-blue-100">{email}</p></div></div><div className="mt-5 flex flex-wrap gap-2"><span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">{children.length} linked {children.length === 1 ? 'child' : 'children'}</span><span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">Secure parent portal</span></div></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><div className="mb-3 flex items-center justify-between"><div><h2 className="font-black">My Children</h2><p className="text-xs text-slate-500">Learners connected to your account</p></div><Users className="text-blue-600" size={20}/></div><div className="divide-y divide-slate-100">{children.map(child => <button key={child.id} onClick={() => { setSelectedId(child.id); openMobileTab('children') }} className="flex w-full min-w-0 items-center gap-3 py-3 text-left">{child.passportPhotoUrl ? <img src={child.passportPhotoUrl} alt={child.name} className="h-12 w-12 shrink-0 rounded-xl object-cover"/> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 font-black text-blue-700">{initials(child.name)}</span>}<span className="min-w-0 flex-1"><strong className="block truncate text-sm">{child.name}</strong><span className="block truncate text-xs text-slate-500">{child.schoolName} · {child.className}</span></span><ChevronRight size={18} className="shrink-0 text-slate-400"/></button>)}</div>{!children.length && <p className="text-sm text-slate-500">No learners are linked to this account yet.</p>}</div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 px-4 py-4 sm:px-5"><h2 className="font-black">Account & preferences</h2><p className="text-xs text-slate-500">Manage your parent portal information</p></div><div className="divide-y divide-slate-100">
            <div className="flex items-start gap-3 p-4 sm:px-5"><UserRound className="mt-0.5 shrink-0 text-blue-600" size={20}/><div className="min-w-0 flex-1"><p className="text-sm font-bold">Personal Information</p><p className="mt-1 break-words text-xs leading-5 text-slate-500">{parentName}</p><p className="break-all text-xs leading-5 text-slate-500">{email}</p><p className="text-xs leading-5 text-slate-500">{parentPhone || 'Phone number not provided'}</p></div></div>
            <div className="flex items-start gap-3 p-4 sm:px-5"><BellRing className="mt-0.5 shrink-0 text-blue-600" size={20}/><div className="min-w-0 flex-1"><p className="text-sm font-bold">Notification Settings</p><p className="mt-1 text-xs leading-5 text-slate-500">School announcements and published assessment updates appear in your dashboard. Delivery preferences are managed by the school and are not yet configurable here.</p></div></div>
            <div className="flex items-start gap-3 p-4 sm:px-5"><LockKeyhole className="mt-0.5 shrink-0 text-blue-600" size={20}/><div className="min-w-0 flex-1"><p className="text-sm font-bold">Privacy & Security</p><p className="mt-1 text-xs leading-5 text-slate-500">Your children’s records are limited to learners linked to this parent account. Always sign out on shared devices.</p></div></div>
            <div className="flex items-start gap-3 p-4 sm:px-5"><Link2 className="mt-0.5 shrink-0 text-blue-600" size={20}/><div className="min-w-0 flex-1"><p className="text-sm font-bold">Linked Accounts</p><p className="mt-1 text-xs leading-5 text-slate-500">{[...new Set(children.map(child => child.schoolName))].join(' · ') || 'No school accounts linked yet'}</p></div></div>
            <div className="flex items-start gap-3 p-4 sm:px-5"><Languages className="mt-0.5 shrink-0 text-blue-600" size={20}/><div className="min-w-0 flex-1"><p className="text-sm font-bold">Language & Region</p><p className="mt-1 text-xs leading-5 text-slate-500">English · Uganda (UGX). Language and regional preferences are currently display defaults.</p></div></div>
            <div className="flex items-start gap-3 p-4 sm:px-5"><HelpCircle className="mt-0.5 shrink-0 text-blue-600" size={20}/><div className="min-w-0 flex-1"><p className="text-sm font-bold">Help & Support</p><p className="mt-1 break-all text-xs leading-5 text-slate-500">grobaltechtechnologies@gmail.com</p><a href="tel:+256707836076" className="text-xs font-semibold text-blue-700">+256 707 836 076</a></div></div>
            <div className="flex items-start gap-3 p-4 sm:px-5"><Globe2 className="mt-0.5 shrink-0 text-blue-600" size={20}/><div className="min-w-0 flex-1"><p className="text-sm font-bold">About the App</p><p className="mt-1 text-xs leading-5 text-slate-500">Grobaltech School Management · Parent & Family Portal</p></div></div>
          </div></div>
          <button onClick={signOut} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white px-4 py-4 text-sm font-extrabold text-rose-700 shadow-sm"><LogOut size={18}/> Log Out</button>
        </section>}
        <footer className="mt-8 border-t border-slate-200 bg-white/80 px-4 py-6 text-center text-xs text-slate-500"><p className="font-extrabold text-slate-800">{selected?.schoolName || schoolName}</p>{(selected?.schoolAddress || selected?.schoolDistrict || selected?.schoolCountry) && <p className="mt-1">{[selected.schoolAddress, selected.schoolDistrict, selected.schoolCountry].filter(Boolean).join(', ')}</p>}<div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">{selected?.schoolPhone && <a href={`tel:${selected.schoolPhone}`} className="font-semibold text-blue-700">{selected.schoolPhone}</a>}{selected?.schoolEmail && <a href={`mailto:${selected.schoolEmail}`} className="font-semibold text-blue-700">{selected.schoolEmail}</a>}</div><p className="mt-3 text-[10px] text-slate-400">© {new Date().getFullYear()} {selected?.schoolName || schoolName}. School portal powered by Grobaltech Technologies.</p></footer>
      </main>
    </div>
    <nav aria-label="Parent mobile navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur lg:hidden">{([{id:'home',label:'Home',icon:Home},{id:'children',label:'Children',icon:Users},{id:'updates',label:'Updates',icon:CalendarDays},{id:'profile',label:'Profile',icon:UserCircle2}] as const).map(item => { const Icon = item.icon; const active = mobileTab === item.id; return <button key={item.id} onClick={() => openMobileTab(item.id)} className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-bold ${active ? 'text-blue-700' : 'text-slate-500'}`}><Icon size={21}/><span className="max-w-full truncate">{item.label}</span></button> })}</nav>
  </div>
}