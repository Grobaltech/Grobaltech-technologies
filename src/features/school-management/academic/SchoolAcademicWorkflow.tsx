import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { CalendarDays, ClipboardList, GraduationCap, Printer, RefreshCw, Save, Users, Plus, Trash2 } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { supabase } from '../../../lib/supabase'
import Code39Barcode from '../reports/Code39Barcode'
import { UGANDA_GRADING_PROFILES, gradingProfileForLevel } from './grading'
import { buildTermReportRows, canonicalReportAssessments, indexReportMarks, examColumn, ordinal, overallTermAverage, rankWithinCohort, summarizeExamColumns } from './report-calculations'
import { approveSchoolAssessment, insertSchoolAssessment, publishSchoolAssessment, returnSchoolAssessmentForCorrection, reviewSchoolAssessment, saveAcademicTermReport, saveSchoolAssessmentMarks, submitSchoolAssessment } from '../examinations/services/examinations.service'
import { createLearnerPhotoSignedUrl, getAcademicWorkflowUserId, loadAcademicAssessmentEnrolments, loadAcademicAssessmentMarks, loadAcademicPeriodData, loadAcademicReportCohort, loadAcademicTimetable, loadAcademicTimetableStaff, loadMyAcademicTimetableEnrolments, loadAcademicWorkflowData, loadLearnerAnnualAssessmentData } from './services/academic-workflow.service'
import { saveAcademicEnrolment, saveAcademicTeacherAssignment, saveSchoolGradeScale, saveSchoolPromotionRules } from './services/academic-mutations.service'
import { autoAllocateClassStreams, DEFAULT_STREAM_NAMES, saveClassStreams } from './services/academic-streams.service'
import { recordLearnerPromotion } from './services/promotion.service'
import { insertAcademicTimetableLesson, insertGeneratedTimetableLessons, publishSchoolTimetableDraft } from '../timetable/services/timetable.service'
import { buildTeachingSlots, generateTeachingTimetable, type GeneratedLesson } from '../timetable/services/timetable-generator.service'
import { loadSchoolOperationalConfig } from '../settings/operationalSettings.service'

type Props={section:'timetable'|'examinations'|'report-cards';schoolId:string;primaryColor:string;role:string}
type Tab='enrolment'|'teachers'|'timetable'|'assessments'|'marks'|'reports'
type Row={id:string;name:string;level_code?:string}
type Student={id:string;person_id:string;admission_no:string|null;passport_photo_path?:string|null;passport_photo_url?:string|null;person?:{first_name:string;last_name:string;other_names:string|null;date_of_birth?:string|null;sex?:string|null}}
type Staff={user_id:string;full_name:string;email:string;role:string;active:boolean}
type Subject={id:string;name:string;code:string}
type Assignment={id:string;teacher_user_id:string;class_id:string;subject_id:string;academic_year_id:string;is_class_teacher:boolean;active:boolean;is_demo_data?:boolean}
type Assessment={id:string;class_id:string;subject_id:string;academic_year_id:string;term_id:string;title:string;assessment_type:string;max_score:number;weight:number;status:string}
type Enrolment={id:string;student_id:string;class_id:string;stream_id:string|null;academic_year_id:string;term_id:string;status:string}
type Mark={id:string;assessment_id:string;student_id:string;score:number;remarks:string|null}
type Lesson={id:string;class_id:string;stream_id?:string|null;subject_id:string;teacher_user_id:string;term_id:string;day_of_week:number;starts_at:string;ends_at:string;room:string|null;status?:'draft'|'published';is_demo_data?:boolean}
type Term={id:string;academic_year_id:string;number:number;starts_on:string;ends_on:string}
type GradeBand={grade:string;min:number;max:number;remark?:string;profile_id?:string}
type Attendance={id:string;student_id:string;attendance_date:string;session_type:string;status:string;remarks:string|null;is_demo_data?:boolean}
type Competency={id:string;student_id:string;observed_on:string;competency:string;observation:string|null;progress_level:string}
type TermReport={id:string;student_id:string;stream_id:string|null;term_id:string;report_number:string;qr_token:string;status:'draft'|'published'|'withdrawn';class_teacher_remarks:string|null;director_of_studies_remarks:string|null;headteacher_remarks:string|null;next_term_starts_on:string|null;next_term_ends_on:string|null;next_term_fees_note:string|null;stream_position:number|null;stream_population:number|null;class_position:number|null;class_population:number|null;exam_column_totals:any;results_snapshot:any[];overall_percentage:number|null;overall_grade:string|null;published_at:string|null;published_by:string|null;learner_snapshot:any;school_snapshot:any;attendance_snapshot:any[];competency_snapshot:any[]}
const input='w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400'
const btn='inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50'
const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
function Field({label,children}:{label:string;children:ReactNode}){return <label className="block"><span className="mb-1.5 block text-xs font-bold text-slate-500">{label}</span>{children}</label>}
function Panel({title,detail,children}:{title:string;detail:string;children:ReactNode}){return <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="font-extrabold text-slate-900">{title}</h3><p className="mb-4 mt-1 text-xs text-slate-500">{detail}</p>{children}</section>}

function cleanReportText(value:unknown){
 return String(value||'')
  .replace(/SIMULATED HISTORICAL MARK\s*[—-]\s*not an actual examination result\.?/ig,'')
  .replace(/SIMULATED HISTORICAL OBSERVATION\s*[—-]\s*not an actual recorded teacher assessment\.?/ig,'')
  .replace(/^SIMULATED HISTORICAL:\s*/i,'')
  .replace(/\s{2,}/g,' ').trim()
}
function cleanReportObservation(value:unknown){return cleanReportText(value)}
function cleanAssessmentTitle(value:unknown){return cleanReportText(value)}
function progressLevelLabel(value:unknown){
 const text=String(value||'').replaceAll('_',' ').trim()
 return text?text.charAt(0).toUpperCase()+text.slice(1).toLowerCase():'Recorded'
}

