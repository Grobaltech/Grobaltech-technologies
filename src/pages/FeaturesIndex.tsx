import { Link } from 'react-router-dom'
import { ArrowUpRight, GraduationCap, Share2, CircleDollarSign, HeartPulse, Store } from 'lucide-react'
import FeatureBreadcrumbs from '../components/FeatureBreadcrumbs'
const features = [
  { title: 'Grobaltech Business Suite', description: 'A connected business management system for retail, supermarkets, restaurants, auto service centres and vehicle dealerships.', to: '/features/business-suite/', Icon: Store },
  { title: 'Money Lending', description: 'A secure workspace for lending institutions to manage borrowers, loan applications, approvals, disbursements and repayments.', to: '/features/money-lending/', Icon: CircleDollarSign },
  { title: 'School Management System', description: 'A connected platform for school registration, school administration and institution websites.', to: '/features/school-management-system/', Icon: GraduationCap },
  { title: 'Social Publisher', description: 'Plan, organise and manage social media publishing for your organisation and team.', to: '/features/social-publisher/', Icon: Share2 },
  { title: 'Hospital Management System', description: 'A connected hospital workspace for patient administration, clinical care, diagnostics, pharmacy and finance.', to: '/features/hospital-management-system/', Icon: HeartPulse },
]
export default function FeaturesIndex() {
  return (
    <>
      <FeatureBreadcrumbs />
      <main className="bg-slate-50">
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary-600">Grobaltech platforms</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">Tools built around the way your organisation works.</h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600">Explore the platforms and services developed by Grobaltech Technologies. Each feature has its own dedicated workspace and clear route.</p>
          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {features.map(({ title, description, to, Icon }) => (
              <Link key={to} to={to} className="group rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-700"><Icon className="h-6 w-6" /></span>
                <h2 className="mt-6 text-xl font-bold text-slate-900">{title}</h2>
                <p className="mt-3 min-h-20 text-sm leading-7 text-slate-600">{description}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-primary-700">Explore feature <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-1 group-hover:-translate-y-1" /></span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  )
}
