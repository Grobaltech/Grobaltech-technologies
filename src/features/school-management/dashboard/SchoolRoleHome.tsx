import { Activity, BookOpen, CalendarDays, ClipboardList, GraduationCap, ShieldCheck, Users, Wallet, Globe2, ArrowUpRight, CalendarClock, CheckCircle2, ClipboardCheck } from 'lucide-react'

type Section='students'|'staff'|'academics'|'timetable'|'examinations'|'finance'|'users'|'website'|'themes'|'brand'|'settings'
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
 director_of_studies:'Lead academic planning: build school timetables, allocate teachers, coordinate curriculum delivery and monitor assessments and results.',
 assistant_director_of_studies:'Support academic planning, teaching schedules, assessment and results processing.',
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
 director_of_studies:[{id:'timetable',title:'Create & manage timetables',detail:'Build class and stream schedules, allocate teachers, detect clashes and publish timetables.',icon:CalendarClock},{id:'academics',title:'Curriculum & classes',detail:'Manage subjects, class levels, streams and academic years.',icon:BookOpen},{id:'examinations',title:'Examinations & reports',detail:'Coordinate assessments, monitor missing marks and review learner results.',icon:ClipboardList},{id:'students',title:'Class enrolment',detail:'Review learners and their current class placement.',icon:GraduationCap}],
 assistant_director_of_studies:[{id:'timetable',title:'Timetables & teacher allocation',detail:'Support teaching assignments, schedule preparation and lesson coordination.',icon:CalendarDays},{id:'academics',title:'Curriculum & classes',detail:'Support curriculum and class administration',icon:BookOpen},{id:'examinations',title:'Examinations & reports',detail:'Coordinate assessments and report preparation',icon:ClipboardList},{id:'students',title:'Class enrolment',detail:'Review learner class placement',icon:GraduationCap}],
 bursar:[{id:'finance',title:'Fees & payments',detail:'Manage fee schedules and record collections',icon:Wallet},{id:'students',title:'Learner accounts',detail:'Look up learner records for billing',icon:GraduationCap}],
 assistant_bursar:[{id:'finance',title:'Fees & payments',detail:'Record collections and review payment history',icon:Wallet},{id:'students',title:'Learner accounts',detail:'Look up learner records for billing',icon:GraduationCap}],
 registrar:[{id:'students',title:'Admissions & learner records',detail:'Register learners and maintain personal records',icon:GraduationCap},{id:'academics',title:'Class enrolment',detail:'Place learners into classes and academic terms',icon:BookOpen}],
 secretary:[{id:'students',title:'Learner records',detail:'Find learner details and support school administration',icon:GraduationCap}],
 assistant_secretary:[{id:'students',title:'Learner records',detail:'Support learner records and school administration',icon:GraduationCap}],
 class_teacher:[{id:'timetable',title:'My timetable',detail:'View your teaching assignments and lessons',icon:CalendarDays},{id:'examinations',title:'Class assessments',detail:'Enter marks and prepare learner reports',icon:ClipboardList},{id:'students',title:'My learners',detail:'Review learner records and class enrolment',icon:GraduationCap}],
 subject_teacher:[{id:'timetable',title:'My timetable',detail:'View your allocated classes and lessons',icon:CalendarDays},{id:'examinations',title:'My assessments',detail:'Create and mark assigned assessments',icon:ClipboardList},{id:'students',title:'Learner list',detail:'Review learners in your teaching groups',icon:GraduationCap}],
 general_teacher:[{id:'timetable',title:'My timetable',detail:'View your teaching schedule',icon:CalendarDays},{id:'examinations',title:'Assessment work',detail:'Access academic assessment tools',icon:ClipboardList}],
 teacher:[{id:'timetable',title:'My timetable',detail:'View your teaching schedule',icon:CalendarDays},{id:'examinations',title:'Assessment work',detail:'Access academic assessment tools',icon:ClipboardList}],
 catering:[],sports:[],staff:[]
}
export default function SchoolRoleHome({schoolName,role,roles,metrics,onNavigate}:Props){
 const roleKey=roles.find(x=>groups[x])||role
 const title=labels[roleKey]||labels[role]||'School Staff'
 const cards=groups[roleKey]||groups.staff
 const isDos=roleKey==='director_of_studies'
 const stats=roleKey==='bursar'||roleKey==='assistant_bursar'?[{label:'Learners',value:metrics.students,icon:GraduationCap},{label:'Academic years',value:metrics.academicYears,icon:Activity}]:roleKey==='class_teacher'||roleKey==='subject_teacher'||roleKey==='teacher'||roleKey==='general_teacher'?[{label:'School learners',value:metrics.students,icon:GraduationCap},{label:'Classes',value:metrics.classes,icon:BookOpen}]:[{label:'Learners',value:metrics.students,icon:GraduationCap},{label:'Staff accounts',value:metrics.staff,icon:Users},{label:'Classes',value:metrics.classes,icon:BookOpen},{label:'Academic years',value:metrics.academicYears,icon:Activity}]
 return <div className="space-y-6">
  <section className="relative overflow-hidden rounded-[28px] bg-[var(--school-secondary)] p-6 text-white sm:p-8"><div className="relative z-10 max-w-3xl"><span className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white/75">{isDos?'Academic leadership workspace':title+' workspace'}</span><h2 className="mt-5 text-2xl font-extrabold sm:text-3xl">{isDos?'Your academic control centre': 'Welcome to '+schoolName}</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">{descriptions[roleKey]||descriptions[role]||descriptions.staff}</p></div><div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[42px] border-white/5"/></section>
  {isDos&&<section className="grid gap-4 lg:grid-cols-[1.35fr_.85fr]">
   <button type="button" onClick={()=>onNavigate('timetable')} className="group flex min-h-52 flex-col justify-between rounded-3xl bg-[var(--school-primary)] p-6 text-left text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
    <span className="flex items-center justify-between"><span className="rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider">Primary responsibility</span><CalendarClock size={25}/></span>
    <span><strong className="block text-xl font-extrabold sm:text-2xl">Create school timetables</strong><span className="mt-2 block max-w-xl text-sm leading-6 text-white/85">Set up each class and stream, allocate teachers and subjects, check for clashes, then publish the timetable.</span><span className="mt-4 inline-flex items-center gap-2 text-sm font-extrabold">Open timetable workspace <ArrowUpRight size={16}/></span></span>
   </button>
   <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
    <button type="button" onClick={()=>onNavigate('academics')} className="flex items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-left transition hover:border-[var(--school-primary)]"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--school-primary)]/10 text-[var(--school-primary)]"><BookOpen size={20}/></span><span><strong className="block text-sm">Curriculum & classes</strong><span className="mt-1 block text-xs text-slate-500">Subjects, classes and streams</span></span><ArrowUpRight className="ml-auto shrink-0 text-slate-400" size={16}/></button>
    <button type="button" onClick={()=>onNavigate('examinations')} className="flex items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-left transition hover:border-[var(--school-primary)]"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--school-primary)]/10 text-[var(--school-primary)]"><ClipboardCheck size={20}/></span><span><strong className="block text-sm">Assessments & results</strong><span className="mt-1 block text-xs text-slate-500">Monitor marks and report progress</span></span><ArrowUpRight className="ml-auto shrink-0 text-slate-400" size={16}/></button>
   </div>
  </section>}
  <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">{stats.map(item=>{const Icon=item.icon;return <article key={item.label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-500">{item.label}</span><span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--school-primary)]/10 text-[var(--school-primary)]"><Icon size={19}/></span></div><p className="mt-5 text-3xl font-extrabold">{item.value.toLocaleString()}</p></article>})}</div>
  <section><div className="mb-4"><h3 className="text-lg font-extrabold">Your work areas</h3><p className="mt-1 text-sm text-slate-500">Open the tools assigned to your school role.</p></div>{cards.length?<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(card=>{const Icon=card.icon;return <button key={card.id} onClick={()=>onNavigate(card.id)} className="group rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--school-primary)] hover:shadow-md"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--school-primary)]/10 text-[var(--school-primary)]"><Icon size={21}/></span><h4 className="mt-4 font-extrabold">{card.title}</h4><p className="mt-1 min-h-10 text-sm leading-5 text-slate-500">{card.detail}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--school-primary)]">Open workspace <ArrowUpRight size={14}/></span></button>})}</div>:<div className="rounded-3xl border border-dashed border-slate-300 bg-white p-6"><h4 className="font-bold">Department workspace</h4><p className="mt-2 text-sm leading-6 text-slate-500">Your role-specific tools for duties, schedules and department records will appear here as those school modules are configured. You do not need access to other departments’ records.</p></div>}</section>
 </div>
}
