import { Link } from 'react-router-dom'
import { Activity, ArrowRight, BedDouble, Building2, CalendarDays, ClipboardList, FlaskConical, HeartPulse, ShieldCheck, Stethoscope } from 'lucide-react'
import FeatureBreadcrumbs from '../components/FeatureBreadcrumbs'

const modules = [
  { icon: ClipboardList, title: 'Patient registration', detail: 'Register patients, create unique patient numbers and maintain contact and medical alert details.', available: true },
  { icon: CalendarDays, title: 'Appointment scheduling', detail: 'Schedule visits, assign departments, check patients in and complete appointments.', available: true },
  { icon: Stethoscope, title: 'Clinical consultations', detail: 'Record outpatient, inpatient, emergency and telehealth encounters, notes, diagnoses and care plans.', available: true },
  { icon: Building2, title: 'Departments & staff', detail: 'Configure departments and grant role-based access to hospital staff accounts.', available: true },
  { icon: BedDouble, title: 'Admissions & wards', detail: 'Manage wards, beds, inpatient admissions, transfers and discharge summaries in the hospital operations workspace.', available: true },
  { icon: Activity, title: 'Nursing station', detail: 'Record nursing observations, maintain care plans and document shift handovers.', available: true },
  { icon: FlaskConical, title: 'Laboratory', detail: 'Manage the test catalogue, clinician orders, specimen accessioning, result entry and laboratory verification.', available: true },
  { icon: Activity, title: 'Pharmacy & inventory', detail: 'Track prescriptions, dispensing, stock and medicine movements.', available: false },
  { icon: HeartPulse, title: 'Billing & reporting', detail: 'Connect services, invoices, payments and operational reports.', available: false },
]

export default function HospitalManagementFeature() {
  return (
    <>
      <FeatureBreadcrumbs />
      <main className="bg-slate-50 text-slate-900">
        <section className="relative overflow-hidden border-b border-slate-200">
          <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-primary-100/60 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:px-8 lg:py-24">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary-600">Grobaltech healthcare</p>
              <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">One connected workspace for modern hospitals.</h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600">A hospital management platform for patient administration, clinical workflows, diagnostics, pharmacy and finance — designed for secure, independent hospital workspaces.</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/features/hospital-management-system/apply" className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-primary-700">Request hospital onboarding <ArrowRight className="h-4 w-4" /></Link>
                <Link to="/features/hospital-management-system/login" className="rounded-full border border-slate-300 px-6 py-3 text-sm font-bold text-primary-700 transition hover:bg-white">Hospital staff sign in</Link>
                <a href="#modules" className="rounded-full border border-slate-300 px-6 py-3 text-sm font-bold text-primary-700 transition hover:bg-white">Explore modules</a>
              </div>
              <div className="mt-8 flex items-center gap-3 text-sm text-slate-600"><ShieldCheck className="h-5 w-5 text-primary-700" /> Hospital-level access controls are a core design requirement.</div>
            </div>
            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-[#392c23]/5 sm:p-8">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div><p className="text-sm font-bold">Hospital workspace</p><p className="mt-1 text-xs text-slate-500">Platform overview</p></div>
                <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-700">Core EMR available</span>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {modules.slice(0,4).map(({icon: Icon,title}) => <div key={title} className="rounded-2xl bg-slate-50 p-4"><Icon className="h-5 w-5 text-primary-700" /><p className="mt-3 text-sm font-bold">{title}</p><p className="mt-1 text-xs text-slate-500">Available in core workspace</p></div>)}
              </div>
              <p className="mt-5 text-xs leading-6 text-slate-500">Secure tenant workspaces are provisioned after Grobaltech approval. This preview contains no real patient records.</p>
            </div>
          </div>
        </section>
        <section id="modules" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.22em] text-primary-600">Platform modules</p><h2 className="mt-3 text-3xl font-bold">Start with the essentials. Expand as your hospital grows.</h2><p className="mt-4 leading-7 text-slate-600">The core workspace now supports patient registration, appointments, clinical encounters, departments, staff access, ward and bed management, inpatient admissions, patient transfers, discharge workflows and nursing observations, care plans and shift handovers, plus a laboratory information system for test orders, specimen tracking and verified results. Radiology, pharmacy, inventory and billing remain in the build-out.</p></div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {modules.map(({icon: Icon,title,detail,available}) => <article key={title} className="rounded-3xl border border-slate-200 bg-white p-6"><div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-700"><Icon className="h-5 w-5" /></span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${available?'bg-emerald-50 text-emerald-700':'bg-stone-100 text-stone-500'}`}>{available?'Available':'Planned'}</span></div><h3 className="mt-5 font-bold">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{detail}</p></article>)}
          </div>
          <div className="mt-12 rounded-3xl bg-dark-900 p-7 text-white sm:flex sm:items-center sm:justify-between sm:p-9"><div><h2 className="text-2xl font-bold">Bring your hospital onto the platform</h2><p className="mt-2 text-sm leading-6 text-white/70">Onboarding will begin with institution verification and administrator setup.</p></div><Link to="/contact" className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-slate-900 sm:mt-0">Contact Grobaltech <ArrowRight className="h-4 w-4" /></Link></div>
        </section>
      </main>
    </>
  )
}
