import { Link } from 'react-router-dom'
import { ArrowRight, ExternalLink, GraduationCap, ShieldCheck } from 'lucide-react'
import FeatureBreadcrumbs from '../components/FeatureBreadcrumbs'
const projects = [
  { slug: 'grobaltech-nursery-primary-school', name: 'Grobaltech Nursery and Primary School', note: 'Demo nursery and primary school' },
  { slug: 'st-gonzaga', name: 'St. Gonzaga School High-school Bushenyi', note: 'Secondary school project · Bushenyi' },
]
export default function SchoolManagementFeature() {
  return (
    <>
      <FeatureBreadcrumbs />
      <main className="min-h-screen bg-[#fbf8f3]">
        <section className="overflow-hidden bg-[#3d3027] text-white">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:px-8 lg:py-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[#ead3b7]"><GraduationCap className="h-4 w-4" /> Education technology</span>
              <h1 className="mt-6 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">School Management System</h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-[#e7d9ca]">Manage school operations through a connected digital platform, with each institution working in its own protected space and maintaining its own website and records.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/features/school-management-system/register/" className="inline-flex items-center gap-2 rounded-full bg-[#d8a978] px-6 py-3 font-bold text-[#35281f] transition hover:bg-[#e8c49e]">Register a school <ArrowRight className="h-4 w-4" /></Link>
                <Link to="/schools/login" className="rounded-full border border-white/25 px-6 py-3 font-semibold text-white transition hover:bg-white/10">School sign in</Link>
              </div>
              <p className="mt-5 flex items-center gap-2 text-sm text-[#d9c8b6]"><ShieldCheck className="h-4 w-4" /> Institution records are isolated by school.</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#e8c49e]">Platform foundation</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {['School applications and approval', 'School-specific websites', 'Learner and guardian records', 'Academic and administrative workspaces'].map(item => <div key={item} className="rounded-2xl border border-white/10 bg-black/10 p-4 text-sm font-medium leading-6 text-white">{item}</div>)}
              </div>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9b7654]">School websites</p><h2 className="mt-3 text-3xl font-bold text-[#392c23]">Explore school projects</h2></div>
            <Link to="/features/school-management-system/register/" className="text-sm font-bold text-[#8a6547] hover:underline">Register your institution →</Link>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {projects.map(project => <a key={project.slug} href={'/school/' + project.slug} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-4 rounded-2xl border border-[#eadfce] bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"><span><span className="block font-bold text-[#392c23] group-hover:text-[#8a6547]">{project.name}</span><span className="mt-1 block text-sm text-[#766453]">{project.note}</span></span><ExternalLink className="h-5 w-5 shrink-0 text-[#a88b6d]" /></a>)}
          </div>
        </section>
      </main>
    </>
  )
}
