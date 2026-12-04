import { ArrowRight, CalendarDays, CheckCircle2, Facebook, Layers3, ShieldCheck, Users2 } from 'lucide-react'
import landing from '../../social-publisher/pages/landing.json'
import platform from '../../social-publisher/platform.json'
import navigation from '../../social-publisher/navigation.json'

const applyPath = navigation.find(item => item.id === 'apply')?.path || '/social-publisher/apply/'
const loginPath = navigation.find(item => item.id === 'login')?.path || '/social-publisher/login/'

const capabilityIcons = {
  calendar: CalendarDays,
  facebook: Facebook,
  users: Users2,
  shield: ShieldCheck,
} as const

export default function SocialPublisher() {
  const { preview, capabilities, call_to_action } = landing

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.28),transparent_38%),radial-gradient(circle_at_bottom_left,rgba(14,165,233,0.16),transparent_35%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8 lg:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-indigo-200">
              <Layers3 className="h-4 w-4" /> {platform.product.provider} · {landing.eyebrow}
            </span>
            <h1 className="mt-7 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">{landing.title}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">{landing.introduction}</p>
            <div className="mt-9 flex flex-wrap gap-4">
              <a href={applyPath} className="inline-flex items-center gap-2 rounded-full bg-primary-500 px-7 py-3.5 font-semibold text-white shadow-lg shadow-primary-500/25 transition hover:bg-primary-600">Apply for access <ArrowRight className="h-4 w-4" /></a>
              <a href="/#services" className="inline-flex items-center rounded-full border border-white/20 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10">Explore our services</a>
            </div>
            <p className="mt-5 text-sm text-slate-400">{landing.access_note}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[0.07] p-5 shadow-2xl backdrop-blur">
            <div className="rounded-2xl bg-white p-6 text-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div><p className="text-sm font-semibold text-slate-500">{preview.label}</p><p className="mt-1 text-xl font-bold">{preview.title}</p></div>
                <span className="rounded-xl bg-indigo-50 p-3 text-indigo-600"><Layers3 className="h-6 w-6" /></span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {preview.metrics.map(metric => <div key={metric.label} className="rounded-xl bg-slate-50 p-4"><p className="text-sm text-slate-500">{metric.label}</p><p className="mt-2 text-2xl font-bold">{metric.value}</p></div>)}
              </div>
              <div className="mt-5 space-y-3">
                {preview.steps.map(item => <div key={item} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" /><span className="text-sm font-medium text-slate-700">{item}</span></div>)}
              </div>
              <p className="mt-5 text-xs leading-5 text-slate-400">{preview.disclaimer}</p>
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-widest text-primary-600">Built for growing teams</p><h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{landing.capabilities_heading}</h2><p className="mt-4 leading-7 text-slate-600">{landing.capabilities_intro}</p></div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map(item => {
            const Icon = capabilityIcons[item.icon as keyof typeof capabilityIcons]
            return <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Icon className="h-6 w-6" /></span><h3 className="mt-5 text-lg font-bold text-slate-900">{item.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p></article>
          })}
        </div>
        <div className="mt-14 rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200 sm:p-12"><h2 className="text-2xl font-bold text-slate-900">{call_to_action.title}</h2><p className="mx-auto mt-3 max-w-2xl text-slate-600">{call_to_action.description}</p><a href="/social-publisher/apply/" className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary-500 px-7 py-3 font-semibold text-white transition hover:bg-primary-600">{call_to_action.button} <ArrowRight className="h-4 w-4" /></a><p className="mt-4 text-sm text-slate-500">{call_to_action.login_prompt} <a href={loginPath} className="font-bold text-primary-600 hover:underline">Sign in</a></p></div>
      </section>
    </main>
  )
}
