import { Link } from 'react-router-dom'
import {
  ArrowRight, BookOpen, Bus, CalendarDays, CheckCircle2, ClipboardList,
  GraduationCap, HeartHandshake, Library, LockKeyhole, MessageSquare,
  MonitorSmartphone, Wallet, Users, Sparkles, Globe2, ShieldCheck,
} from 'lucide-react'
import FeatureBreadcrumbs from '../../../components/FeatureBreadcrumbs'

const modules = [
  { icon: Users, title: 'Learner & guardian management', text: 'Maintain learner profiles, admissions, family contacts, enrolment history and class placement.' },
  { icon: BookOpen, title: 'Academics & assessments', text: 'Organise classes, subjects, examinations, marks, competency records and learner reports.' },
  { icon: CalendarDays, title: 'Attendance & timetables', text: 'Track learner and staff attendance, build class timetables and manage school calendars.' },
  { icon: Wallet, title: 'Fees & finance', text: 'Manage fee structures, assessments, payments, balances, receipts and school expenses.' },
  { icon: ClipboardList, title: 'Staff & administration', text: 'Coordinate staff appointments, responsibilities, payroll workflows and school operations.' },
  { icon: Library, title: 'Library & resources', text: 'Keep track of books, copies, loans, reservations, inventory and school assets.' },
  { icon: Bus, title: 'Boarding & transport', text: 'Coordinate boarding houses, room allocations, transport routes, vehicles and learner assignments.' },
  { icon: MessageSquare, title: 'School communication', text: 'Share announcements and important updates with the right school communities.' },
]

const overviewCards = [
  { label: 'Learners', icon: Users },
  { label: 'Academics', icon: BookOpen },
  { label: 'Finance', icon: Wallet },
  { label: 'Communication', icon: MessageSquare },
]

const portals = [
  ['Administrators', 'School leadership and authorised administrators oversee operations and approvals.'],
  ['Teachers', 'Teachers access their assigned classes, subjects, attendance and assessment tools.'],
  ['Non-teaching staff', 'Bursars, librarians, secretaries and other staff work within their assigned duties.'],
  ['Parents & guardians', 'Families follow learner progress, school updates, fees and reports.'],
  ['Students', 'Learners access their own academic information and school resources.'],
]

export default function SchoolManagementFeature() {
  return (
    <>
      <FeatureBreadcrumbs />
      <main className="min-h-screen overflow-hidden bg-white text-slate-800">
        <section className="relative isolate overflow-hidden bg-dark-900 text-white">
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-primary-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:px-8 lg:py-28">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[.18em] text-primary-200"><GraduationCap className="h-4 w-4" /> Grobaltech Education</span>
              <h1 className="mt-7 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">One connected platform for your <span className="text-primary-300">entire school.</span></h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">Bring learners, parents, teachers and school administrators together. Manage academic and administrative work in one secure, school-specific digital workspace.</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/features/school-management-system/register/" className="inline-flex items-center gap-2 rounded-full bg-primary-500 px-6 py-3.5 font-bold text-white shadow-lg shadow-primary-950/20 transition hover:-translate-y-0.5 hover:bg-primary-600">Register your school <ArrowRight className="h-4 w-4" /></Link>
                <Link to="/features/school-management-system/login" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10">School sign in</Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-300">
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary-300" /> School-level data separation</span>
                <span className="inline-flex items-center gap-2"><MonitorSmartphone className="h-4 w-4 text-primary-300" /> Access across devices</span>
              </div>
            </div>
            <div className="relative">
              <div className="rounded-[2rem] border border-white/15 bg-white/[.08] p-4 shadow-2xl backdrop-blur sm:p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div><p className="text-xs font-semibold uppercase tracking-widest text-primary-200">School workspace</p><p className="mt-1 text-lg font-bold">A clearer view of school life</p></div>
                  <span className="rounded-xl bg-primary-400/15 p-3 text-primary-200"><GraduationCap className="h-6 w-6" /></span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {overviewCards.map(({ label, icon: Icon }) => <div key={label} className="rounded-2xl border border-white/10 bg-slate-950/30 p-4"><span className="inline-flex rounded-xl bg-white/10 p-2.5 text-primary-200"><Icon className="h-5 w-5" /></span><p className="mt-3 font-semibold">{label}</p><p className="mt-1 text-xs text-slate-400">Connected school tools</p></div>)}
                </div>
                <div className="mt-3 rounded-2xl border border-primary-300/20 bg-primary-400/10 p-4">
                  <div className="flex items-center gap-3"><LockKeyhole className="h-5 w-5 text-primary-200" /><p className="text-sm font-semibold">A dedicated space for every institution</p></div>
                  <p className="mt-2 text-sm leading-6 text-slate-300">Each school manages its own users, records, settings and public website.</p>
                </div>
              </div>
              <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-2xl border border-white/10 bg-slate-800 px-4 py-3 shadow-xl sm:flex"><span className="rounded-full bg-emerald-400/15 p-2 text-emerald-300"><CheckCircle2 className="h-5 w-5" /></span><span className="text-sm font-semibold">Designed around school workflows</span></div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">A complete school toolkit</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">The tools your school needs, working together</h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">Reduce fragmented records and bring everyday school processes into one organised system.</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {modules.map(({ icon: Icon, title, text }) => <article key={title} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-xl"><span className="inline-flex rounded-2xl bg-primary-50 p-3 text-primary-700 transition group-hover:bg-primary-600 group-hover:text-white"><Icon className="h-6 w-6" /></span><h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></article>)}
          </div>
        </section>

        <section className="bg-slate-50 py-20">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:px-8">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">Connected school community</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">The right workspace for every role</h2>
              <p className="mt-5 leading-7 text-slate-600">Give each member of your school community an appropriate view of the information and tools they need, with permissions based on their role.</p>
              <div className="mt-7 flex items-center gap-3 text-sm font-semibold text-slate-700"><ShieldCheck className="h-5 w-5 text-primary-600" /> Role-based access within each school</div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {portals.map(([title, text]) => <div key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-3"><span className="rounded-xl bg-primary-50 p-2 text-primary-700"><HeartHandshake className="h-5 w-5" /></span><h3 className="font-bold text-slate-900">{title}</h3></div><p className="mt-3 text-sm leading-6 text-slate-600">{text}</p></div>)}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-10 rounded-[2rem] bg-dark-900 p-8 text-white sm:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
            <div><p className="text-xs font-bold uppercase tracking-[.2em] text-primary-200">Your school, your digital presence</p><h2 className="mt-3 max-w-2xl text-3xl font-extrabold sm:text-4xl">More than a management system. A digital home for your school.</h2><p className="mt-4 max-w-2xl leading-7 text-slate-300">Every approved school can have its own public-facing website and school-specific access routes, alongside its private management workspace.</p></div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col"><span className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold"><Globe2 className="h-5 w-5 text-primary-200" /> School website</span><span className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold"><LockKeyhole className="h-5 w-5 text-primary-200" /> Private workspace</span></div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <Sparkles className="mx-auto h-8 w-8 text-primary-600" />
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Ready to bring your school together?</h2>
            <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">Start with a school application. Once reviewed and approved, your institution can be set up with its own secure digital workspace.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3"><Link to="/features/school-management-system/register/" className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-7 py-3.5 font-bold text-white transition hover:bg-primary-700">Apply to register <ArrowRight className="h-4 w-4" /></Link><Link to="/contact" className="rounded-full border border-slate-300 px-7 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-50">Talk to Grobaltech</Link></div>
          </div>
        </section>
      </main>
    </>
  )
}
