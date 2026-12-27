import { ArrowRight, BadgeCheck, Building2, GraduationCap, HeartPulse, Share2, ShoppingBag, WalletCards } from 'lucide-react'
import { Link } from 'react-router-dom'

const offerings = [
  { name: 'School Management System', description: 'School administration, academic records, parent and student portals, and a school-branded website.', Icon: GraduationCap, to: '/features/school-management-system/' },
  { name: 'Business Suite', description: 'Connected operations for retail, supermarkets, restaurants and service businesses.', Icon: ShoppingBag, to: '/features/business-suite/' },
  { name: 'Money Lending', description: 'Borrower onboarding, loan workflows, disbursements, collections and portfolio oversight.', Icon: WalletCards, to: '/features/money-lending/' },
  { name: 'Hospital Management System', description: 'A connected workspace for patient administration, clinical services and hospital operations.', Icon: HeartPulse, to: '/features/hospital-management-system/' },
  { name: 'Social Publisher', description: 'Organise your social content and publishing workflow in one workspace.', Icon: Share2, to: '/features/social-publisher/' },
]

export default function Pricing() {
  return (
    <section id="pricing" className="relative overflow-hidden bg-slate-50 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <span className="mb-4 inline-flex rounded-full bg-primary-100 px-4 py-1.5 text-sm font-semibold text-primary-700">Flexible platform pricing</span>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">The right platform. A plan that fits.</h2>
          <p className="mt-4 text-base leading-7 text-slate-600">Explore Grobaltech platforms and request a package shaped around your organisation, users and operational needs.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {offerings.slice(0, 3).map(({ name, description, Icon, to }) => (
            <Link key={name} to={to} className="group rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-700"><Icon className="h-6 w-6" /></span>
              <h3 className="mt-6 text-xl font-bold text-slate-900">{name}</h3>
              <p className="mt-3 min-h-20 text-sm leading-7 text-slate-600">{description}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary-700">Explore platform <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </div>
        <div className="mt-9 flex flex-col items-center justify-between gap-5 rounded-3xl bg-primary-700 px-7 py-8 text-white sm:flex-row sm:px-10">
          <div><p className="text-sm font-semibold text-primary-100">Need a tailored package?</p><h3 className="mt-1 text-2xl font-bold">Let's work out the right price for you.</h3></div>
          <Link to="/pricing" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-primary-700 transition hover:bg-primary-50">View pricing <ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>
  )
}
