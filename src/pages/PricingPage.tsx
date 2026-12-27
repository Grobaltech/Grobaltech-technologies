import { ArrowRight, BadgeCheck, CheckCircle2, ChevronRight, GraduationCap, HeartPulse, Share2, ShoppingBag, WalletCards } from 'lucide-react'
import { Link } from 'react-router-dom'
import FeatureBreadcrumbs from '../components/FeatureBreadcrumbs'

const platforms = [
  { name: 'School Management System', category: 'Education', description: 'Bring school administration, academic records, parent communication and your school website together in one connected platform.', Icon: GraduationCap, href: '/features/school-management-system/', points: ['School administration and academic workflows', 'Student, parent and staff portals', 'School website and tenant branding'], action: 'Explore school management' },
  { name: 'Business Suite', category: 'Business operations', description: 'Manage day-to-day business operations with connected tools for retail, supermarkets, restaurants and service businesses.', Icon: ShoppingBag, href: '/features/business-suite/', points: ['Sales, POS and inventory workflows', 'Purchases, suppliers and customers', 'Accounting, reports and team access'], action: 'Explore Business Suite' },
  { name: 'Money Lending', category: 'Financial services', description: 'Coordinate the lending lifecycle, from borrower onboarding and applications to approvals, disbursements and repayments.', Icon: WalletCards, href: '/features/money-lending/', points: ['Borrower and loan management', 'Approval and disbursement workflows', 'Repayment and portfolio oversight'], action: 'Explore Money Lending' },
  { name: 'Hospital Management System', category: 'Healthcare', description: 'Connect patient administration and the operational workflows that support healthcare delivery.', Icon: HeartPulse, href: '/features/hospital-management-system/', points: ['Patient administration', 'Clinical and diagnostic workflows', 'Hospital operations and reporting'], action: 'Explore hospital management' },
  { name: 'Social Publisher', category: 'Digital communication', description: 'Give your organisation a central workspace to plan, organise and manage social media publishing.', Icon: Share2, href: '/features/social-publisher/', points: ['Central content planning', 'Publishing workflow management', 'Team coordination'], action: 'Explore Social Publisher' },
]

const included = [
  'Feature-specific onboarding and configuration',
  'A workspace aligned to your organisation',
  'Centralised platform infrastructure',
  'Support options discussed during consultation',
]

export default function PricingPage() {
  return (
    <>
      <FeatureBreadcrumbs />
      <main className="bg-slate-50">
        <section className="relative isolate overflow-hidden bg-white">
          <div className="pointer-events-none absolute -right-24 -top-28 h-96 w-96 rounded-full bg-primary-100/70 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-sky-100/70 blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-20 lg:pt-24">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-4 py-2 text-xs font-bold uppercase tracking-[.18em] text-primary-700"><BadgeCheck size={15}/> Flexible pricing plans</span>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">Technology that fits the way you work.</h1>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">Choose a Grobaltech platform and let us shape the right package around your organisation, team size and operational requirements.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <a href="#platform-pricing" className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-primary-600/20 transition hover:-translate-y-0.5 hover:bg-primary-700">Explore pricing options <ArrowRight size={17}/></a>
                <Link to="/contact" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-primary-200 hover:text-primary-700">Talk to our team</Link>
              </div>
            </div>
          </div>
        </section>

        <section id="platform-pricing" className="mx-auto max-w-7xl scroll-mt-28 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[.22em] text-primary-600">Our platforms</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Pricing built around your needs</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600">Each platform has different operational requirements. Request a tailored quotation and our team will help identify the right subscription and setup.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {platforms.map(({ name, category, description, Icon, href, points, action }) => (
              <article key={name} className="group relative flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-xl">
                <div className="flex items-start justify-between gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 transition group-hover:bg-primary-600 group-hover:text-white"><Icon size={27}/></span>
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">{category}</span>
                </div>
                <h3 className="mt-6 text-xl font-extrabold text-slate-950">{name}</h3>
                <p className="mt-3 min-h-20 text-sm leading-7 text-slate-600">{description}</p>
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Package includes</p>
                  <ul className="mt-4 space-y-3">
                    {points.map(point => <li key={point} className="flex items-start gap-2.5 text-sm leading-6 text-slate-600"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-primary-600"/>{point}</li>)}
                  </ul>
                </div>
                <div className="mt-auto pt-8">
                  <div className="rounded-2xl bg-slate-50 px-4 py-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pricing</p>
                    <p className="mt-1 text-lg font-extrabold text-slate-900">Request a tailored quote</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">We'll confirm subscription and setup costs for your requirements.</p>
                  </div>
                  <Link to={href} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-700">{action} <ChevronRight size={17}/></Link>
                  <Link to="/contact" className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-primary-200 hover:text-primary-700">Request pricing <ArrowRight size={16}/></Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="grid gap-8 rounded-3xl bg-primary-700 p-8 text-white shadow-xl shadow-primary-900/10 lg:grid-cols-[1fr_1fr] lg:p-12">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-100">A clear way forward</p>
              <h2 className="mt-3 text-3xl font-extrabold">What happens after your enquiry?</h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-primary-100">We learn about your organisation, recommend the appropriate platform package, confirm the costs and guide you through onboarding.</p>
              <Link to="/contact" className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-primary-700 transition hover:bg-primary-50">Request a quotation <ArrowRight size={17}/></Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {['Tell us about your organisation','Choose the platform you need','Receive a clear quotation','Get help with onboarding'].map((item, index) => <div key={item} className="flex gap-3 rounded-2xl border border-white/15 bg-white/10 p-5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-extrabold text-primary-700">{index+1}</span><p className="pt-1 text-sm font-semibold leading-6">{item}</p></div>)}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl"><h2 className="text-2xl font-extrabold text-slate-950">Need a solution for a larger organisation?</h2><p className="mt-3 text-sm leading-7 text-slate-600">Talk to us about multi-branch operations, custom integrations, domain setup, data migration and tailored support arrangements.</p></div>
              <Link to="/contact" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-2 border-primary-600 px-6 py-3 text-sm font-bold text-primary-700 transition hover:bg-primary-50">Contact Grobaltech <ArrowRight size={17}/></Link>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
