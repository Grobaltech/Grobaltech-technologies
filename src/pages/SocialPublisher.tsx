import { ArrowRight, CalendarDays, CheckCircle2, Facebook, Layers3, ShieldCheck, Users2 } from 'lucide-react'
import { Link } from 'react-router-dom'

const capabilities = [
  { icon: CalendarDays, title: 'Plan and organise content', description: 'Prepare drafts and keep your publishing workflow organised in one workspace.' },
  { icon: Facebook, title: 'Connect social channels', description: 'Connect the social accounts you manage, subject to each platform’s permissions and approval requirements.' },
  { icon: Users2, title: 'Work as a team', description: 'Give team members appropriate roles for reviewing and managing content.' },
  { icon: ShieldCheck, title: 'Manage access securely', description: 'Keep each organisation’s workspace, connected accounts and content separate.' },
]

export default function SocialPublisher() {
  return (
    <main className="min-h-screen bg-slate-50">
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.28),transparent_38%),radial-gradient(circle_at_bottom_left,rgba(14,165,233,0.16),transparent_35%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8 lg:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-indigo-200">
              <Layers3 className="h-4 w-4" /> A Grobaltech Technologies feature
            </span>
            <h1 className="mt-7 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">Your social media, managed in one place.</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">Plan, prepare, review and publish content to your connected social channels through one organised workspace built for businesses and teams.</p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link to="/social-publisher/apply" className="inline-flex items-center gap-2 rounded-full bg-primary-500 px-7 py-3.5 font-semibold text-white shadow-lg shadow-primary-500/25 transition hover:bg-primary-600">Apply for access <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/#services" className="inline-flex items-center rounded-full border border-white/20 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10">Explore our services</Link>
            </div>
            <p className="mt-5 text-sm text-slate-400">Access is provided following application review and subscription setup.</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.07] p-5 shadow-2xl backdrop-blur">
            <div className="rounded-2xl bg-white p-6 text-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div><p className="text-sm font-semibold text-slate-500">PUBLISHING WORKSPACE</p><p className="mt-1 text-xl font-bold">Content overview</p></div>
                <span className="rounded-xl bg-indigo-50 p-3 text-indigo-600"><Layers3 className="h-6 w-6" /></span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-4"><p className="text-sm text-slate-500">Drafts</p><p className="mt-2 text-2xl font-bold">Organised</p></div>
                <div className="rounded-xl bg-slate-50 p-4"><p className="text-sm text-slate-500">Channels</p><p className="mt-2 text-2xl font-bold">Connected</p></div>
              </div>
              <div className="mt-5 space-y-3">
                {['Create and review content', 'Manage connected channels', 'Coordinate your team'].map(item => <div key={item} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" /><span className="text-sm font-medium text-slate-700">{item}</span></div>)}
              </div>
              <p className="mt-5 text-xs leading-5 text-slate-400">Illustrative product preview. Publishing availability depends on connected-platform permissions and account approval.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-widest text-primary-600">Built for growing teams</p><h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Everything in one publishing workspace</h2><p className="mt-4 leading-7 text-slate-600">A single place to organise your social media workflow, with workspace access designed around your organisation.</p></div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map(({ icon: Icon, title, description }) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Icon className="h-6 w-6" /></span><h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{description}</p></article>)}
        </div>
        <div className="mt-14 rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200 sm:p-12"><h2 className="text-2xl font-bold text-slate-900">Interested in using Social Media Publisher?</h2><p className="mx-auto mt-3 max-w-2xl text-slate-600">Submit an enquiry to Grobaltech Technologies. Our team will guide you through application review, workspace setup and subscription options.</p><Link to="/social-publisher/apply" className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary-500 px-7 py-3 font-semibold text-white transition hover:bg-primary-600">Apply for access <ArrowRight className="h-4 w-4" /></Link><p className="mt-4 text-sm text-slate-500">Already have a workspace? <Link to="/social-publisher/login" className="font-bold text-primary-600 hover:underline">Sign in</Link></p></div>
      </section>
    </main>
  )
}