export default function SchoolAcademicWorkflow({section,schoolId,primaryColor,role}:Props){
 const [tab,setTab]=useState<Tab>(section==='timetable'?'timetable':section==='report-cards'?'reports':'assessments')
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const [currentUserId,setCurrentUserId]=useState('')
 const [classes,setClasses]=useState<Row[]>([]),[streams,setStreams]=useState<{id:string;class_id:string;name:string;academic_year_id:string|null;active:boolean;sort_order:number}[]>([]),[years,setYears]=useState<Row[]>([]),[terms,setTerms]=useState<Term[]>([])
 const [streamSettings,setStreamSettings]=useState<{class_id:string;academic_year_id:string;stream_count:number;stream_names:string[]}[]>([])
 const [streamConfig,setStreamConfig]=useState({class_id:'',academic_year_id:'',stream_count:3,stream_names:['Sunshine','Rainbow','Blossom']})
 const [streamAllocationResult,setStreamAllocationResult]=useState<{stream:string;count:number}[]>([])
 const [students,setStudents]=useState<Student[]>([]),[staff,setStaff]=useState<Staff[]>([]),[subjects,setSubjects]=useState<Subject[]>([])
 const [assignments,setAssignments]=useState<Assignment[]>([]),[assessments,setAssessments]=useState<Assessment[]>([])
 const [timetablePolicy,setTimetablePolicy]=useState({schoolStart:'08:30',schoolEnd:'16:00',periodMinutes:40,breaks:[{start:'10:30',end:'11:00'}]})
 const [generatorRules,setGeneratorRules]=useState({lessonsPerSubjectPerWeek:3,maxTeacherPeriodsPerWeek:30,maxConsecutiveSubjectPeriods:2,days:[1,2,3,4,5]})
 const [reservedLessons,setReservedLessons]=useState<GeneratedLesson[]>([]),[generatedDraft,setGeneratedDraft]=useState<GeneratedLesson[]>([]),[generatorWarnings,setGeneratorWarnings]=useState<string[]>([]),[generatorLoads,setGeneratorLoads]=useState<{teacherUserId:string;periods:number}[]>([])
 const [reservedAssignment,setReservedAssignment]=useState(''),[reservedDay,setReservedDay]=useState('1'),[reservedStart,setReservedStart]=useState('08:30'),[reservedDuration,setReservedDuration]=useState('40'),[reservedStream,setReservedStream]=useState('')
 const [timetableTerm,setTimetableTerm]=useState('')
 const [timetableClass,setTimetableClass]=useState('')
 const [timetableStream,setTimetableStream]=useState('')
 const [timetableEnrolments,setTimetableEnrolments]=useState<Enrolment[]>([])
 const [enrolments,setEnrolments]=useState<Enrolment[]>([]),[marks,setMarks]=useState<Mark[]>([]),[lessons,setLessons]=useState<Lesson[]>([])
 const [enrolmentClassFilter,setEnrolmentClassFilter]=useState('')
 const [reports,setReports]=useState<TermReport[]>([]),[gradeBands,setGradeBands]=useState<GradeBand[]>([])
 const [promotionRules,setPromotionRules]=useState({minimum_average:50,require_all_subjects:false,calculation_method:'third_term',below_passmark_action:'school_decision',term_weights:{term1:33.33,term2:33.33,term3:33.34}})
 const [levelProgression,setLevelProgression]=useState<{code:string;name:string;next_level_code:string|null;is_cycle_final:boolean}[]>([])
 const [primarySubjectPolicy,setPrimarySubjectPolicy]=useState<{p1_p3:string[];p4_p7:string[]}>({p1_p3:['PENG','MATH','LIT1','LIT2','RE'],p4_p7:['PENG','MATH','SCI','SST']})
 const [candidateAssessmentPolicy,setCandidateAssessmentPolicy]=useState<{p7:string;s4:string;s6:string}>({p7:'normal',s4:'normal',s6:'normal'})
 const [attendanceRecords,setAttendanceRecords]=useState<Attendance[]>([]),[competencyRecords,setCompetencyRecords]=useState<Competency[]>([])
 const [schoolInfo,setSchoolInfo]=useState({name:'School',contact_phone:'',contact_email:'',address:'',district:'',logo_url:''})
 const [gradeDraft,setGradeDraft]=useState({grade:'A',min:'80',max:'100',remark:'Excellent'})
 const [classTeacherRemarks,setClassTeacherRemarks]=useState(''),[directorOfStudiesRemarks,setDirectorOfStudiesRemarks]=useState(''),[headteacherRemarks,setHeadteacherRemarks]=useState('')
 const [nextTermStarts,setNextTermStarts]=useState(''),[nextTermEnds,setNextTermEnds]=useState(''),[nextTermFeesNote,setNextTermFeesNote]=useState('')
 const [enrol,setEnrol]=useState({student_id:'',class_id:'',stream_id:'',academic_year_id:'',term_id:''})
 const [teacher,setTeacher]=useState({teacher_user_id:'',class_id:'',subject_id:'',academic_year_id:'',is_class_teacher:false})
 const [lesson,setLesson]=useState({assignment_id:'',term_id:'',day_of_week:'1',starts_at:'08:30',ends_at:'09:10',room:'',stream_id:''})
 const [exam,setExam]=useState({class_id:'',subject_id:'',academic_year_id:'',term_id:'',title:'',assessment_type:'beginning_of_term',max_score:'100',weight:'100',scheduled_on:''})
 const [assessmentId,setAssessmentId]=useState(''),[assessmentEnrolments,setAssessmentEnrolments]=useState<Enrolment[]>([]),[scores,setScores]=useState<Record<string,{score:string;remarks:string}>>({})
 const [reportPhotoUrl,setReportPhotoUrl]=useState('')
 const [annualAssessmentData,setAnnualAssessmentData]=useState<{terms:any[];assessments:Assessment[];marks:Mark[]}|null>(null)
 const [annualPromotionLoading,setAnnualPromotionLoading]=useState(false)
 const [reportStudent,setReportStudent]=useState(''),[reportClass,setReportClass]=useState(''),[reportStream,setReportStream]=useState(''),[reportYear,setReportYear]=useState(''),[reportTerm,setReportTerm]=useState(''),[reportCohortRows,setReportCohortRows]=useState<Enrolment[]>([])

 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const [data,operationalConfig,userId]=await Promise.all([loadAcademicWorkflowData(schoolId),loadSchoolOperationalConfig(schoolId),getAcademicWorkflowUserId()])
   setCurrentUserId(userId||'')
   const timetableSettings=operationalConfig.timetable?.settings||{}
   const configuredStart=typeof timetableSettings.school_start==='string'?timetableSettings.school_start:'08:30'
   const configuredPeriod=Number(timetableSettings.period_minutes)||40
   const configuredEnd=typeof timetableSettings.school_end==='string'?timetableSettings.school_end:'16:00'
   const configuredBreaks=Array.isArray(operationalConfig.timetable?.breaks)?operationalConfig.timetable.breaks.filter((x:any)=>x&&typeof x.start==='string'&&typeof x.end==='string').map((x:any)=>({start:x.start,end:x.end})):[]
   setTimetablePolicy({schoolStart:configuredStart,schoolEnd:configuredEnd,periodMinutes:configuredPeriod,breaks:configuredBreaks.length?configuredBreaks:[{start:'10:30',end:'11:00'},{start:'13:00',end:'14:00'}]});setReservedStart(configuredStart);setReservedDuration(String(configuredPeriod))
   setLesson(current=>{if(current.starts_at!=='08:30'||current.ends_at!=='09:10')return current;const [h,m]=configuredStart.split(':').map(Number);const end=h*60+m+configuredPeriod;return {...current,starts_at:configuredStart,ends_at:String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0')}})
   const configuredAcademic=operationalConfig.academics||{}
   const savedCandidatePolicy=configuredAcademic.candidate_assessment_policy||{}
   setCandidateAssessmentPolicy({p7:savedCandidatePolicy.p7==='mock_only'?'mock_only':'normal',s4:savedCandidatePolicy.s4==='mock_only'?'mock_only':'normal',s6:savedCandidatePolicy.s6==='mock_only'?'mock_only':'normal'})
   const configuredYearLabels=Array.isArray(configuredAcademic.academic_years)?configuredAcademic.academic_years.map((x:any)=>String(x).trim()).filter(Boolean):[]
   const configuredTermLabels=Array.isArray(configuredAcademic.terms)?configuredAcademic.terms.map((x:any)=>String(x).trim().toLowerCase()).filter(Boolean):[]
   const loadedYearsAll=data.years as Row[]
   const matchedYears=loadedYearsAll.filter(year=>configuredYearLabels.includes(year.name))
   const loadedYears=matchedYears.length?matchedYears:loadedYearsAll
   const loadedTermsAll=data.terms as Term[]
   const matchedTerms=loadedTermsAll.filter(term=>configuredTermLabels.includes(('term '+term.number).toLowerCase())||configuredTermLabels.includes(String(term.number)))
   const loadedTerms=matchedTerms.length?matchedTerms:loadedTermsAll
   const configuredLevels=Array.isArray(operationalConfig.school_profile?.levels)?operationalConfig.school_profile.levels.map((x:any)=>String(x).trim().toLowerCase()).filter(Boolean):[]
   const allClasses=data.classes as Row[]
   const matchedClasses=allClasses.filter(row=>configuredLevels.includes(String(row.level_code||'').toLowerCase())||configuredLevels.includes(String(row.name||'').toLowerCase()))
   const availableClasses=matchedClasses.length?matchedClasses:allClasses
   const availableStreams=data.streams as {id:string;class_id:string;name:string;academic_year_id:string|null;active:boolean;sort_order:number}[]
   const configuredSubjectNames=Array.isArray(configuredAcademic.subjects)?configuredAcademic.subjects.map((x:any)=>String(x).trim().toLowerCase()).filter(Boolean):[]
   const availableSubjects=(data.subjects as Subject[]).filter(subject=>!configuredSubjectNames.length||configuredSubjectNames.includes(subject.name.toLowerCase())||configuredSubjectNames.includes(subject.code.toLowerCase()))
   setStudents(data.students as Student[]);setClasses(availableClasses)
   setStreams(availableStreams);setStreamSettings((data.streamSettings||[]) as {class_id:string;academic_year_id:string;stream_count:number;stream_names:string[]}[])
   setYears(loadedYears);setTerms(loadedTerms)
   setStaff((data.staff as Staff[]).filter(x=>x.active&&['teacher','subject_teacher','class_teacher','general_teacher','director_of_studies','assistant_director_of_studies'].includes(x.role)))
   setSubjects(availableSubjects);setAssignments(data.assignments as Assignment[])
   // Large academic histories are loaded only for the selected year and term below.
   setAssessments([]);setEnrolments([]);setMarks([]);setReports([])
   setAttendanceRecords([]);setCompetencyRecords([])
   const initialYear=loadedYears[0]?.id||''
   setStreamConfig(current=>({...current,academic_year_id:current.academic_year_id||initialYear,class_id:current.class_id||availableClasses[0]?.id||''}))
   const initialTerm=loadedTerms.find(term=>term.academic_year_id===initialYear)?.id||''
   setReportYear(current=>current||initialYear)
   setReportTerm(current=>current||initialTerm)
   setReportClass(current=>current||availableClasses[0]?.id||'')
   setTimetableClass(current=>current||(['teacher','subject_teacher','general_teacher','student','parent','guardian'].includes(role)?'':role==='class_teacher'?((data.assignments as Assignment[]).find(x=>x.teacher_user_id===userId&&x.is_class_teacher)?.class_id||''):(availableClasses[0]?.id||'')))
   setTimetableTerm(current=>current&&loadedTerms.some(term=>term.id===current)?current:initialTerm)
   const savedGrades=(configuredAcademic.grading?.bands||configuredAcademic.grading?.report_grade_scale||data.settings?.report_grade_scale||[]) as GradeBand[]
   const migratedGrades=savedGrades.map(g=>({...g,profile_id:g.profile_id||'upper_primary'}))
   const configuredProfiles=new Set(migratedGrades.map(g=>g.profile_id))
   const defaultGrades=UGANDA_GRADING_PROFILES.filter(p=>!configuredProfiles.has(p.id)).flatMap(p=>p.bands.map(g=>({...g,profile_id:p.id})))
   setGradeBands([...migratedGrades,...defaultGrades])
   const savedPolicy=(configuredAcademic.primary_subject_policy||configuredAcademic.subject_selection?.primary_subject_policy||data.settings?.primary_subject_policy) as {p1_p3?:string[];p4_p7?:string[]}|null
   setPrimarySubjectPolicy({p1_p3:savedPolicy?.p1_p3||['PENG','MATH','LIT1','LIT2','RE'],p4_p7:savedPolicy?.p4_p7||['PENG','MATH','SCI','SST']})
   setLevelProgression(data.levels as {code:string;name:string;next_level_code:string|null;is_cycle_final:boolean}[])
   const savedPromotion=(configuredAcademic.promotion||data.settings?.promotion_rules||{}) as {minimum_average?:number;require_all_subjects?:boolean;calculation_method?:string;below_passmark_action?:string;term_weights?:{term1?:number;term2?:number;term3?:number}}
   setPromotionRules({minimum_average:Number(savedPromotion.minimum_average??50),require_all_subjects:savedPromotion.require_all_subjects??false,calculation_method:savedPromotion.calculation_method||'third_term',below_passmark_action:savedPromotion.below_passmark_action||'school_decision',term_weights:{term1:Number(savedPromotion.term_weights?.term1??33.33),term2:Number(savedPromotion.term_weights?.term2??33.33),term3:Number(savedPromotion.term_weights?.term3??33.34)}})
   if(data.school)setSchoolInfo({name:data.school.name||'School',contact_phone:data.school.contact_phone||'',contact_email:data.school.contact_email||'',address:data.school.address||'',district:data.school.district||'',logo_url:data.branding?.logo_url||'/assets/grobaltech-logo.svg'})
  }catch(e){setError(e instanceof Error?e.message:'Unable to load academic records.')}
  finally{setLoading(false)}
 },[schoolId])
 useEffect(()=>{void load()},[load])

 const selectedReportTerm=terms.find(term=>term.id===reportTerm)
 useEffect(()=>{
  if(!schoolId||!reportYear||!reportTerm||!selectedReportTerm||selectedReportTerm.academic_year_id!==reportYear)return
  let live=true
  setError('')
  void loadAcademicPeriodData(schoolId,reportYear,reportTerm).then(periodData=>{
   if(!live)return
   setEnrolments(periodData.enrolments as Enrolment[])
    // Default to a class with actual active learners in the selected term.
    const termEnrolments=periodData.enrolments.filter((row:any)=>row.term_id===reportTerm&&row.academic_year_id===reportYear&&row.status==='active')
    setReportClass(current=>termEnrolments.some((row:any)=>row.class_id===current)?current:(classes.find(item=>termEnrolments.some((row:any)=>row.class_id===item.id))?.id||''))
    setReportStream('')
   setAssessments(periodData.assessments as Assessment[])
   setMarks(periodData.marks as Mark[])
   setReports(periodData.reports as TermReport[])
   setAttendanceRecords(periodData.attendance as Attendance[])
   setCompetencyRecords(periodData.competencies as Competency[])
   setAssessmentId(current=>periodData.assessments.some((item:any)=>item.id===current)?current:'')
  }).catch(e=>{if(live)setError(e instanceof Error?e.message:'Unable to load the selected academic period.')})
  return()=>{live=false}
 },[schoolId,reportYear,reportTerm,selectedReportTerm?.academic_year_id])

 useEffect(()=>{
  if(!schoolId||!assessmentId)return
  let live=true
  void loadAcademicAssessmentMarks(schoolId,assessmentId).then(rows=>{
   if(live)setMarks(current=>[...current.filter(mark=>mark.assessment_id!==assessmentId),...(rows as Mark[])])
  }).catch(e=>{if(live)setError(e instanceof Error?e.message:'Unable to load assessment marks.')})
  return()=>{live=false}
 },[schoolId,assessmentId,reportTerm])


 useEffect(()=>{
  const selected=terms.find(term=>term.id===timetableTerm)
  if(!schoolId||!selected||!timetableTerm)return
  let live=true
  const leadership=['owner','admin','school_director','headteacher','deputy_headteacher','director_of_studies'].includes(role)
  void Promise.all([
   loadAcademicTimetable(schoolId,selected.academic_year_id,timetableTerm,leadership),
   loadMyAcademicTimetableEnrolments(schoolId,selected.academic_year_id,timetableTerm),
   loadAcademicTimetableStaff(schoolId,selected.academic_year_id,timetableTerm)
  ]).then(([rows,enrolmentRows,timetableStaff])=>{
   if(!live)return
   setLessons(rows as Lesson[])
   setStaff(current=>{const merged=[...current];for(const item of timetableStaff as Staff[]){const index=merged.findIndex(existing=>existing.user_id===item.user_id);if(index>=0)merged[index]=item;else merged.push(item)}return merged})
   setTimetableEnrolments(enrolmentRows as Enrolment[])
   if(['student','parent','guardian'].includes(role)&&enrolmentRows.length){
    const first=enrolmentRows[0] as Enrolment
    setTimetableClass(first.class_id);setTimetableStream(first.stream_id||'')
   }
  }).catch(e=>{if(live)setError(e instanceof Error?e.message:'Unable to load the selected timetable.')})
  return()=>{live=false}
 },[schoolId,timetableTerm,terms,role])

 const streamsForClassYear=(classId:string,yearId:string,includeInactive=false)=>{const rows=streams.filter(stream=>stream.class_id===classId&&(includeInactive||stream.active!==false));const yearRows=rows.filter(stream=>stream.academic_year_id===yearId);return yearRows.length?yearRows:rows.filter(stream=>!stream.academic_year_id)}
 const learnerName=(id:string)=>{const s=students.find(x=>x.id===id);return s?.person?[s.person.first_name,s.person.other_names,s.person.last_name].filter(Boolean).join(' '):'Learner'}
 const className=(id:string)=>classes.find(x=>x.id===id)?.name||'Class'
 const subjectsForClass=(id:string)=>{const level=classes.find(x=>x.id===id)?.level_code||'';const codes=level==='P1'||level==='P2'||level==='P3'?primarySubjectPolicy.p1_p3:level==='P4'||level==='P5'||level==='P6'||level==='P7'?primarySubjectPolicy.p4_p7:null;return codes?subjects.filter(x=>codes.includes(x.code)).sort((a,b)=>codes.indexOf(a.code)-codes.indexOf(b.code)):subjects}
 const subjectName=(id:string)=>subjects.find(x=>x.id===id)?.name||'Subject'
 const staffName=(id:string)=>{const x=staff.find(y=>y.user_id===id);return x?.full_name||x?.email||'Teacher'}
 const termName=(id:string)=>{const x=terms.find(y=>y.id===id);return x?'Term '+x.number:'Term'}
 const termsFor=(year:string)=>terms.filter(x=>x.academic_year_id===year)
 const schoolWideAcademicEditor=['owner','admin','school_director','headteacher','director_of_studies'].includes(role)
 const canManageSchoolConfiguration=['owner','admin','school_director','headteacher'].includes(role)
 const myAssignments=assignments.filter(x=>x.teacher_user_id===currentUserId&&x.active!==false)
 const classTeacherClassIds=new Set(myAssignments.filter(x=>x.is_class_teacher).map(x=>x.class_id))
 const timetableTeacherView=['teacher','subject_teacher','general_teacher'].includes(role)
 const timetableStudentView=['student','parent','guardian'].includes(role)
 const timetableClassTeacherView=role==='class_teacher'
 const timetableClassOptions=timetableTeacherView?[...new Set(myAssignments.map(x=>x.class_id))]:timetableClassTeacherView?[...classTeacherClassIds]:classes.map(x=>x.id)
 const visibleAssessments=assessments.filter(x=>schoolWideAcademicEditor||myAssignments.some(a=>a.class_id===x.class_id&&a.subject_id===x.subject_id&&a.academic_year_id===x.academic_year_id)||classTeacherClassIds.has(x.class_id))
 const currentAssessment=visibleAssessments.find(x=>x.id===assessmentId)
 const canEditCurrentAssessment=!!currentAssessment&&(schoolWideAcademicEditor||myAssignments.some(a=>a.class_id===currentAssessment.class_id&&a.subject_id===currentAssessment.subject_id&&a.academic_year_id===currentAssessment.academic_year_id))
 const classLearners=assessmentEnrolments
 useEffect(()=>{
  if(!schoolId||!currentAssessment){setAssessmentEnrolments([]);return}
  let live=true
  setAssessmentEnrolments([])
  void loadAcademicAssessmentEnrolments(schoolId,currentAssessment.class_id,currentAssessment.academic_year_id,currentAssessment.term_id)
   .then(rows=>{if(live)setAssessmentEnrolments(rows as Enrolment[])})
   .catch(e=>{if(live){setAssessmentEnrolments([]);setError(e instanceof Error?e.message:'Unable to load learners enrolled in this assessment.') }})
  return()=>{live=false}
 },[schoolId,currentAssessment?.id,currentAssessment?.class_id,currentAssessment?.academic_year_id,currentAssessment?.term_id])
 const reportCohort=reportCohortRows.filter(x=>!reportStream||x.stream_id===reportStream)
 const reportEnrolment=reportCohort.find(x=>x.student_id===reportStudent&&x.term_id===reportTerm&&x.academic_year_id===reportYear&&x.class_id===reportClass)
 const activeTerm=terms.find(x=>x.id===reportTerm)
 const reportMarkIndex=useMemo(()=>indexReportMarks(marks),[marks])
 const annualMarkIndex=useMemo(()=>indexReportMarks(annualAssessmentData?.marks||[]),[annualAssessmentData?.marks])
 const reportAssessments=canonicalReportAssessments(assessments.filter(x=>x.term_id===reportTerm&&!!reportEnrolment&&x.class_id===reportEnrolment.class_id),marks,reportMarkIndex)
 const reportExisting=reports.find(x=>x.student_id===reportStudent&&x.term_id===reportTerm)
 const yearName=(id:string)=>years.find(x=>x.id===id)?.name||'Academic year'
 const reportSubjectIds=reportEnrolment?subjectsForClass(reportEnrolment.class_id).map(subject=>subject.id):[]
 const reportRows=useMemo(()=>buildTermReportRows(reportSubjectIds,reportAssessments,marks,reportStudent,reportMarkIndex),[reportSubjectIds.join('|'),reportAssessments,marks,reportStudent])
 const reportColumnSummary=useMemo(()=>summarizeExamColumns(reportRows),[reportRows])
 const reportOverall=overallTermAverage(reportRows)
  const reportRequiredAssessments=reportAssessments.map(assessment=>({subjectId:assessment.subject_id,column:examColumn(assessment.assessment_type,assessment.title)||'assessment',assessment}))
  const reportMissingMarks=reportRequiredAssessments.filter(item=>!reportMarkIndex.byAssessmentStudent.has(item.assessment.id+'|'+reportStudent))
   .map(item=>subjectName(item.subjectId)+' · '+item.column.replaceAll('_',' '))
  const reportAssessmentsComplete=reportRequiredAssessments.length>0&&reportMissingMarks.length===0
  const reportAttendance=attendanceRecords.filter(x=>x.student_id===reportStudent&&activeTerm&&x.attendance_date>=activeTerm.starts_on&&x.attendance_date<=activeTerm.ends_on)
 const attendanceSessions=[...new Set(reportAttendance.map(x=>x.session_type))]
 const reportCompetencies=competencyRecords.filter(x=>x.student_id===reportStudent&&activeTerm&&x.observed_on>=activeTerm.starts_on&&x.observed_on<=activeTerm.ends_on)
 const selectedLevel=classes.find(x=>x.id===reportClass)?.level_code||'';const activeProfile=gradingProfileForLevel(selectedLevel);const activeGradeBands=gradeBands.filter(x=>x.profile_id===activeProfile.id);const reportGrade=reportOverall===null?'':activeGradeBands.find(x=>reportOverall>=Number(x.min)&&reportOverall<=Number(x.max))?.grade||''
  const displayRows=reportRows.map(x=>{const scores=[x.beginning_of_term,x.midterm,x.end_of_term].filter((v):v is number=>v!==null&&Number.isFinite(v));const average=scores.length?scores.reduce((sum,v)=>sum+v,0)/scores.length:null;const band=average===null?null:activeGradeBands.find(g=>average>=Number(g.min)&&average<=Number(g.max));return {subject_id:x.subject_id,subject_name:subjectName(x.subject_id),beginning_of_term:x.beginning_of_term,midterm:x.midterm,end_of_term:x.end_of_term,average,grade:band?.grade||'—',achievement:band?.remark||band?.grade||'—'}})
 const displayColumnSummary=summarizeExamColumns(displayRows.map((x:any)=>({subject_id:x.subject_name,beginning_of_term:x.beginning_of_term,midterm:x.midterm,end_of_term:x.end_of_term})))
  const displayOverall=reportOverall??0
  const displayAttendance=attendanceSessions.map(session=>{const rows=reportAttendance.filter(x=>x.session_type===session);const counts=rows.reduce((acc,x)=>{acc[x.status]=(acc[x.status]||0)+1;return acc},{ } as Record<string,number>);return {session_type:session,total:rows.length,present:counts.present||0,absent:counts.absent||0,late:counts.late||0,sick:counts.sick||0}})
  const displayCompetencies=reportCompetencies.map((x:any)=>({...x,learning_area:cleanReportText(x.learning_area),competency:cleanReportText(x.competency),observation:cleanReportObservation(x.observation)}))
  const displayLearner:any=null
  const finalTerm=activeTerm?.number===3
  const currentLevel=levelProgression.find(x=>x.code===selectedLevel)
  const nextLevel=currentLevel?.next_level_code?levelProgression.find(x=>x.code===currentLevel.next_level_code):undefined
  const nextClass=nextLevel?classes.find(x=>x.level_code===nextLevel.code):undefined
  // P7 is the only class that does not progress automatically; other levels follow the configured progression.
  const isP7Class=/\bp7\b/i.test(String(selectedLevel||'')+' '+String(currentLevel?.name||'')+' '+String(className(reportEnrolment?.class_id||'')))
  useEffect(()=>{
   if(!finalTerm||promotionRules.calculation_method==='third_term'||!reportStudent||!reportEnrolment){setAnnualAssessmentData(null);setAnnualPromotionLoading(false);return}
   let active=true
   setAnnualPromotionLoading(true)
   void loadLearnerAnnualAssessmentData(schoolId,reportYear,reportEnrolment.class_id,reportStudent)
    .then(data=>{if(active)setAnnualAssessmentData(data as {terms:any[];assessments:Assessment[];marks:Mark[]})})
    .catch(error=>{if(active){setAnnualAssessmentData(null);setError(error instanceof Error?error.message:'Unable to load annual promotion results.')}})
    .finally(()=>{if(active)setAnnualPromotionLoading(false)})
   return()=>{active=false}
  },[schoolId,reportYear,reportStudent,reportEnrolment?.class_id,finalTerm,promotionRules.calculation_method])
  const annualTermAverages=useMemo(()=>annualAssessmentData?.terms.map(term=>{
    const termAssessments=annualAssessmentData.assessments.filter(item=>item.term_id===term.id)
   const rows=buildTermReportRows(reportSubjectIds,termAssessments,annualAssessmentData.marks,reportStudent,annualMarkIndex)
   return {number:Number(term.number),rows,average:overallTermAverage(rows)}
  }).sort((a,b)=>a.number-b.number)||[],[annualAssessmentData,reportSubjectIds.join('|'),reportStudent])
  const promotionAverage=useMemo(()=>{
   if(!finalTerm)return null
   if(promotionRules.calculation_method==='third_term')return reportOverall
   if(annualTermAverages.length!==3||annualTermAverages.some(item=>item.average===null))return null
   if(promotionRules.calculation_method==='three_term_average')return annualTermAverages.reduce((sum,item)=>sum+(item.average||0),0)/3
   if(promotionRules.calculation_method==='annual_total_marks'){
    const scores=annualTermAverages.flatMap(item=>item.rows.flatMap(row=>[row.beginning_of_term,row.midterm,row.end_of_term])).filter((value):value is number=>value!==null&&Number.isFinite(value))
     return scores.length? scores.reduce((sum,value)=>sum+value,0)/scores.length:null
   }
   if(promotionRules.calculation_method==='custom_weighted_average'){
    const weights=[promotionRules.term_weights.term1,promotionRules.term_weights.term2,promotionRules.term_weights.term3]
    return annualTermAverages.reduce((sum,item,index)=>sum+(item.average||0)*weights[index]/100,0)
   }
   return reportOverall
  },[finalTerm,promotionRules,reportOverall,annualTermAverages,reportSubjectIds.join('|')])
   const everySubjectPass=promotionRules.calculation_method==='third_term'?reportRows.every(row=>{const values=[row.beginning_of_term,row.midterm,row.end_of_term].filter((value):value is number=>value!==null);return values.length>0&&values.reduce((sum,value)=>sum+value,0)/values.length>=promotionRules.minimum_average}):annualTermAverages.length===3&&reportSubjectIds.every(subjectId=>{const values=annualTermAverages.flatMap(term=>{const row=term.rows.find(item=>item.subject_id===subjectId);return row?[row.beginning_of_term,row.midterm,row.end_of_term]:[]}).filter((value):value is number=>value!==null);return values.length>0&&values.reduce((sum,value)=>sum+value,0)/values.length>=promotionRules.minimum_average})
  const promotionRulePass=promotionAverage!==null&&promotionAverage>=promotionRules.minimum_average&&(!promotionRules.require_all_subjects||everySubjectPass)
  const belowPassmarkText=promotionRules.below_passmark_action==='auto_repeat'?'Below passmark — repeat under school policy':promotionRules.below_passmark_action==='auto_promote'?'Below passmark — promote under school policy':promotionRules.below_passmark_action==='hold_for_review'?'Below passmark — hold for special review':'Below passmark — school decision required'
  const promotionRecommendation=finalTerm?(reportMissingMarks.length||promotionAverage===null?(annualPromotionLoading?'Calculating annual result…':'Awaiting complete marks'):isP7Class?'Completed P7 — final primary class':promotionRulePass?'Meets the school passmark — eligible for promotion':belowPassmarkText):''
  const displaySchool:any=null
 const yearTerms=terms.filter(x=>x.academic_year_id===reportYear).sort((a,b)=>a.number-b.number)
 const reportStreams=streamsForClassYear(reportClass,reportYear,true)
 const cohortAssessments=canonicalReportAssessments(assessments.filter(x=>x.class_id===reportClass&&x.term_id===reportTerm),marks,reportMarkIndex)
 const classCohort=enrolments.filter(x=>x.class_id===reportClass&&x.academic_year_id===reportYear&&x.term_id===reportTerm)
 const classSubjectIds=subjectsForClass(reportClass).map(subject=>subject.id)
 const classCohortScores=useMemo(()=>classCohort.map(enrolment=>({student_id:enrolment.student_id,average:overallTermAverage(buildTermReportRows(classSubjectIds,cohortAssessments,marks,enrolment.student_id,reportMarkIndex))})),[classCohort,classSubjectIds.join('|'),cohortAssessments,marks])
 const streamCohortScores=reportStream?classCohortScores.filter(score=>reportCohort.some(enrolment=>enrolment.student_id===score.student_id)):[]
 const streamPosition=rankWithinCohort(reportStudent,streamCohortScores)
 const classPosition=rankWithinCohort(reportStudent,classCohortScores)
  const displayStreamPosition=streamPosition
  const displayClassPosition=classPosition
 const nextTerm=activeTerm?terms.filter(x=>x.starts_on>activeTerm.ends_on).sort((a,b)=>a.starts_on.localeCompare(b.starts_on))[0]:undefined
 useEffect(()=>{if(!reportYear&&years.length)setReportYear(years[0].id);if(!reportClass&&classes.length)setReportClass(classes[0].id)},[reportYear,reportClass,years,classes])
 useEffect(()=>{if(!streamConfig.class_id||!streamConfig.academic_year_id)return;const saved=streamSettings.find(item=>item.class_id===streamConfig.class_id&&item.academic_year_id===streamConfig.academic_year_id);if(saved)setStreamConfig(current=>({...current,stream_count:saved.stream_count,stream_names:[...saved.stream_names]}));else setStreamConfig(current=>({...current,stream_count:3,stream_names:[...DEFAULT_STREAM_NAMES.slice(0,3)]}))},[streamSettings,streamConfig.class_id,streamConfig.academic_year_id])
 useEffect(()=>{const available=streamsForClassYear(reportClass,reportYear,true);if(reportStream&&!available.some(x=>x.id===reportStream))setReportStream('')},[reportClass,reportYear,reportStream,streams])
 useEffect(()=>{
  if(!schoolId||!reportYear||!reportTerm||!reportClass){setReportCohortRows([]);return}
  let live=true
  setReportCohortRows([])
  void loadAcademicReportCohort(schoolId,reportYear,reportTerm,reportClass)
   .then(rows=>{if(live)setReportCohortRows(rows as Enrolment[])})
   .catch(e=>{if(live){setReportCohortRows([]);setError(e instanceof Error?e.message:'Unable to load the report learner register.') }})
  return()=>{live=false}
 },[schoolId,reportYear,reportTerm,reportClass])
 useEffect(()=>{if(reportStudent&&!reportCohort.some(x=>x.student_id===reportStudent))setReportStudent('')},[reportStudent,reportCohortRows,reportStream])
 useEffect(()=>{const available=terms.filter(x=>x.academic_year_id===reportYear).sort((a,b)=>a.number-b.number);if(available.length&&!available.some(x=>x.id===reportTerm))setReportTerm(available[0].id)},[reportYear,reportTerm,terms])
 useEffect(()=>{let active=true;const path=students.find(x=>x.id===reportStudent)?.passport_photo_path;if(!path){setReportPhotoUrl(students.find(x=>x.id===reportStudent)?.passport_photo_url||'');return()=>{active=false}}void createLearnerPhotoSignedUrl(path).then(url=>{if(active)setReportPhotoUrl(url)}).catch(()=>{if(active)setReportPhotoUrl('')});return()=>{active=false}},[reportStudent,reportExisting?.id,students])
 useEffect(()=>{setClassTeacherRemarks(reportExisting?.class_teacher_remarks||'');setDirectorOfStudiesRemarks(reportExisting?.director_of_studies_remarks||'');setHeadteacherRemarks(reportExisting?.headteacher_remarks||'');setNextTermStarts(reportExisting?.next_term_starts_on||nextTerm?.starts_on||'');setNextTermEnds(reportExisting?.next_term_ends_on||nextTerm?.ends_on||'');setNextTermFeesNote(reportExisting?.next_term_fees_note||'')},[reportExisting?.id,reportTerm,nextTerm?.id])

 async function savePromotionRules(){
  if(promotionRules.minimum_average<0||promotionRules.minimum_average>100)throw new Error('Promotion average must be between 0 and 100.')
  if(promotionRules.calculation_method==='custom_weighted_average'&&Math.abs(promotionRules.term_weights.term1+promotionRules.term_weights.term2+promotionRules.term_weights.term3-100)>0.001)throw new Error('Custom term weights must add up to 100%.')
  await saveSchoolPromotionRules(schoolId,promotionRules)
  setNotice('This school’s promotion rules have been saved.')
 }
 async function saveGradeScale(){
  const sorted=[...gradeBands].sort((a,b)=>a.profile_id===b.profile_id?a.min-b.min:a.profile_id!.localeCompare(b.profile_id!))
  for(let i=0;i<sorted.length;i++){
   if(!sorted[i].grade.trim()||sorted[i].min<0||sorted[i].max>100||sorted[i].min>sorted[i].max)throw new Error('Grade bands must have a label and valid 0–100 ranges.')
   if(i&&sorted[i].profile_id===sorted[i-1].profile_id&&sorted[i].min<=sorted[i-1].max)throw new Error('Grade ranges must not overlap within a grading profile.')
  }
  await saveSchoolGradeScale(schoolId,sorted);setGradeBands(sorted);setNotice('School grading profiles saved.')
 }
 async function addGradeBand(){
  const next=[...gradeBands,{grade:gradeDraft.grade.trim(),min:Number(gradeDraft.min),max:Number(gradeDraft.max),remark:gradeDraft.remark.trim(),profile_id:activeProfile.id}]
  const sorted=[...next].sort((a,b)=>a.profile_id===b.profile_id?a.min-b.min:a.profile_id!.localeCompare(b.profile_id!))
  for(let i=0;i<sorted.length;i++){
   if(!sorted[i].grade||sorted[i].min<0||sorted[i].max>100||sorted[i].min>sorted[i].max||(i&&sorted[i].profile_id===sorted[i-1].profile_id&&sorted[i].min<=sorted[i-1].max))throw new Error('Grade bands must be valid and non-overlapping within this profile.')
  }
  await saveSchoolGradeScale(schoolId,sorted);setGradeBands(sorted);setNotice('Grade band added to '+activeProfile.label+'.')
 }
 async function removeGradeBand(grade:string){
  const next=gradeBands.filter(x=>!(x.profile_id===activeProfile.id&&x.grade===grade))
  await saveSchoolGradeScale(schoolId,next);setGradeBands(next);setNotice('Grade band removed from '+activeProfile.label+'.')
 }
 async function saveReportDraft(){
  if(!reportEnrolment)throw new Error('This learner has no enrolment in the selected term.')
  // Existing issued reports can be refreshed by authorised school leadership.
  if(role==='class_teacher'||(role==='director_of_studies'&&reportExisting)){
   if(!reportExisting)throw new Error('The Director of Studies or Headteacher must create the report before remarks can be saved.')
   const patch=role==='class_teacher'?{class_teacher_remarks:classTeacherRemarks||null}:{director_of_studies_remarks:directorOfStudiesRemarks||null}
   const {error:updateError}=await supabase.from('school_term_reports').update(patch).eq('id',reportExisting.id).eq('school_id',schoolId)
   if(updateError)throw updateError
   setReports(old=>old.map(item=>item.id===reportExisting.id?{...item,...patch}:item))
   setNotice(role==='class_teacher'?'Class teacher remarks saved.':'Director of Studies remarks saved.')
   return
  }
  if(!['owner','school_director','headteacher','director_of_studies'].includes(role))throw new Error('Your school role cannot create reports.')
  const userId=await getAcademicWorkflowUserId()
  const payload={
   id:reportExisting?.id,school_id:schoolId,student_id:reportStudent,class_id:reportEnrolment.class_id,stream_id:reportEnrolment.stream_id,
   academic_year_id:reportEnrolment.academic_year_id,term_id:reportTerm,status:reportExisting?.status||'draft',
   report_number:reportExisting?.report_number,qr_token:reportExisting?.qr_token,
   published_by:reportExisting?.published_by,published_at:reportExisting?.published_at,
   class_teacher_remarks:classTeacherRemarks||null,director_of_studies_remarks:directorOfStudiesRemarks||null,
   headteacher_remarks:headteacherRemarks||null,next_term_starts_on:nextTermStarts||null,next_term_ends_on:nextTermEnds||null,
   next_term_fees_note:nextTermFeesNote||null,
   stream_position:streamPosition?.position??null,stream_population:streamPosition?.population??null,
   class_position:classPosition?.position??null,class_population:classPosition?.population??null,
   exam_column_totals:reportColumnSummary,
   results_snapshot:reportRows.map(row=>({
    subject_id:row.subject_id,subject_name:subjectName(row.subject_id),
    beginning_of_term:row.beginning_of_term,midterm:row.midterm,end_of_term:row.end_of_term
   })),
   learner_snapshot:{
    name:learnerName(reportStudent),admission_no:students.find(x=>x.id===reportStudent)?.admission_no||null,
    date_of_birth:students.find(x=>x.id===reportStudent)?.person?.date_of_birth||null,
    sex:students.find(x=>x.id===reportStudent)?.person?.sex||null,
    class_name:className(reportEnrolment.class_id)+' '+(streams.find(x=>x.id===reportEnrolment.stream_id)?.name||''),
    passport_photo_path:students.find(x=>x.id===reportStudent)?.passport_photo_path||null,
    stream_position:streamPosition,class_position:classPosition,
    promotion_decision:finalTerm?{recommendation:promotionRecommendation,average:promotionAverage,calculation_method:promotionRules.calculation_method,minimum_average:promotionRules.minimum_average,next_class:nextClass?.name||null,confirmed:false}:null
   },
   school_snapshot:{name:schoolInfo.name,address:schoolInfo.address,district:schoolInfo.district,contact_phone:schoolInfo.contact_phone,contact_email:schoolInfo.contact_email,logo_url:schoolInfo.logo_url||'/assets/grobaltech-logo.svg'},
   attendance_snapshot:attendanceSessions.map(session=>{const rows=reportAttendance.filter(x=>x.session_type===session);const counts=rows.reduce((acc,x)=>{acc[x.status]=(acc[x.status]||0)+1;return acc},{ } as Record<string,number>);return {session_type:session,total:rows.length,present:counts.present||0,absent:counts.absent||0,late:counts.late||0,sick:counts.sick||0}}),
   competency_snapshot:reportCompetencies.map(x=>({observed_on:x.observed_on,competency:x.competency,observation:x.observation,progress_level:x.progress_level})),
   overall_percentage:reportOverall,overall_grade:reportGrade||null,created_by:userId
  }
  const saved=await saveAcademicTermReport(payload)
  setReports(old=>[...old.filter(item=>item.id!==saved.id),saved as TermReport])
  setNotice(reportExisting?'Report updated successfully.':'Report saved successfully.')
 }
 async function publishReport(){
  if(role!=='headteacher')throw new Error('Only the Headteacher can give final approval and publish report cards.')
  if(!reportEnrolment)throw new Error('This learner has no enrolment in the selected term.')
  if(!reportAssessmentsComplete)throw new Error('Enter marks for every available subject assessment before issuing this report.')
  if(reportMissingMarks.length)throw new Error('Missing marks for: '+reportMissingMarks.join(', '))
  if(reportOverall===null)throw new Error('The term average cannot be calculated until all examination marks are entered.')
  if(finalTerm&&promotionAverage===null)throw new Error('The annual promotion average cannot be calculated until all required term results are available.')
  if(!streamPosition||!classPosition)throw new Error('Complete marks for every learner in this stream and class before publishing ranked report cards.')
  if(reportExisting?.status==='published')throw new Error('This report has already been issued. Use Save report changes to refresh it.')
  if(!activeGradeBands.length)throw new Error('Configure the school grading scale before publishing official reports.')
  if(!reportGrade)throw new Error('The overall result does not fall within a configured grade band.')
  const userId=await getAcademicWorkflowUserId()
  if(!userId)throw new Error('Your session has expired. Sign in again.')
  let finalPromotion:any=null
  if(finalTerm){
   const promotionResult=await recordLearnerPromotion({
    schoolId,studentId:reportStudent,fromYearId:reportYear,fromTermId:reportTerm,fromClassId:reportEnrolment.class_id,
    toClassId:isP7Class?null:(nextClass?.id||null),
    annualAverage:promotionAverage,calculationMethod:promotionRules.calculation_method,
    passmark:promotionRules.minimum_average,createdBy:userId,belowPassmarkAction:promotionRules.below_passmark_action,
    cycleFinal:isP7Class
   })
   const recommendation=promotionResult.decision==='promoted'?'Promoted to '+(nextClass?.name||'the next class'):promotionResult.decision==='repeated'?'Repeating '+className(reportEnrolment.class_id):promotionResult.recommendation
   finalPromotion={decision:promotionResult.decision,recommendation,average:promotionAverage,calculation_method:promotionRules.calculation_method,minimum_average:promotionRules.minimum_average,next_class:nextClass?.name||null,next_academic_year:promotionResult.toYearName,confirmed:promotionResult.decision==='promoted'||promotionResult.decision==='repeated'||promotionResult.decision==='completed'}
  }
  const payload={
   id:reportExisting?.id,school_id:schoolId,student_id:reportStudent,class_id:reportEnrolment.class_id,stream_id:reportEnrolment.stream_id,
   academic_year_id:reportEnrolment.academic_year_id,term_id:reportTerm,status:'published',
   report_number:reportExisting?.report_number,qr_token:reportExisting?.qr_token,
   class_teacher_remarks:classTeacherRemarks||null,director_of_studies_remarks:directorOfStudiesRemarks||null,
   headteacher_remarks:headteacherRemarks||null,next_term_starts_on:nextTermStarts||null,next_term_ends_on:nextTermEnds||null,
   next_term_fees_note:nextTermFeesNote||null,
   stream_position:streamPosition.position,stream_population:streamPosition.population,
   class_position:classPosition.position,class_population:classPosition.population,
   exam_column_totals:reportColumnSummary,
   results_snapshot:reportRows.map(row=>({
    subject_id:row.subject_id,subject_name:subjectName(row.subject_id),
    beginning_of_term:row.beginning_of_term,midterm:row.midterm,end_of_term:row.end_of_term
   })),
   learner_snapshot:{
    name:learnerName(reportStudent),admission_no:students.find(x=>x.id===reportStudent)?.admission_no||null,
    date_of_birth:students.find(x=>x.id===reportStudent)?.person?.date_of_birth||null,
    sex:students.find(x=>x.id===reportStudent)?.person?.sex||null,
    class_name:className(reportEnrolment.class_id)+' / '+(streams.find(x=>x.id===reportEnrolment.stream_id)?.name||''),
    passport_photo_path:students.find(x=>x.id===reportStudent)?.passport_photo_path||null,
    stream_position:streamPosition,class_position:classPosition,
    promotion_decision:finalTerm?finalPromotion:null
   },
   school_snapshot:{name:schoolInfo.name,address:schoolInfo.address,district:schoolInfo.district,contact_phone:schoolInfo.contact_phone,contact_email:schoolInfo.contact_email,logo_url:schoolInfo.logo_url||'/assets/grobaltech-logo.svg'},
   attendance_snapshot:attendanceSessions.map(session=>{const rows=reportAttendance.filter(x=>x.session_type===session);const counts=rows.reduce((acc,x)=>{acc[x.status]=(acc[x.status]||0)+1;return acc},{ } as Record<string,number>);return {session_type:session,total:rows.length,present:counts.present||0,absent:counts.absent||0,late:counts.late||0,sick:counts.sick||0}}),
   competency_snapshot:reportCompetencies.map(x=>({observed_on:x.observed_on,competency:x.competency,observation:x.observation,progress_level:x.progress_level})),
   overall_percentage:Number(reportOverall.toFixed(2)),overall_grade:reportGrade,published_by:userId,published_at:new Date().toISOString(),created_by:userId
  }
  const saved=await saveAcademicTermReport(payload)
  setReports(old=>[...old.filter(item=>item.id!==saved.id),saved as TermReport])
  setNotice('Headteacher-approved report card issued successfully.')
 }
 async function perform(event:FormEvent,fn:()=>Promise<void>){event.preventDefault();setSaving(true);setError('');setNotice('');try{await fn()}catch(e){setError(e instanceof Error?e.message:'Unable to save record.')}finally{setSaving(false)}}
 async function saveStreamConfiguration(){
  const names=streamConfig.stream_names.slice(0,streamConfig.stream_count)
  await saveClassStreams(schoolId,streamConfig.class_id,streamConfig.academic_year_id,names)
  const counts=await autoAllocateClassStreams(schoolId,streamConfig.class_id,streamConfig.academic_year_id)
  setStreamAllocationResult(counts)
  setNotice('Saved '+names.length+' streams and automatically balanced enrolled learners for '+className(streamConfig.class_id)+' in '+yearName(streamConfig.academic_year_id)+'. Previous academic years were not changed.')
  await load()
 }
 async function autoBalanceStreams(){
  const counts=await autoAllocateClassStreams(schoolId,streamConfig.class_id,streamConfig.academic_year_id)
  setStreamAllocationResult(counts)
  setNotice('Learners have been distributed as evenly as possible across the configured streams. Previous academic years were not changed.')
  await load()
 }
 async function enrolLearner(){
  if(!enrol.stream_id)throw new Error('Choose a stream for this class.')
  await saveAcademicEnrolment(schoolId,enrol);setNotice('Learner enrolled in the selected class and term.');await load()
 }
 async function allocateTeacher(){
  await saveAcademicTeacherAssignment(schoolId,teacher);setNotice('Teacher allocation saved.');await load()
 }
  async function addReservedLesson(){
  const a=assignments.find(x=>x.id===reservedAssignment)
  if(!a)throw new Error('Choose a teacher allocation.')
  const start=Number(reservedStart.slice(0,2))*60+Number(reservedStart.slice(3,5)),duration=Number(reservedDuration),end=start+duration
  if(duration!==timetablePolicy.periodMinutes&&duration!==timetablePolicy.periodMinutes*2)throw new Error('Reserved lessons must be one period or a double period.')
  if(start<Number(timetablePolicy.schoolStart.slice(0,2))*60+Number(timetablePolicy.schoolStart.slice(3,5))||end>Number(timetablePolicy.schoolEnd.slice(0,2))*60+Number(timetablePolicy.schoolEnd.slice(3,5)))throw new Error('Reserved lesson must fit within configured school hours.')
  if(timetablePolicy.breaks.some(p=>start<Number(p.end.slice(0,2))*60+Number(p.end.slice(3,5))&&end>Number(p.start.slice(0,2))*60+Number(p.start.slice(3,5))))throw new Error('Reserved lesson overlaps a break.')
  setReservedLessons(rows=>[...rows,{assignmentId:a.id,classId:a.class_id,streamId:reservedStream||null,subjectId:a.subject_id,teacherUserId:a.teacher_user_id,dayOfWeek:Number(reservedDay),startsAt:reservedStart,endsAt:String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0'),room:'',fixed:true}])
  setGeneratedDraft([])
 }
 function generateTimetableDraft(){
  if(role!=='director_of_studies')throw new Error('Only the Director of Studies can generate timetable drafts.')
  const term=terms.find(x=>x.id===timetableTerm)
  if(!term)throw new Error('Choose an academic term.')
  const selectedAssignments=assignments.filter(x=>x.academic_year_id===term.academic_year_id&&x.active!==false)
  if(!selectedAssignments.length)throw new Error('No active teacher-subject allocations exist for this academic year.')
  if(generatorRules.lessonsPerSubjectPerWeek<1||generatorRules.lessonsPerSubjectPerWeek>10||generatorRules.maxTeacherPeriodsPerWeek<1||generatorRules.maxConsecutiveSubjectPeriods<1||generatorRules.maxConsecutiveSubjectPeriods>2||!generatorRules.days.length)throw new Error('Set valid weekly lesson, teacher workload, subject double and school-day rules.')
  const seen=new Set<string>()
  for(const a of selectedAssignments){const key=a.class_id+'|'+a.subject_id;if(seen.has(key))throw new Error('Resolve duplicate teacher allocations for '+className(a.class_id)+' · '+subjectName(a.subject_id)+' before generating.');seen.add(key)}
  const slots=buildTeachingSlots(timetablePolicy.schoolStart,timetablePolicy.schoolEnd,timetablePolicy.periodMinutes,timetablePolicy.breaks,generatorRules.days)
  const result=generateTeachingTimetable({assignments:selectedAssignments,streams,existing:lessons.filter(x=>x.term_id===term.id),slots,periodMinutes:timetablePolicy.periodMinutes,rules:{...generatorRules,fixedLessons:reservedLessons}})
  const allocatedTeachers=new Set(selectedAssignments.map(x=>x.teacher_user_id));const unallocatedTeachers=staff.filter(x=>['teacher','subject_teacher','class_teacher','general_teacher'].includes(x.role)&&!allocatedTeachers.has(x.user_id));setGeneratedDraft(result.lessons);setGeneratorWarnings([...result.warnings,...unallocatedTeachers.map(x=>x.full_name+' has no active subject allocation and was not scheduled.')]);setGeneratorLoads(result.teacherLoads)
  setNotice('Draft generated with '+result.lessons.length+' proposed lessons. Existing lessons are preserved; nothing has been published.')
 }
 async function publishGeneratedTimetable(){
  const term=terms.find(x=>x.id===timetableTerm)
  if(role!=='director_of_studies'||!term)throw new Error('Only the Director of Studies can publish this timetable.')
  await publishSchoolTimetableDraft({schoolId,academicYearId:term.academic_year_id,termId:term.id})
  const rows=await loadAcademicTimetable(schoolId,term.academic_year_id,term.id,true);setLessons(rows as Lesson[])
  setNotice('The timetable has been published for staff and class timetable views.')
 }
 async function saveGeneratedTimetable(){
  const term=terms.find(x=>x.id===timetableTerm)
  if(!term||!generatedDraft.length)throw new Error('Generate a draft first.')
  await insertGeneratedTimetableLessons({schoolId,academicYearId:term.academic_year_id,termId:term.id,lessons:generatedDraft})
  const rows=await loadAcademicTimetable(schoolId,term.academic_year_id,term.id,true);setLessons(rows as Lesson[])
  setGeneratedDraft([]);setReservedLessons([]);setGeneratorWarnings([]);setNotice('Draft lessons saved. Publish them only after reviewing the timetable.')
 }
 async function addLesson(){
  const a=assignments.find(x=>x.id===lesson.assignment_id)
  if(!a)throw new Error('Choose a teacher allocation.')
  const startMinutes=Number(lesson.starts_at.slice(0,2))*60+Number(lesson.starts_at.slice(3,5))
  const endMinutes=Number(lesson.ends_at.slice(0,2))*60+Number(lesson.ends_at.slice(3,5))
  const duration=endMinutes-startMinutes
  if(duration!==timetablePolicy.periodMinutes&&duration!==timetablePolicy.periodMinutes*2)throw new Error('A lesson must be '+timetablePolicy.periodMinutes+' minutes or a double lesson of '+(timetablePolicy.periodMinutes*2)+' minutes, according to this school timetable.')
  const [startHour,startMinute]=timetablePolicy.schoolStart.split(':').map(Number);if(startMinutes<startHour*60+startMinute)throw new Error('Lessons cannot start before '+timetablePolicy.schoolStart+'.')
  if(timetablePolicy.breaks.some(period=>startMinutes<Number(period.end.slice(0,2))*60+Number(period.end.slice(3,5))&&endMinutes>Number(period.start.slice(0,2))*60+Number(period.start.slice(3,5))))throw new Error('This lesson overlaps a configured school break.')
  await insertAcademicTimetableLesson({schoolId,classId:a.class_id,subjectId:a.subject_id,teacherUserId:a.teacher_user_id,academicYearId:a.academic_year_id,termId:lesson.term_id,dayOfWeek:Number(lesson.day_of_week),startsAt:lesson.starts_at,endsAt:lesson.ends_at,room:lesson.room,streamId:lesson.stream_id||null})
  setNotice('Lesson added to the timetable.');await load()
 }
 async function createAssessment(){
  if(!schoolWideAcademicEditor)throw new Error('Only the Director of Studies, Headteacher or school leadership can create examinations.')
  const selectedClass=classes.find(item=>item.id===exam.class_id)
  const selectedTerm=terms.find(item=>item.id===exam.term_id)
  const level=String(selectedClass?.level_code||selectedClass?.name||'').toUpperCase().replace(/[^A-Z0-9]/g,'')
  const candidateKey=/^P7$|PRIMARY7|PRIMARYSEVEN/.test(level)?'p7':/^S4$|SENIOR4|SENIORFOUR/.test(level)?'s4':/^S6$|SENIOR6|SENIORSIX/.test(level)?'s6':null
  if(candidateKey&&selectedTerm?.number===3&&candidateAssessmentPolicy[candidateKey]==='mock_only'&&exam.assessment_type==='end_of_term'){
   throw new Error(className(exam.class_id)+' is configured to end Term Three at mock examinations. A normal end-of-term examination cannot be created.')
  }
  await insertSchoolAssessment(schoolId,exam);setNotice('Assessment created.');setExam(x=>({...x,title:'',scheduled_on:''}));await load()
 }
 async function saveMarks(){
  if(!currentAssessment)throw new Error('Select an assessment.')
  if(!canEditCurrentAssessment)throw new Error('You can view these marks but cannot edit this subject.')
  await saveSchoolAssessmentMarks({schoolId,assessmentId:currentAssessment.id,maxScore:Number(currentAssessment.max_score),learners:classLearners,scores})
  setNotice('Marks saved successfully.');await load()
 }
 const tabs=[['enrolment','Class enrolment'],['teachers','Teacher allocation'],['timetable','Timetable'],['assessments','Examinations'],['marks','Marks entry'],['reports','Report cards']] as const
 const visibleTabs=tabs.filter(([id])=>canManageSchoolConfiguration||!['enrolment','teachers'].includes(id))
 return <div className="space-y-5">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-extrabold">{section==='timetable'?'Timetable & teacher allocation':'Examinations & report cards'}</h2><p className="mt-1 text-sm text-slate-500">Class placement, teaching responsibilities, lesson planning and learner results.</p></div><button onClick={()=>void load()} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"><RefreshCw size={14} className="mr-2 inline"/>Refresh</button></div>
  <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2">{visibleTabs.map(([id,label])=><button key={id} onClick={()=>setTab(id)} className="shrink-0 rounded-xl px-3 py-2.5 text-xs font-bold" style={tab===id?{background:primaryColor,color:'white'}:{color:'#64748b'}}>{label}</button>)}</div>
  {error&&<div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}{notice&&<div role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
  {loading?<div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500">Loading academic records…</div>:<>
   {tab==='enrolment'&&<div className="space-y-5"><div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3"><Field label="Academic year"><select className={input} value={reportYear} onChange={e=>{setReportYear(e.target.value);setReportTerm('')}}><option value="">Choose year</option>{years.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Term"><select className={input} value={reportTerm} onChange={e=>setReportTerm(e.target.value)}><option value="">Choose term</option>{termsFor(reportYear).map(x=><option key={x.id} value={x.id}>Term {x.number}</option>)}</select></Field><Field label="Class filter"><select className={input} value={enrolmentClassFilter} onChange={e=>setEnrolmentClassFilter(e.target.value)}><option value="">All classes</option>{classes.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field></div><div className="grid gap-5 xl:grid-cols-2">{canManageSchoolConfiguration&&<div className="xl:col-span-2"><Panel title="Configure class streams" detail="Choose the number of streams separately for each class and academic year. Learners can then be distributed as evenly as possible. Old academic-year stream placements are preserved."><div className="grid gap-3 sm:grid-cols-3"><Field label="Class"><select className={input} value={streamConfig.class_id} onChange={e=>setStreamConfig(x=>({...x,class_id:e.target.value}))}><option value="">Choose class</option>{classes.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Academic year"><select className={input} value={streamConfig.academic_year_id} onChange={e=>setStreamConfig(x=>({...x,academic_year_id:e.target.value}))}><option value="">Choose year</option>{years.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Number of streams"><select className={input} value={streamConfig.stream_count} onChange={e=>{const count=Number(e.target.value);setStreamConfig(x=>({...x,stream_count:count,stream_names:Array.from({length:count},(_,index)=>x.stream_names[index]||DEFAULT_STREAM_NAMES[index])}))}}>{[1,2,3,4].map(count=><option key={count} value={count}>{count} stream{count===1?'':'s'}</option>)}</select></Field></div><div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{streamConfig.stream_names.slice(0,streamConfig.stream_count).map((name,index)=><Field key={index} label={`Stream ${index+1} name`}><input required className={input} value={name} onChange={e=>setStreamConfig(x=>({...x,stream_names:x.stream_names.map((value,i)=>i===index?e.target.value:value)}))}/></Field>)}</div><div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={saving||!streamConfig.class_id||!streamConfig.academic_year_id} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,saveStreamConfiguration)} className={btn}>Save stream configuration</button><button type="button" disabled={saving||!streamSettings.some(item=>item.class_id===streamConfig.class_id&&item.academic_year_id===streamConfig.academic_year_id)} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,autoBalanceStreams)} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold disabled:opacity-40">Auto-balance enrolled learners</button></div>{streamAllocationResult.length>0&&<div className="mt-3 flex flex-wrap gap-2 text-xs">{streamAllocationResult.map(item=><span key={item.stream} className="rounded-lg bg-slate-100 px-3 py-2 font-bold">{item.stream}: {item.count} learners</span>)}</div>}</Panel></div>}<Panel title="Enrol learner into class" detail="Record the class placement for a specific year and term. Previous term placements are retained."><form onSubmit={e=>void perform(e,enrolLearner)} className="grid gap-3 sm:grid-cols-2">
    <Field label="Learner"><select required className={input} value={enrol.student_id} onChange={e=>setEnrol(x=>({...x,student_id:e.target.value}))}><option value="">Choose learner</option>{students.map(s=><option key={s.id} value={s.id}>{learnerName(s.id)}</option>)}</select></Field>
    <Field label="Class"><select required className={input} value={enrol.class_id} onChange={e=>setEnrol(x=>({...x,class_id:e.target.value,stream_id:''}))}><option value="">Choose class</option>{classes.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Stream"><select required disabled={!enrol.academic_year_id} className={input} value={enrol.stream_id} onChange={e=>setEnrol(x=>({...x,stream_id:e.target.value}))}><option value="">Choose stream</option>{streamsForClassYear(enrol.class_id,enrol.academic_year_id).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <Field label="Academic year"><select required className={input} value={enrol.academic_year_id} onChange={e=>setEnrol(x=>({...x,academic_year_id:e.target.value,term_id:'',stream_id:''}))}><option value="">Choose year</option>{years.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <Field label="Term"><select required className={input} value={enrol.term_id} onChange={e=>setEnrol(x=>({...x,term_id:e.target.value}))}><option value="">Choose term</option>{termsFor(enrol.academic_year_id).map(x=><option key={x.id} value={x.id}>Term {x.number}</option>)}</select></Field>
    <button disabled={saving||!students.length||!classes.length||!years.length} className={btn}><Users size={15}/> Enrol learner</button></form></Panel>
    <Panel title="Current class register" detail="Active enrolments in this school.">{enrolments.filter(x=>!enrolmentClassFilter||x.class_id===enrolmentClassFilter).length?enrolments.filter(x=>!enrolmentClassFilter||x.class_id===enrolmentClassFilter).map(x=><div key={x.id} className="mb-2 rounded-xl bg-slate-50 p-3"><b className="text-sm">{learnerName(x.student_id)}</b><p className="mt-1 text-xs text-slate-500">{className(x.class_id)} · Stream {streams.find(s=>s.id===x.stream_id)?.name||'—'} · {termName(x.term_id)}</p></div>):<p className="py-8 text-center text-sm text-slate-400">No class enrolments recorded for this term.</p>}</Panel></div></div>}
   {tab==='teachers'&&<div className="grid gap-5 xl:grid-cols-2"><Panel title="Allocate subject teacher" detail="Choose an active school staff account, class, subject and academic year."><form onSubmit={e=>void perform(e,allocateTeacher)} className="grid gap-3 sm:grid-cols-2">
    <Field label="Teacher"><select required className={input} value={teacher.teacher_user_id} onChange={e=>setTeacher(x=>({...x,teacher_user_id:e.target.value}))}><option value="">Choose teacher</option>{staff.map(x=><option key={x.user_id} value={x.user_id}>{x.full_name||x.email} · {x.role.replaceAll('_',' ')}</option>)}</select></Field>
    <Field label="Class"><select required className={input} value={teacher.class_id} onChange={e=>setTeacher(x=>({...x,class_id:e.target.value,subject_id:''}))}><option value="">Choose class</option>{classes.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <Field label="Subject"><select required className={input} value={teacher.subject_id} onChange={e=>setTeacher(x=>({...x,subject_id:e.target.value}))}><option value="">Choose subject</option>{subjectsForClass(teacher.class_id).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <Field label="Academic year"><select required className={input} value={teacher.academic_year_id} onChange={e=>setTeacher(x=>({...x,academic_year_id:e.target.value}))}><option value="">Choose year</option>{years.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={teacher.is_class_teacher} onChange={e=>setTeacher(x=>({...x,is_class_teacher:e.target.checked}))}/> Also class teacher</label>
    <button disabled={saving||!staff.length||!subjects.length} className={btn}><GraduationCap size={15}/> Save allocation</button></form></Panel>
    <Panel title="Teacher workload" detail="Current active teacher-to-class assignments.">{assignments.length?assignments.map(x=><div key={x.id} className="mb-2 rounded-xl bg-slate-50 p-3"><b className="text-sm">{staffName(x.teacher_user_id)}</b><p className="mt-1 text-xs text-slate-500">{className(x.class_id)} · {subjectName(x.subject_id)}{x.is_class_teacher?' · Class teacher':''}</p></div>):<p className="py-8 text-center text-sm text-slate-400">No teacher allocations yet.</p>}</Panel></div>}
   {tab==='timetable'&&<div className="space-y-5">
    {role==='director_of_studies'&&<Panel title="Generate a draft timetable" detail="Distributes lessons across classes and streams, balances teacher workloads, and checks teacher and class/stream clashes. School hours and breaks are respected.">
     <div className="mb-4 max-w-sm"><Field label="Academic year and term"><select className={input} value={timetableTerm} onChange={e=>{setTimetableTerm(e.target.value);setGeneratedDraft([])}}><option value="">Choose term</option>{terms.map(term=><option key={term.id} value={term.id}>{years.find(year=>year.id===term.academic_year_id)?.name||"Academic year"} · Term {term.number}</option>)}</select></Field></div>
     <div className="grid gap-3 sm:grid-cols-3">
      <Field label="Lessons per subject / stream each week"><input type="number" min="1" max="10" className={input} value={generatorRules.lessonsPerSubjectPerWeek} onChange={e=>setGeneratorRules(x=>({...x,lessonsPerSubjectPerWeek:Number(e.target.value)}))}/></Field>
      <Field label="Maximum teacher periods / week"><input type="number" min="1" max="45" className={input} value={generatorRules.maxTeacherPeriodsPerWeek} onChange={e=>setGeneratorRules(x=>({...x,maxTeacherPeriodsPerWeek:Number(e.target.value)}))}/></Field>
      <Field label="Maximum consecutive subject periods"><select className={input} value={generatorRules.maxConsecutiveSubjectPeriods} onChange={e=>setGeneratorRules(x=>({...x,maxConsecutiveSubjectPeriods:Number(e.target.value)}))}><option value={1}>Single only</option><option value={2}>Allow double (maximum 2)</option></select></Field>
     </div>
          <div className="mt-3"><span className="mb-2 block text-xs font-bold text-slate-600">Teaching days</span><div className="flex flex-wrap gap-3">{days.map((day,index)=><label key={day} className="flex items-center gap-1.5 text-xs text-slate-700"><input type="checkbox" checked={generatorRules.days.includes(index+1)} onChange={e=>setGeneratorRules(x=>({...x,days:e.target.checked?[...x.days,index+1]:x.days.filter(d=>d!==index+1)}))}/>{day}</label>)}</div></div>
<div className="mt-4 rounded-2xl bg-slate-50 p-4">
      <b className="text-sm">Reserve a lesson / DOS commitment</b><p className="mt-1 text-xs text-slate-500">Reserved lessons are placed first, for example a promised period or fixed practical session.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
       <Field label="Teacher allocation"><select className={input} value={reservedAssignment} onChange={e=>{setReservedAssignment(e.target.value);setReservedStream('')}}><option value="">Choose allocation</option>{assignments.filter(x=>x.academic_year_id===terms.find(t=>t.id===timetableTerm)?.academic_year_id).map(x=><option key={x.id} value={x.id}>{staffName(x.teacher_user_id)} · {className(x.class_id)} · {subjectName(x.subject_id)}</option>)}</select></Field>
       <Field label="Stream"><select className={input} value={reservedStream} onChange={e=>setReservedStream(e.target.value)}><option value="">Whole class</option>{streamsForClassYear(assignments.find(x=>x.id===reservedAssignment)?.class_id||'',assignments.find(x=>x.id===reservedAssignment)?.academic_year_id||'').map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
       <Field label="Day"><select className={input} value={reservedDay} onChange={e=>setReservedDay(e.target.value)}>{days.slice(0,5).map((d,i)=><option key={d} value={i+1}>{d}</option>)}</select></Field>
       <Field label="Starts"><input type="time" className={input} value={reservedStart} onChange={e=>setReservedStart(e.target.value)}/></Field>
       <Field label="Duration"><select className={input} value={reservedDuration} onChange={e=>setReservedDuration(e.target.value)}><option value={timetablePolicy.periodMinutes}>Single period</option><option value={timetablePolicy.periodMinutes*2}>Double period</option></select></Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,async()=>addReservedLesson())} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold">Add reserved lesson</button><span className="text-xs text-slate-500">{reservedLessons.length} reserved</span></div>
      {reservedLessons.map((x,i)=><div key={i} className="mt-2 flex items-center justify-between rounded-lg bg-white p-2 text-xs"><span>{days[x.dayOfWeek-1]} {x.startsAt}–{x.endsAt} · {className(x.classId)} · {subjectName(x.subjectId)} · {staffName(x.teacherUserId)}</span><button type="button" onClick={()=>setReservedLessons(rows=>rows.filter((_,n)=>n!==i))} className="text-red-600">Remove</button></div>)}
     </div>
     <div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={saving||!timetableTerm} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,async()=>generateTimetableDraft())} className={btn}><CalendarDays size={15}/> Generate draft timetable</button><button type="button" disabled={saving||!generatedDraft.length} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,saveGeneratedTimetable)} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white">Save draft lessons</button><button type="button" disabled={!generatedDraft.length} onClick={()=>setGeneratedDraft([])} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold">Discard preview</button></div>
     {generatedDraft.length>0&&<div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4"><b className="text-sm">Draft preview · {generatedDraft.length} lessons · not published</b><div className="mt-3 grid gap-2 sm:grid-cols-3">{generatorLoads.map(x=><div key={x.teacherUserId} className="rounded-lg bg-white p-2 text-xs"><b>{staffName(x.teacherUserId)}</b><p>{x.periods} periods per week</p></div>)}</div><div className="mt-3 max-h-56 space-y-1 overflow-y-auto">{generatedDraft.map((x,i)=><div key={i} className="rounded-lg bg-white p-2 text-xs">{days[x.dayOfWeek-1]} {x.startsAt}–{x.endsAt} · {className(x.classId)} / {streams.find(s=>s.id===x.streamId)?.name||'Whole class'} · {subjectName(x.subjectId)} · {staffName(x.teacherUserId)}{x.fixed?' · Reserved':''}</div>)}</div></div>}
     {generatorWarnings.map((x,i)=><p key={i} className="mt-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{x}</p>)}
    </Panel>}

    <Panel title="Add timetable lesson" detail="Lessons inherit class, subject and teacher from an approved teacher allocation.">
     <form onSubmit={e=>void perform(e,addLesson)} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
      <Field label="Teacher allocation"><select required className={input} value={lesson.assignment_id} onChange={e=>setLesson(x=>({...x,assignment_id:e.target.value,term_id:'',stream_id:''}))}><option value="">Choose allocation</option>{assignments.map(x=><option key={x.id} value={x.id}>{staffName(x.teacher_user_id)} · {className(x.class_id)} · {subjectName(x.subject_id)}{x.is_demo_data?' · DEMO':''}</option>)}</select></Field>
      <Field label="Term"><select required className={input} value={lesson.term_id} onChange={e=>setLesson(x=>({...x,term_id:e.target.value}))}><option value="">Choose term</option>{termsFor(assignments.find(x=>x.id===lesson.assignment_id)?.academic_year_id||'').map(x=><option key={x.id} value={x.id}>{termName(x.id)}</option>)}</select></Field>
      <Field label="Day"><select className={input} value={lesson.day_of_week} onChange={e=>setLesson(x=>({...x,day_of_week:e.target.value}))}>{days.slice(0,5).map((d,i)=><option key={d} value={i+1}>{d}</option>)}</select></Field>
      <Field label="Starts"><input required type="time" className={input} value={lesson.starts_at} onChange={e=>setLesson(x=>({...x,starts_at:e.target.value}))}/></Field>
      <Field label="Ends"><input required type="time" className={input} value={lesson.ends_at} onChange={e=>setLesson(x=>({...x,ends_at:e.target.value}))}/></Field>
      <Field label="Stream (optional)"><select className={input} value={lesson.stream_id} onChange={e=>setLesson(x=>({...x,stream_id:e.target.value}))}><option value="">Whole class</option>{streamsForClassYear(assignments.find(x=>x.id===lesson.assignment_id)?.class_id||'',assignments.find(x=>x.id===lesson.assignment_id)?.academic_year_id||'').map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      <Field label="Room / venue"><input className={input} value={lesson.room} onChange={e=>setLesson(x=>({...x,room:e.target.value}))} placeholder="Room 4 / Science Lab"/></Field>
      <div className="sm:col-span-2 xl:col-span-6"><button disabled={saving||!assignments.length} className={btn}><CalendarDays size={15}/> Add lesson</button></div>
     </form>
    </Panel>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"><div><b className="text-sm">Publication status</b><p className="mt-1 text-xs text-slate-500">{lessons.filter(x=>x.term_id===timetableTerm&&x.status==='draft').length} saved draft lessons awaiting DOS approval</p></div>{role==='director_of_studies'&&lessons.some(x=>x.term_id===timetableTerm&&x.status==='draft')&&<button type="button" disabled={saving} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,publishGeneratedTimetable)} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white">Publish timetable</button>}</div>
    <Panel title="Weekly timetable" detail="A class-by-class Monday to Friday timetable. Each lesson displays the subject and the assigned teacher’s initials.">
     <div className="mb-4 grid gap-3 sm:grid-cols-2">
      {!timetableStudentView&&<Field label="Class"><select className={input} value={timetableClass} onChange={e=>setTimetableClass(e.target.value)}><option value="">{timetableTeacherView?'All my assigned classes':'Choose class'}</option>{classes.filter(x=>timetableClassOptions.includes(x.id)).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>}
      <Field label="Academic term"><select className={input} value={timetableTerm} onChange={e=>{setTimetableTerm(e.target.value);setGeneratedDraft([])}}><option value="">Choose term</option>{terms.map(term=><option key={term.id} value={term.id}>{years.find(year=>year.id===term.academic_year_id)?.name||'Academic year'} · Term {term.number}</option>)}</select></Field>
      {!timetableStudentView&&<Field label="Stream view"><select className={input} value={timetableStream} onChange={e=>setTimetableStream(e.target.value)}><option value="">All streams / shared</option>{streamsForClassYear(timetableClass,terms.find(term=>term.id===timetableTerm)?.academic_year_id||'').map(stream=><option key={stream.id} value={stream.id}>{stream.name}</option>)}</select></Field>}
     </div>
     {(timetableClass || timetableTeacherView) && (!timetableStudentView || timetableEnrolments.length>0) ? <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <div className="min-w-[760px]">
       <div className="grid grid-cols-[76px_repeat(5,minmax(0,1fr))] gap-1 bg-slate-50 p-2 text-center text-xs font-extrabold text-slate-500">
        <div></div>{['Monday','Tuesday','Wednesday','Thursday','Friday'].map(d=><div key={d} className="py-2">{d}</div>)}
       </div>
       {(()=>{const rows=lessons.filter(x=>(timetableTeacherView?x.teacher_user_id===currentUserId:!timetableClassTeacherView||classTeacherClassIds.has(x.class_id))&&(!timetableClass||x.class_id===timetableClass)&&(!timetableTerm||x.term_id===timetableTerm)&&(!timetableStream||!x.stream_id||x.stream_id===timetableStream)&&x.day_of_week>=1&&x.day_of_week<=5).sort((a,b)=>a.starts_at.localeCompare(b.starts_at));const times=[...new Set([...rows.map(x=>x.starts_at.slice(0,5)),'10:30','13:00'])].sort();const initials=(id:string)=>staffName(id).split(/\s+/).filter(Boolean).slice(0,2).map(v=>v[0]?.toUpperCase()||'').join('');return times.length?<div className="space-y-1 p-2">
        {times.map(time=>{return time==='10:30'||time==='13:00'?<div key={time} className="grid grid-cols-[76px_repeat(5,minmax(0,1fr))] gap-1"><div className="flex items-center justify-center text-xs font-bold tabular-nums text-slate-500">{time}</div><div className={`col-span-5 flex min-h-[54px] items-center justify-center rounded-xl text-xs font-extrabold tracking-wide ${time==='10:30'?'bg-amber-50 text-amber-800':'bg-sky-50 text-sky-800'}`}>{time==='10:30'?'MORNING BREAK · 10:30–11:00':'LUNCH BREAK · 1:00–2:00'}</div></div>:<div key={time} className="grid grid-cols-[76px_repeat(5,minmax(0,1fr))] gap-1">
         <div className="flex items-center justify-center text-xs font-bold tabular-nums text-slate-500">{time}</div>
         {[1,2,3,4,5].map(day=>{const entry=rows.find(x=>x.day_of_week===day&&x.starts_at.slice(0,5)===time);const palette=['bg-blue-50 text-blue-800 border-blue-100','bg-emerald-50 text-emerald-800 border-emerald-100','bg-orange-50 text-orange-800 border-orange-100','bg-violet-50 text-violet-800 border-violet-100'];const color=palette[Math.max(0,subjects.findIndex(x=>x.id===entry?.subject_id))%palette.length];return <div key={day} className={`flex min-h-[76px] flex-col items-center justify-center rounded-xl border p-2 text-center ${entry?color:'border-dashed border-slate-200 bg-slate-50/60'}`}>
          {entry?<><span className="text-sm font-extrabold">{subjectName(entry.subject_id)}</span><span className="mt-1 text-[11px] font-bold opacity-75">{timetableTeacherView?className(entry.class_id)+' · ':initials(entry.teacher_user_id)}{timetableTeacherView?'':entry.stream_id?' · '+(streams.find(s=>s.id===entry.stream_id)?.name||'Stream'):''}{entry.room?' · '+entry.room:''}</span>{entry.is_demo_data&&<span className="mt-1 text-[9px] font-black uppercase tracking-wide opacity-60">Demo</span>}</>:<span className="text-xs text-slate-300">—</span>}
         </div>})}
        </div>})}
       </div>:<p className="p-8 text-center text-sm text-slate-500">No lessons are scheduled for this class and term.</p>})()}
      </div>
     </div>:<p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">Choose a class to view its weekly timetable.</p>}
     <p className="mt-3 text-[11px] text-slate-500">Configured school hours and breaks are applied. A lesson may be one period or a double period; no teacher can be in two places at once. Stream-specific lessons are shown in the selected stream view. DEMO marks identify sample lessons, not approved teaching schedules.</p>
    </Panel>
   </div>}
   {tab==='assessments'&&<div className="grid gap-5 xl:grid-cols-2"><Panel title="Create examination / assessment" detail="Tests, coursework, practicals, mocks and end-of-term examinations."><form onSubmit={e=>void perform(e,createAssessment)} className="grid gap-3 sm:grid-cols-2">
    <Field label="Assessment title"><input required className={input} value={exam.title} onChange={e=>setExam(x=>({...x,title:e.target.value}))} placeholder="Mid-term Mathematics"/></Field>
    <Field label="Type"><select className={input} value={exam.assessment_type} onChange={e=>setExam(x=>({...x,assessment_type:e.target.value}))}>{[['beginning_of_term','Beginning of term'],['midterm','Midterm'],['mock','Mock examination'],['end_of_term','End of term']].map(([value,label])=><option key={value} value={value} disabled={value==='end_of_term'&&(()=>{const selectedClass=classes.find(item=>item.id===exam.class_id);const selectedTerm=terms.find(item=>item.id===exam.term_id);const level=String(selectedClass?.level_code||selectedClass?.name||'').toUpperCase().replace(/[^A-Z0-9]/g,'');const key=/^P7$|PRIMARY7|PRIMARYSEVEN/.test(level)?'p7':/^S4$|SENIOR4|SENIORFOUR/.test(level)?'s4':/^S6$|SENIOR6|SENIORSIX/.test(level)?'s6':null;return !!(key&&selectedTerm?.number===3&&candidateAssessmentPolicy[key]==='mock_only')})()}>{label}</option>)}</select></Field>
    <Field label="Class"><select required disabled={!schoolWideAcademicEditor} className={input} value={exam.class_id} onChange={e=>setExam(x=>({...x,class_id:e.target.value,subject_id:''}))}><option value="">Choose class</option>{classes.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <Field label="Subject"><select required disabled={!schoolWideAcademicEditor} className={input} value={exam.subject_id} onChange={e=>setExam(x=>({...x,subject_id:e.target.value}))}><option value="">Choose subject</option>{subjectsForClass(exam.class_id).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <Field label="Academic year"><select required className={input} value={exam.academic_year_id} onChange={e=>setExam(x=>({...x,academic_year_id:e.target.value,term_id:''}))}><option value="">Choose year</option>{years.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <Field label="Term"><select required className={input} value={exam.term_id} onChange={e=>setExam(x=>({...x,term_id:e.target.value}))}><option value="">Choose term</option>{termsFor(exam.academic_year_id).map(x=><option key={x.id} value={x.id}>Term {x.number}</option>)}</select></Field>
    {(()=>{const selectedClass=classes.find(item=>item.id===exam.class_id);const selectedTerm=terms.find(item=>item.id===exam.term_id);const level=String(selectedClass?.level_code||selectedClass?.name||'').toUpperCase().replace(/[^A-Z0-9]/g,'');const key=/^P7$|PRIMARY7|PRIMARYSEVEN/.test(level)?'p7':/^S4$|SENIOR4|SENIORFOUR/.test(level)?'s4':/^S6$|SENIOR6|SENIORSIX/.test(level)?'s6':null;return key&&selectedTerm?.number===3&&candidateAssessmentPolicy[key]==='mock_only'?<p className="sm:col-span-2 rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-800">This school has configured {className(exam.class_id)} to end Term Three at mocks. Normal end-of-term examinations are disabled for this class and term.</p>:null})()}
    <Field label="Maximum mark"><input type="number" className={input} value="100" disabled readOnly/></Field>
    <input type="hidden" value="100" readOnly/>
    <Field label="Exam date"><input type="date" className={input} value={exam.scheduled_on} onChange={e=>setExam(x=>({...x,scheduled_on:e.target.value}))}/></Field>
    <button disabled={saving||!schoolWideAcademicEditor} className={btn}><ClipboardList size={15}/> Create assessment</button></form></Panel>
    <Panel title="Assessment register" detail="Subject teachers submit marks to the Director of Studies. The Headteacher approves results before publication.">{visibleAssessments.length?visibleAssessments.map(x=>{const assigned=myAssignments.some(a=>a.class_id===x.class_id&&a.subject_id===x.subject_id&&a.academic_year_id===x.academic_year_id);const enrolledCount=enrolments.filter(e=>e.class_id===x.class_id&&e.academic_year_id===x.academic_year_id&&e.term_id===x.term_id).length;const markedCount=marks.filter(m=>m.assessment_id===x.id).length;return <div key={x.id} className="mb-2 rounded-xl bg-slate-50 p-3"><div className="flex justify-between gap-2"><b className="text-sm">{cleanAssessmentTitle(x.title)}</b><span className="text-xs font-bold uppercase">{x.status==='draft'?'In progress':x.status.replaceAll('_',' ')}</span></div><p className="mt-1 text-xs text-slate-500">{className(x.class_id)} · {subjectName(x.subject_id)} · {termName(x.term_id)} · Max {x.max_score}</p><p className="mt-1 text-[11px] text-slate-500">Marks entered: {markedCount}/{enrolledCount}</p><div className="mt-2 flex flex-wrap gap-2">{(assigned||schoolWideAcademicEditor)&&['draft','open','marked'].includes(x.status)&&<button disabled={saving||markedCount!==enrolledCount||!enrolledCount} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,async()=>{await submitSchoolAssessment(schoolId,x.id);setNotice('Marks submitted to the Director of Studies.');await load()})} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40">Submit to DOS</button>}{role==='director_of_studies'&&x.status==='submitted'&&<><button disabled={saving} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,async()=>{await reviewSchoolAssessment(schoolId,x.id);setNotice('DOS review completed. Sent to the Headteacher for approval.');await load()})} className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700">Complete DOS review</button><button disabled={saving} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,async()=>{await returnSchoolAssessmentForCorrection(schoolId,x.id);setNotice('Examination returned for teacher correction.');await load()})} className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-amber-700">Return for correction</button></>}{role==='headteacher'&&x.status==='dos_reviewed'&&<><button disabled={saving} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,async()=>{await approveSchoolAssessment(schoolId,x.id);setNotice('Results approved by the Headteacher.');await load()})} className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700">Approve results</button><button disabled={saving} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,async()=>{await returnSchoolAssessmentForCorrection(schoolId,x.id);setNotice('Examination returned for correction.');await load()})} className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-amber-700">Return for correction</button></>}{role==='headteacher'&&x.status==='approved'&&<button disabled={saving} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,async()=>{await publishSchoolAssessment(schoolId,x.id);setNotice('Approved examination results published.');await load()})} className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700">Publish approved results</button>}{role==='headteacher'&&x.status==='approved'&&<button disabled={saving} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,async()=>{await returnSchoolAssessmentForCorrection(schoolId,x.id);setNotice('Approved examination reopened for authorised correction.');await load()})} className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-amber-700">Reopen for correction</button>}</div></div>}):<p className="py-8 text-center text-sm text-slate-400">No examinations are assigned to your role or no examinations have been created.</p>}</Panel></div>}
   {tab==='marks'&&<div className="grid gap-5 xl:grid-cols-[.7fr_1.3fr]"><Panel title="Select assessment" detail="Marks are entered for learners enrolled in the assessment's class and term."><Field label="Assessment"><select className={input} value={assessmentId} onChange={e=>{setAssessmentId(e.target.value);setScores({})}}><option value="">Choose assessment</option>{visibleAssessments.map(x=><option key={x.id} value={x.id}>{cleanAssessmentTitle(x.title)} · {className(x.class_id)} · {subjectName(x.subject_id)}</option>)}</select></Field>{currentAssessment&&<p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs">{className(currentAssessment.class_id)} · {subjectName(currentAssessment.subject_id)} · Max {currentAssessment.max_score}</p>}</Panel>
    <Panel title="Enter learner marks" detail="Marks outside the maximum score are rejected."><>{currentAssessment?classLearners.length?<><div className="overflow-x-auto"><table className="w-full min-w-[500px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-400"><th className="py-2">Learner</th><th className="py-2">Score</th><th className="py-2">Remarks</th></tr></thead><tbody>{classLearners.map(x=>{const old=marks.find(m=>m.assessment_id===currentAssessment.id&&m.student_id===x.student_id);const v=scores[x.student_id]||{score:old?String(old.score):'',remarks:old?.remarks?cleanReportText(old.remarks):''};return <tr key={x.student_id} className="border-b border-slate-50"><td className="py-2">{learnerName(x.student_id)}</td><td><input type="number" min="0" max="100" step="0.5" disabled={!canEditCurrentAssessment} className="w-24 rounded-lg border p-2 disabled:bg-slate-100" value={v.score} onChange={e=>setScores(z=>({...z,[x.student_id]:{...v,score:e.target.value}}))}/></td><td><input disabled={!canEditCurrentAssessment} className="w-full rounded-lg border p-2 disabled:bg-slate-100" value={v.remarks} onChange={e=>setScores(z=>({...z,[x.student_id]:{...v,remarks:e.target.value}}))}/></td></tr>})}</tbody></table></div><button disabled={saving||!canEditCurrentAssessment} onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,saveMarks)} className={btn}><Save size={15}/> Save marks</button></>:<p className="py-8 text-center text-sm text-amber-700">No learners enrolled in this class and term yet.</p>:<p className="py-8 text-center text-sm text-slate-400">Choose an assessment to begin.</p>}</></Panel></div>}
   {tab==='reports'&&<div className="space-y-5">
    <style>{'@media print { @page { size: A4 portrait; margin: 10mm; } body * { visibility: hidden !important; } .report-card, .report-card * { visibility: visible !important; } .report-card { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; max-width: none !important; border: 2px solid #111 !important; box-shadow: none !important; } }'}</style>
    {canManageSchoolConfiguration&&(<Panel title="End-of-year promotion rules" detail="Each school chooses its annual calculation and below-passmark policy. The Third Term average is the default, and promotion appears on Third Term reports only.">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
       <Field label="Passmark average (%)"><input type="number" min="0" max="100" className={input} value={promotionRules.minimum_average} onChange={e=>setPromotionRules(x=>({...x,minimum_average:Number(e.target.value)}))}/></Field>
       <Field label="Annual calculation method"><select className={input} value={promotionRules.calculation_method} onChange={e=>setPromotionRules(x=>({...x,calculation_method:e.target.value}))}><option value="third_term">Third Term average (default)</option><option value="three_term_average">Average of all three term averages</option><option value="annual_total_marks">Total marks across all three terms</option><option value="custom_weighted_average">Custom weighted term average</option></select></Field>
       <Field label="Below-passmark policy"><select className={input} value={promotionRules.below_passmark_action} onChange={e=>setPromotionRules(x=>({...x,below_passmark_action:e.target.value}))}><option value="school_decision">Leave decision to the school (default)</option><option value="auto_repeat">Automatically repeat below-passmark learners</option><option value="auto_promote">Automatically promote below-passmark learners</option><option value="hold_for_review">Hold for special review</option></select></Field>
       <label className="flex items-center gap-2 pt-5 text-xs font-bold text-slate-600"><input type="checkbox" checked={promotionRules.require_all_subjects} onChange={e=>setPromotionRules(x=>({...x,require_all_subjects:e.target.checked}))}/> Require every subject to meet the passmark</label>
      </div>
      {promotionRules.calculation_method==='custom_weighted_average'&&<div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-3"><Field label="Term One weight (%)"><input type="number" min="0" max="100" className={input} value={promotionRules.term_weights.term1} onChange={e=>setPromotionRules(x=>({...x,term_weights:{...x.term_weights,term1:Number(e.target.value)}}))}/></Field><Field label="Term Two weight (%)"><input type="number" min="0" max="100" className={input} value={promotionRules.term_weights.term2} onChange={e=>setPromotionRules(x=>({...x,term_weights:{...x.term_weights,term2:Number(e.target.value)}}))}/></Field><Field label="Term Three weight (%)"><input type="number" min="0" max="100" className={input} value={promotionRules.term_weights.term3} onChange={e=>setPromotionRules(x=>({...x,term_weights:{...x.term_weights,term3:Number(e.target.value)}}))}/></Field><p className="sm:col-span-3 text-xs text-slate-500">The three weights must add up to 100%.</p></div>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-500">Current passmark: {promotionRules.minimum_average}% · Below passmark: {promotionRules.below_passmark_action.replaceAll('_',' ')}</p><button type="button" onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,savePromotionRules)} className={btn}>Save promotion rules</button></div>
     </Panel>)}<Panel title="School grading scale" detail="The system selects the profile from the learner’s level. Each school can customise its own internal bands. UNEB reference bands remain separate."><div className="mb-3 rounded-xl bg-slate-50 p-3 text-xs"><b>{activeProfile.label}</b><p className="mt-1 text-slate-600">{activeProfile.notes}</p>{activeProfile.unebBands&&<p className="mt-2 text-slate-600"><b>PLE reference only:</b> {activeProfile.unebBands.map(x=>x.grade+': '+x.min+'–'+x.max+'%').join(' · ')}</p>}{activeProfile.id==='lower_secondary'&&<p className="mt-2 text-slate-600">UCE weighting reference: school-based assessment 20% + UNEB examination 80%. The combined result is 0.2 × school score + 0.8 × examination score; the A–E bands remain internal descriptors.</p>}{activeProfile.id==='upper_secondary'&&<p className="mt-2 text-slate-600">UACE final awards: A=6, B=5, C=4, D=3, E=2, O=1, F=0 points. Paper grades are not the final subject award; apply the current UNEB subject award table.</p>}</div><div className="grid gap-3 sm:grid-cols-4"><Field label="Grade"><input className={input} value={gradeDraft.grade} onChange={e=>setGradeDraft(x=>({...x,grade:e.target.value}))}/></Field><Field label="Minimum %"><input type="number" min="0" max="100" className={input} value={gradeDraft.min} onChange={e=>setGradeDraft(x=>({...x,min:e.target.value}))}/></Field><Field label="Maximum %"><input type="number" min="0" max="100" className={input} value={gradeDraft.max} onChange={e=>setGradeDraft(x=>({...x,max:e.target.value}))}/></Field><Field label="Comment"><input className={input} value={gradeDraft.remark} onChange={e=>setGradeDraft(x=>({...x,remark:e.target.value}))}/></Field></div><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,addGradeBand)} className={btn}><Plus size={14}/> Add grade band</button><button type="button" onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,saveGradeScale)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold">Save grading scale</button></div><div className="mt-4 flex flex-wrap gap-2">{activeGradeBands.map(g=><div key={g.grade} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"><b>{g.grade}</b><span>{g.min}–{g.max}%</span><span className="text-slate-500">{g.remark}</span><button type="button" onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,()=>removeGradeBand(g.grade))} aria-label={'Remove grade '+g.grade} className="text-red-600"><Trash2 size={13}/></button></div>)}</div>{!activeGradeBands.length&&<p className="mt-3 text-xs text-amber-700">No grading bands configured. Add the grading system approved by this school before publishing reports.</p>}</Panel>
    <Panel title="Term report card" detail="Choose a class, stream, academic year, term and individual learner to review, save or publish a report card."><div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5 print:hidden">
     <Field label="Class"><select className={input} value={reportClass} onChange={e=>{setReportClass(e.target.value);setReportStream('');setReportStudent('')}}><option value="">Choose class</option>{classes.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
     <Field label="Stream"><select className={input} value={reportStream} onChange={e=>{setReportStream(e.target.value);setReportStudent('')}}><option value="">Choose stream</option>{reportStreams.map(x=><option key={x.id} value={x.id}>Stream {x.name}</option>)}</select></Field>
     <Field label="Academic year"><select className={input} value={reportYear} onChange={e=>{setReportYear(e.target.value);setReportTerm('');setReportStream('');setReportStudent('')}}><option value="">Choose year</option>{years.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
     <Field label="Term"><select className={input} value={reportTerm} onChange={e=>{setReportTerm(e.target.value);setReportStream('');setReportStudent('')}}><option value="">Choose term</option>{yearTerms.map(x=><option key={x.id} value={x.id}>Term {x.number}</option>)}</select></Field>
     <Field label="Learner"><select className={input} value={reportStudent} onChange={e=>setReportStudent(e.target.value)}><option value="">Choose learner</option>{reportCohort.map(en=><option key={en.student_id} value={en.student_id}>{learnerName(en.student_id)} · {students.find(x=>x.id===en.student_id)?.admission_no||'No admission no.'}</option>)}</select></Field>
    </div>
    <Panel title="Class and stream report register" detail="The report register shows the selected class as a group. Open an individual card only when you need to review, publish or print it.">
     <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs"><thead><tr className="border-b text-slate-500"><th className="py-2">Learner</th><th>Admission No.</th><th>Assessments marked</th><th>Average</th><th>Grade</th><th>Report status</th><th></th></tr></thead><tbody>
      {reportCohort.map(en=>{const learnerMarks=cohortAssessments.flatMap(a=>{const score=reportMarkIndex.byAssessmentStudent.get(a.id+'|'+en.student_id);return score!==undefined?[{subject_id:a.subject_id,score:Number(score)/Number(a.max_score)*100,weight:Number(a.weight)}]:[]});const bySubject=new Map<string,{total:number;weight:number}>();learnerMarks.forEach(z=>{const v=bySubject.get(z.subject_id)||{total:0,weight:0};v.total+=z.score*z.weight;v.weight+=z.weight;bySubject.set(z.subject_id,v)});const average=bySubject.size?[...bySubject.values()].reduce((sum,v)=>sum+v.total/v.weight,0)/bySubject.size:0;const grade=activeGradeBands.find(g=>average>=g.min&&average<=g.max)?.grade||'—';const issued=reports.find(x=>x.student_id===en.student_id&&x.term_id===reportTerm&&x.status==='published');return <tr key={en.student_id} className="border-b"><td className="py-2 font-bold">{learnerName(en.student_id)}</td><td>{students.find(x=>x.id===en.student_id)?.admission_no||'—'}</td><td>{learnerMarks.length}/{cohortAssessments.length}</td><td>{learnerMarks.length?average.toFixed(1)+'%':'—'}</td><td>{learnerMarks.length?grade:'—'}</td><td>{issued?'Published':learnerMarks.length?'Not yet issued':'No marks'}</td><td><button type="button" className="font-bold text-blue-700 underline" onClick={()=>setReportStudent(en.student_id)}>Open report</button></td></tr>})}
     </tbody></table>{!reportCohort.length&&<p className="py-8 text-center text-sm text-slate-500">No learners are enrolled in this class, stream, year and term.</p>}</div>
    </Panel>
    {reportStudent&&reportEnrolment&&<div className="mb-3 flex items-center justify-between print:hidden"><p className="text-sm font-bold text-slate-700">Individual report preview: {learnerName(reportStudent)}</p><button type="button" className="text-xs font-bold text-slate-500 underline" onClick={()=>setReportStudent('')}>Back to class register</button></div>}
    {reportStudent&&reportEnrolment&&<div className="report-card mx-auto max-w-4xl border-2 border-slate-800 bg-white p-5 text-slate-900 print:max-w-none print:border-2 print:p-4">
     <header className="grid grid-cols-[104px_1fr_82px] items-center gap-3 border-b-2 border-slate-800 pb-4"><div className="flex flex-col items-center gap-1">{reportExisting?.status==='published'?<QRCodeSVG value={window.location.origin+'/reports/verify/'+reportExisting.qr_token} size={96} level="H" includeMargin/>:<div className="flex h-[96px] w-[96px] items-center justify-center border border-dashed border-slate-400 text-center text-[10px] font-bold text-slate-500">QR CODE<br/>AFTER PUBLICATION</div>}<span className="text-[9px] font-bold uppercase">Report verification</span></div><div className="text-center"><img src={displaySchool?.logo_url||schoolInfo.logo_url||'/assets/grobaltech-logo.svg'} alt="School logo" className="mx-auto mb-2 h-12 w-12 object-contain"/><h2 className="text-xl font-black uppercase tracking-wide">{displaySchool?.name||schoolInfo.name}</h2><p className="mt-1 text-xs font-semibold uppercase tracking-widest">Learner academic report</p><p className="mt-1 text-xs">{[displaySchool?.address||schoolInfo.address,displaySchool?.district||schoolInfo.district].filter(Boolean).join(', ')}</p><p className="text-xs">{[displaySchool?.contact_phone||schoolInfo.contact_phone,displaySchool?.contact_email||schoolInfo.contact_email].filter(Boolean).join(' · ')}</p></div><div className="flex justify-center">{reportPhotoUrl?<img src={reportPhotoUrl} alt="Learner passport photograph" className="h-24 w-[76px] rounded border border-slate-400 object-cover"/>:<div className="flex h-24 w-[76px] items-center justify-center border border-dashed border-slate-400 text-center text-[9px]">Passport photo</div>}</div></header>
     <div className="grid grid-cols-2 gap-x-5 gap-y-2 border-b border-slate-400 py-3 text-xs sm:grid-cols-4"><div><b>Learner</b><p>{displayLearner?.name||learnerName(reportStudent)}</p></div><div><b>Admission No.</b><p>{displayLearner?.admission_no||students.find(x=>x.id===reportStudent)?.admission_no||'—'}</p></div><div><b>Class / Stream</b><p>{displayLearner?.class_name||(reportEnrolment?className(reportEnrolment.class_id)+' '+(streams.find(x=>x.id===reportEnrolment.stream_id)?.name||'—'):'—')}</p></div><div><b>Academic year</b><p>{yearName(reportYear)}</p></div><div><b>Term</b><p>{termName(reportTerm)}</p></div><div><b>Date of birth</b><p>{displayLearner?.date_of_birth||students.find(x=>x.id===reportStudent)?.person?.date_of_birth||'—'}</p></div><div><b>Sex</b><p>{displayLearner?.sex||students.find(x=>x.id===reportStudent)?.person?.sex||'—'}</p></div><div><b>Report No.</b><p>{reportExisting?.report_number||'Report preview'}</p></div></div>
     {reportExisting?.status==='published'?<div className="mt-3 border border-emerald-700 px-3 py-2 text-center text-xs font-black uppercase text-emerald-800">Official published report · {reportExisting.published_at?new Date(reportExisting.published_at).toLocaleDateString():''}</div>:<div className="mt-3 border border-amber-500 bg-amber-50 px-3 py-2 text-center text-xs font-black uppercase text-amber-900 print:bg-white">Report preview — not yet issued</div>}
     <div className="mt-4 overflow-x-auto"><table className="w-full border-collapse text-left text-xs"><thead><tr className="border-y-2 border-slate-800"><th className="py-2 pr-2">Subject</th><th className="px-2 text-center">Beginning of term</th><th className="px-2 text-center">Midterm</th><th className="px-2 text-center">{(()=>{const selectedClass=classes.find(item=>item.id===reportClass);const level=String(selectedClass?.level_code||selectedClass?.name||'').toUpperCase().replace(/[^A-Z0-9]/g,'');const key=/^P7$|PRIMARY7|PRIMARYSEVEN/.test(level)?'p7':/^S4$|SENIOR4|SENIORFOUR/.test(level)?'s4':/^S6$|SENIOR6|SENIORSIX/.test(level)?'s6':null;return key&&selectedReportTerm?.number===3&&candidateAssessmentPolicy[key]==='mock_only'?'Mock examination':'End of term'})()}</th><th className="px-2 text-center">Average</th><th className="px-2 text-center">Grade</th><th className="px-2 text-left">Achievement level</th></tr></thead><tbody>{displayRows.map((x:any,i:number)=><tr key={x.subject_name+i} className="border-b border-slate-300"><td className="py-2 pr-2 font-bold">{x.subject_name}</td><td className="px-2 text-center">{x.beginning_of_term??'—'}</td><td className="px-2 text-center">{x.midterm??'—'}</td><td className="px-2 text-center">{x.end_of_term??'—'}</td><td className="px-2 text-center font-semibold">{x.average===null?'—':x.average.toFixed(1)}</td><td className="px-2 text-center font-bold">{x.grade}</td><td className="px-2">{x.achievement}</td></tr>)}</tbody><tfoot><tr className="border-t-2 border-slate-800 font-black"><th className="py-2 pr-2">Total</th><td className="px-2 text-center">{displayColumnSummary.beginning_of_term.total}</td><td className="px-2 text-center">{displayColumnSummary.midterm.total}</td><td className="px-2 text-center">{displayColumnSummary.end_of_term.total}</td><td colSpan={3}></td></tr><tr className="border-b-2 border-slate-800 font-black"><th className="py-2 pr-2">Average</th><td className="px-2 text-center">{displayColumnSummary.beginning_of_term.average===null?'—':displayColumnSummary.beginning_of_term.average.toFixed(2)}</td><td className="px-2 text-center">{displayColumnSummary.midterm.average===null?'—':displayColumnSummary.midterm.average.toFixed(2)}</td><td className="px-2 text-center">{displayColumnSummary.end_of_term.average===null?'—':displayColumnSummary.end_of_term.average.toFixed(2)}</td><td colSpan={3}></td></tr></tfoot></table></div>
     {displayRows.length>0&&<div className="mt-3 grid grid-cols-2 gap-2 border-y-2 border-slate-800 py-3 text-sm sm:grid-cols-4"><div><b>Subjects</b><p>{displayRows.length}</p></div><div><b>Overall term average</b><p>{displayOverall.toFixed(1)}%</p></div><div><b>Overall grade</b><p>{reportGrade||'Pending'}</p></div><div><b>Achievement level</b><p>{activeGradeBands.find(g=>displayOverall>=Number(g.min)&&displayOverall<=Number(g.max))?.remark||'Pending'}</p></div><div><b>Stream position</b><p>{displayStreamPosition?ordinal(displayStreamPosition.position)+' out of '+displayStreamPosition.population:'Pending'}</p></div><div><b>Class position</b><p>{displayClassPosition?ordinal(displayClassPosition.position)+' out of '+displayClassPosition.population:'Pending'}</p></div></div>}
     {activeGradeBands.length>0&&<section className="mt-4 border-t border-slate-400 pt-3"><h4 className="text-xs font-black uppercase">School grading scale · {activeProfile.label}</h4><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{[...activeGradeBands].sort((a,b)=>Number(b.min)-Number(a.min)).map((band:any)=><div key={band.grade} className="border border-slate-300 px-2 py-1.5 text-center text-[10px]"><b className="block text-sm">{band.grade}</b><span>{band.min}–{band.max}%</span>{band.remark&&<span className="block text-slate-600">{band.remark}</span>}</div>)}</div></section>}
     <div className="mt-3 grid grid-cols-2 gap-3 border-b border-slate-400 pb-3 text-xs"><div><b>Next term begins</b><input type="date" className="mt-1 w-full border p-1 print:hidden" value={nextTermStarts} disabled={!['owner','school_director','headteacher'].includes(role)} onChange={e=>setNextTermStarts(e.target.value)}/><p className="hidden print:block">{nextTermStarts||'To be announced'}</p></div><div><b>Next term ends</b><input type="date" className="mt-1 w-full border p-1 print:hidden" value={nextTermEnds} disabled={!['owner','school_director','headteacher'].includes(role)} onChange={e=>setNextTermEnds(e.target.value)}/><p className="hidden print:block">{nextTermEnds||'To be announced'}</p></div></div>
     <div className="mt-4 grid gap-4 md:grid-cols-3"><div><b className="text-xs uppercase">Class teacher’s remarks</b><textarea className="mt-2 min-h-20 w-full border border-slate-400 p-2 text-xs print:hidden" value={classTeacherRemarks} onChange={e=>setClassTeacherRemarks(e.target.value)} disabled={!['class_teacher','owner','school_director','headteacher'].includes(role)}/><p className="hidden whitespace-pre-wrap text-xs print:block">{classTeacherRemarks||'—'}</p><div className="mt-5 border-b border-slate-700"/><p className="mt-1 text-[10px]">Class teacher’s signature</p></div><div><b className="text-xs uppercase">Director of Studies’ remarks</b><textarea className="mt-2 min-h-20 w-full border border-slate-400 p-2 text-xs print:hidden" value={directorOfStudiesRemarks} onChange={e=>setDirectorOfStudiesRemarks(e.target.value)} disabled={!['director_of_studies','owner','school_director','headteacher'].includes(role)}/><p className="hidden whitespace-pre-wrap text-xs print:block">{directorOfStudiesRemarks||'—'}</p><div className="mt-5 border-b border-slate-700"/><p className="mt-1 text-[10px]">Director of Studies’ signature</p></div><div><b className="text-xs uppercase">Headteacher’s remarks</b><textarea className="mt-2 min-h-20 w-full border border-slate-400 p-2 text-xs print:hidden" value={headteacherRemarks} onChange={e=>setHeadteacherRemarks(e.target.value)} disabled={!['headteacher','owner','school_director'].includes(role)}/><p className="hidden whitespace-pre-wrap text-xs print:block">{headteacherRemarks||'—'}</p><div className="mt-5 border-b border-slate-700"/><p className="mt-1 text-[10px]">Headteacher’s signature</p></div></div>
     <div className="mt-3 grid gap-3 sm:grid-cols-2 border-b border-slate-400 pb-3 text-xs"><div><b>Next term fees note</b><input className="mt-1 w-full border p-2 print:hidden" value={nextTermFeesNote} onChange={e=>setNextTermFeesNote(e.target.value)} placeholder="e.g. UGX 550,000 for boarders" disabled={!['headteacher','owner','school_director'].includes(role)}/><p className="hidden print:block">{nextTermFeesNote||'To be communicated by the school'}</p></div><div><b>Next term opening information</b><p className="mt-1">{nextTermStarts||'To be announced'}</p></div></div>
     {finalTerm&&<section className="mt-4 border-2 border-slate-800 p-3"><h4 className="text-xs font-black uppercase">End-of-year promotion decision</h4><p className="mt-2 text-sm font-bold">{displayLearner?.promotion_decision?.recommendation||promotionRecommendation}</p><p className="mt-1 text-xs">Annual average: {promotionAverage===null?'Pending':promotionAverage.toFixed(1)+'%'} · Required average: {promotionRules.minimum_average}% · Method: {promotionRules.calculation_method.replaceAll('_',' ')}{nextClass?' · Next class: '+nextClass.name:''}</p><p className="mt-1 text-[10px] text-slate-500">Subject to headteacher confirmation and complete assessment records.</p></section>}
      <section className="mt-4 border-t border-slate-400 pt-3"><h4 className="text-xs font-black uppercase">Attendance summary</h4><p className="mt-1 text-[10px] text-slate-500">Attendance summary for the selected learner and term.</p>{displayAttendance.length?<div className="mt-2 space-y-2">{displayAttendance.map((x:any)=><div key={x.session_type} className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5"><b className="capitalize">{String(x.session_type).replaceAll('_',' ')}</b><span>Total: {x.total}</span><span>Present: {x.present}</span><span>Absent: {x.absent}</span><span>Late / Sick: {x.late} / {x.sick}</span></div>)}</div>:<p className="mt-2 text-xs text-slate-500">No attendance records have been captured for this learner in the selected term.</p>}</section>
     {displayCompetencies.length>0&&<section className="mt-4 border-t border-slate-400 pt-3"><h4 className="text-xs font-black uppercase">Learner development</h4><div className="mt-2 grid gap-2 sm:grid-cols-2">{displayCompetencies.map((x:any,i:number)=>{const observation=cleanReportObservation(x.observation);return <article key={x.id||i} className="rounded-lg border border-slate-300 p-2 text-xs"><div className="flex items-start justify-between gap-2"><b>{x.learning_area||'Learning area'}</b><span className="shrink-0 font-bold">{progressLevelLabel(x.progress_level)}</span></div><p className="mt-1 font-semibold">{x.competency}</p>{observation&&<p className="mt-1 text-slate-600">{observation}</p>}</article>})}</div></section>}
     <footer className="mt-4 border-t border-slate-400 pt-3"><div className="mx-auto max-w-md text-center"><p className="text-[9px] font-black uppercase tracking-widest">Report barcode serial number</p>{reportExisting?.status==='published'?<Code39Barcode value={reportExisting.report_number} className="mx-auto mt-1 h-12 w-full max-w-sm"/>:<p className="mt-2 text-xs font-bold tracking-widest">AVAILABLE WHEN REPORT IS ISSUED</p>}<p className="mt-2 text-[9px]">This report is generated from the school’s approved assessment records. Scan the QR code to verify authenticity.</p></div></footer>
    </div>}
    {reportStudent&&reportEnrolment&&<div className="mt-4 flex flex-wrap justify-end gap-2 print:hidden">{['owner','school_director','headteacher','director_of_studies','class_teacher'].includes(role)&&<button type="button" onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,saveReportDraft)} disabled={saving||(role==='class_teacher'&&!reportExisting)} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold">{reportExisting?.status==='published'?'Save report changes':'Save report'}</button>}{role==='headteacher'&&<button type="button" onClick={()=>void perform({preventDefault:()=>{}} as FormEvent,publishReport)} disabled={saving||!reportRows.length||reportExisting?.status==='published'||!reportAssessmentsComplete||!!reportMissingMarks.length||reportOverall===null||!streamPosition||!classPosition||!activeGradeBands.length} className={btn}>Approve & publish report</button>}<button type="button" onClick={()=>window.print()} disabled={!displayRows.length} className={btn}><Printer size={15}/> Print report card</button></div>}
    {reportStudent&&reportEnrolment&&<div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 print:hidden">{reportExisting?.status==='published'?'This report has been issued.':!reportAssessmentsComplete?'Enter marks for the available assessments before issuing the report.':reportMissingMarks.length?'Marks are still missing for: '+reportMissingMarks.join(', '):!activeGradeBands.length?'Configure the school grading scale to enable publication.':'All available subject marks are entered. This report is ready for review and publication.'}</div>}
    {reportStudent&&reportEnrolment&&reports.filter(x=>x.status==='published').length>0&&<Panel title="Published reports" detail="Reports already issued for learners in this school.">{reports.filter(x=>x.status==='published').slice(0,12).map(x=><div key={x.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-xs"><span><b>{learnerName(x.student_id)}</b> · {termName(x.term_id)} · {x.report_number}</span><a className="font-bold text-blue-700 underline" href={'/reports/verify/'+x.qr_token} target="_blank" rel="noreferrer">Verify</a></div>)}</Panel>}
    </Panel>
   </div>}
  </>}
 </div>
}
