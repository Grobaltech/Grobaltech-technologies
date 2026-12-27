import { Activity, BookOpen, CalendarDays, ClipboardList, GraduationCap, ShieldCheck, Users, Wallet, Globe2, ArrowUpRight, CalendarClock, ClipboardCheck } from 'lucide-react'

type Section='students'|'staff'|'academics'|'syllabuses'|'timetable'|'examinations'|'finance'|'users'|'website'|'themes'|'brand'|'settings'
type Props={schoolName:string;role:string;roles:string[];metrics:{students:number;staff:number;classes:number;academicYears:number};onNavigate:(section:Section)=>void}

const labels:Record<string,string>={
 owner:'School Director',school_director:'School Director',admin:'Headteacher',headteacher:'Headteacher',
 deputy_headteacher:'Deputy Headteacher',director_of_studies:'Director of Studies',
 assistant_director_of_studies:'Assistant Director of Studies',bursar:'Bursar',
 assistant_bursar:'Assistant Bursar',registrar:'Registrar',secretary:'Secretary',
 assistant_secretary:'Assistant Secretary', librarian:'Librarian', assistant_librarian:'Assistant Librarian',class_teacher:'Class Teacher',
 subject_teacher:'Subject Teacher',general_teacher:'General Teacher',teacher:'Teacher',
 catering:'Catering Team',sports:'Sports Team',staff:'School Staff'
}
const descriptions:Record<string,string>={
 owner:'Lead the institution, review performance and manage every school department.',
 school_director:'Lead the institution, review performance and manage every school department.',
 admin:'Oversee daily school administration, academic delivery, staff and learner services.',
 headteacher:'Oversee daily school administration, academic delivery, staff and learner services.',
 deputy_headteacher:'Coordinate daily school operations and support the headteacher across departments.',
 director_of_studies:'Lead the school academic programme: review and approve subject-teacher syllabuses and monitor coverage, allocate class teachers, create timetables, verify marks and coordinate examinations and results.',
 assistant_director_of_studies:'Support academic planning, monitor syllabus coverage, teaching schedules, assessment and results processing.',
 bursar:'Manage school fees, payment records and financial administration.',
 assistant_bursar:'Record and reconcile school payments and support the bursar.',
 registrar:'Manage learner records, admissions information and class enrolment.',
 secretary:'Coordinate school records, communication and administrative support.',
 assistant_secretary:'Support learner records, correspondence and day-to-day administration.',
 librarian:'Manage the school library catalogue, book collection, circulation and library reports.',
 assistant_librarian:'Support book cataloguing, issue and return processing, reservations and overdue follow-up.',
 class_teacher:'Focus on your class, learner progress, attendance and class assessment work.',
 subject_teacher:'Focus on your allocated subjects, teaching timetable and assessment records.',
 general_teacher:'Access your teaching timetable, assigned classes and academic responsibilities.',
 teacher:'Access your teaching timetable, assigned classes and academic responsibilities.',
 catering:'Your school catering workspace for meal schedules and service operations.',
 sports:'Your school sports workspace for activities, teams and event coordination.',
 staff:'Your staff workspace for school notices, duties and assigned responsibilities.'
}
const groups:Record<string,Array<{id:Section;title:string;detail:string;icon:any}>>={
 owner:[{id:'students',title:'Learners & guardians',detail:'Admissions, learner profiles and enrolment',icon:GraduationCap},{id:'staff',title:'Staff & departments',detail:'Manage school personnel and roles',icon:Users},{id:'academics',title:'Academic setup',detail:'Curriculum, classes and school calendar',icon:BookOpen},{id:'finance',title:'Fees & finance',detail:'Fee schedules and payment records',icon:Wallet},{id:'users',title:'Access management',detail:'Invite staff and assign responsibilities',icon:ShieldCheck},{id:'website',title:'School website',detail:'Edit pages and publish school information',icon:Globe2}],
 school_director:[{id:'students',title:'Learners & guardians',detail:'Admissions, learner profiles and enrolment',icon:GraduationCap},{id:'staff',title:'Staff & departments',detail:'Manage school personnel and roles',icon:Users},{id:'academics',title:'Academic setup',detail:'Curriculum, classes and school calendar',icon:BookOpen},{id:'finance',title:'Fees & finance',detail:'Fee schedules and payment records',icon:Wallet},{id:'users',title:'Access management',detail:'Invite staff and assign responsibilities',icon:ShieldCheck},{id:'website',title:'School website',detail:'Edit pages and publish school information',icon:Globe2}],
 admin:[{id:'students',title:'Learner services',detail:'Review learner records and enrolments',icon:GraduationCap},{id:'staff',title:'Staff directory',detail:'Coordinate staff and departments',icon:Users},{id:'academics',title:'Academic operations',detail:'Review classes and academic setup',icon:BookOpen},{id:'timetable',title:'Timetables',detail:'Review teaching schedules',icon:CalendarDays},{id:'examinations',title:'Examinations',detail:'Oversee assessments and results',icon:ClipboardList}],
 headteacher:[{id:'students',title:'Learner services',detail:'Review learner records and enrolments',icon:GraduationCap},{id:'staff',title:'Staff directory',detail:'Coordinate staff and departments',icon:Users},{id:'academics',title:'Academic operations',detail:'Review classes and academic setup',icon:BookOpen},{id:'timetable',title:'Timetables',detail:'Review teaching schedules',icon:CalendarDays},{id:'examinations',title:'Examinations',detail:'Oversee assessments and results',icon:ClipboardList}],
 deputy_headteacher:[{id:'students',title:'Learner services',detail:'Review learner records and enrolments',icon:GraduationCap},{id:'academics',title:'Academic operations',detail:'Support academic setup and enrolment',icon:BookOpen},{id:'timetable',title:'Timetables',detail:'Coordinate teaching schedules',icon:CalendarDays},{id:'examinations',title:'Examinations',detail:'Review assessments and results',icon:ClipboardList}],
 director_of_studies:[{id:'timetable',title:'Create & manage timetables',detail:'Build class and stream schedules, allocate subject teachers, detect clashes and publish timetables.',icon:CalendarClock},{id:'staff',title:'Allocate class teachers',detail:'Assign class teachers to classes and streams, review staff responsibilities and update allocations.',icon:Users},{id:'syllabuses',title:'Review & approve syllabuses',detail:'Review teacher submissions, approve and lock them, or return them for correction.',icon:BookOpen},{id:'examinations',title:'Verify marks & results',detail:'Review submitted marks, identify missing or inconsistent entries, and verify results before finalization.',icon:ClipboardCheck},{id:'students',title:'Class enrolment',detail:'Review learner lists, class placement and stream enrolment.',icon:GraduationCap}],
 assistant_director_of_studies:[{id:'timetable',title:'Timetables & teacher allocation',detail:'Support teaching assignments, schedule preparation and lesson coordination.',icon:CalendarDays},{id:'staff',title:'Class teacher assignments',detail:'Assist with class teacher allocations and staff coordination.',icon:Users},{id:'academics',title:'Academic programme support',detail:'Support the DOS with syllabus coverage follow-up and academic coordination.',icon:BookOpen},{id:'examinations',title:'Marks & examinations',detail:'Review assessment submissions and support results verification.',icon:ClipboardList},{id:'students',title:'Class enrolment',detail:'Review learner class placement',icon:GraduationCap}],
 bursar:[{id:'finance',title:'Fees & payments',detail:'Manage fee schedules and record collections',icon:Wallet},{id:'students',title:'Learner accounts',detail:'Look up learner records for billing',icon:GraduationCap}],
 assistant_bursar:[{id:'finance',title:'Fees & payments',detail:'Record collections and review payment history',icon:Wallet},{id:'students',title:'Learner accounts',detail:'Look up learner records for billing',icon:GraduationCap}],
 registrar:[{id:'students',title:'Admissions & learner records',detail:'Register learners and maintain personal records',icon:GraduationCap},{id:'academics',title:'Class enrolment',detail:'Place learners into classes and academic terms',icon:BookOpen}],
 secretary:[{id:'students',title:'Learner records',detail:'Find learner details and support school administration',icon:GraduationCap}],
 assistant_secretary:[{id:'students',title:'Learner records',detail:'Support learner records and school administration',icon:GraduationCap}],
 class_teacher:[{id:'syllabuses',title:'My subject syllabuses',detail:'Prepare, save and submit syllabuses for DOS review.',icon:BookOpen},{id:'timetable',title:'My timetable',detail:'View your teaching assignments and lessons',icon:CalendarDays},{id:'examinations',title:'Class assessments',detail:'Enter marks and prepare learner reports',icon:ClipboardList},{id:'students',title:'My learners',detail:'Review learner records and class enrolment',icon:GraduationCap}],
 subject_teacher:[{id:'syllabuses',title:'My subject syllabuses',detail:'Prepare, save and submit syllabuses for DOS review.',icon:BookOpen},{id:'timetable',title:'My timetable',detail:'View your allocated classes and lessons',icon:CalendarDays},{id:'examinations',title:'My assessments',detail:'Create and mark assigned assessments',icon:ClipboardList},{id:'students',title:'Learner list',detail:'Review learners in your teaching groups',icon:GraduationCap}],
 general_teacher:[{id:'syllabuses',title:'My subject syllabuses',detail:'Prepare, save and submit syllabuses for DOS review.',icon:BookOpen},{id:'timetable',title:'My timetable',detail:'View your teaching schedule',icon:CalendarDays},{id:'examinations',title:'Assessment work',detail:'Access academic assessment tools',icon:ClipboardList}],
 teacher:[{id:'syllabuses',title:'My subject syllabuses',detail:'Prepare, save and submit syllabuses for DOS review.',icon:BookOpen},{id:'timetable',title:'My timetable',detail:'View your teaching schedule',icon:CalendarDays},{id:'examinations',title:'Assessment work',detail:'Access academic assessment tools',icon:ClipboardList}],
 catering:[],sports:[],staff:[]
}
export default function SchoolRoleHome({schoolName,role,roles,metrics,onNavigate}:Props){
 const roleKey=roles.find(x=>groups[x])||role
 const title=labels[roleKey]||labels[role]||'School Staff'
 const cards=groups[roleKey]||groups.staff
 const isDos=roleKey==='director_of_studies'
 const isLeadership=['owner','school_director','admin','headteacher','deputy_headteacher'].includes(roleKey)
 const stats=isLeadership?[
  {label:'Total learners',value:metrics.students,icon:GraduationCap,detail:'Registered in this school'},
  {label:'Active staff',value:metrics.staff,icon:Users,detail:'Staff accounts'},
  {label:'Classes',value:metrics.classes,icon:BookOpen,detail:'Configured classes'},
  {label:'Academic years',value:metrics.academicYears,icon:CalendarDays,detail:'School academic years'},
 ]:[]
 const actions=isDos?[
  {id:'timetable' as Section,title:'Build master timetable',detail:'Allocate teachers, subjects, classes and streams; check clashes before publishing.',icon:CalendarClock,tag:'Priority'},
  {id:'syllabuses' as Section,title:'Syllabus approvals',detail:'Review teacher submissions, approve and lock, or return for correction.',icon:BookOpen,tag:'Academic quality'},
  {id:'examinations' as Section,title:'Verify marks & results',detail:'Review submitted marks and resolve issues before results are finalised.',icon:ClipboardCheck,tag:'Assessment'},
  {id:'staff' as Section,title:'Class teacher allocation',detail:'Assign class teachers and review teaching responsibilities.',icon:Users,tag:'Staffing'},
 ]:cards
 return <div className="space-y-7">
  <section className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
   <div className="absolute right-0 top-0 h-52 w-52 translate-x-1/3 -translate-y-1/3 rounded-full bg-[var(--school-primary)]/5"/>
   <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
    <div className="max-w-3xl">
     <div className="inline-flex items-center gap-2 rounded-full bg-[var(--school-primary)]/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.15em] text-[var(--school-primary)]"><span className="h-1.5 w-1.5 rounded-full bg-[var(--school-primary)]"/>{isDos?'Academic leadership':title+' workspace'}</div>
     <h2 className="mt-4 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">{isDos?'Your academic control centre':'Welcome to '+schoolName}</h2>
     <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">{descriptions[roleKey]||descriptions[role]||descriptions.staff}</p>
    </div>
    <div className="flex shrink-0 items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3">
     <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--school-primary)] text-white"><ShieldCheck size={19}/></span>
     <span><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Signed in as</span><strong className="mt-0.5 block text-sm text-slate-800">{title}</strong></span>
    </div>
   </div>
  </section>
  {stats.length>0&&<section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">{stats.map(item=>{const Icon=item.icon;return <article key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-slate-500">{item.label}</p><p className="mt-3 text-3xl font-black tracking-tight text-slate-950">{item.value.toLocaleString()}</p><p className="mt-1 text-xs text-slate-400">{item.detail}</p></div><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--school-primary)]/10 text-[var(--school-primary)]"><Icon size={20}/></span></div></article>})}</section>}
  {isDos&&<section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
   <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[var(--school-primary)]">Director of Studies</p><h3 className="mt-1 text-xl font-black text-slate-950">Academic priorities</h3><p className="mt-1 text-sm text-slate-500">Your key responsibilities in one place.</p></div><span className="rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700">4 core work areas</span></div>
   <div className="grid gap-3 lg:grid-cols-2">{actions.map((item,index)=>{const Icon=item.icon;return <button key={item.id} type="button" onClick={()=>onNavigate(item.id)} className="group flex gap-4 rounded-2xl border border-slate-200 p-4 text-left transition hover:border-[var(--school-primary)] hover:bg-slate-50"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[var(--school-primary)]/10 text-[var(--school-primary)]"><Icon size={21}/></span><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><strong className="text-sm font-extrabold text-slate-900">{item.title}</strong><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500">{'tag' in item?item.tag:''}</span></span><span className="mt-1 block text-xs leading-5 text-slate-500">{item.detail}</span><span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[var(--school-primary)]">Open workspace <ArrowUpRight size={14}/></span></span></button>})}</div>
  </section>}
  {!isDos&&<section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex flex-wrap items-end justify-between gap-2"><div><h3 className="text-lg font-black text-slate-950">Your work areas</h3><p className="mt-1 text-sm text-slate-500">Only the tools assigned to your selected school role appear here.</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">{cards.length} available {cards.length===1?'area':'areas'}</span></div>{cards.length?<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(card=>{const Icon=card.icon;return <button key={card.id} type="button" onClick={()=>onNavigate(card.id)} className="group rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-[var(--school-primary)] hover:shadow-md"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--school-primary)]/10 text-[var(--school-primary)]"><Icon size={20}/></span><h4 className="mt-4 text-sm font-extrabold text-slate-900">{card.title}</h4><p className="mt-1 min-h-10 text-xs leading-5 text-slate-500">{card.detail}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--school-primary)]">Open workspace <ArrowUpRight size={14}/></span></button>})}</div>:<div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6"><h4 className="font-bold text-slate-800">Department workspace</h4><p className="mt-2 text-sm leading-6 text-slate-500">Your department tools will appear here as the school configures those modules. You will not see other departments’ private records.</p></div>}</section>}
 </div>
}
