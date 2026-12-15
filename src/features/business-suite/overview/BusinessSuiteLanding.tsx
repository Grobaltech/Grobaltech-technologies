import { ArrowRight, Boxes, ChartNoAxesCombined, ShieldCheck, UsersRound } from 'lucide-react'
import FeatureBreadcrumbs from '../../../components/FeatureBreadcrumbs'
import { businessSuiteCategories } from './businessSuiteCategories'

const sharedModules = [
  'Point of Sale',
  'Inventory',
  'Purchases',
  'Sales',
  'Customers',
  'Suppliers',
  'Accounting',
  'Team & Permissions',
  'Reports',
]

export default function BusinessSuiteLanding() {
  return (
    <>
      <FeatureBreadcrumbs />
      <main className="min-h-screen bg-slate-50">
        <section className="relative isolate overflow-hidden bg-dark-900 text-white">
          <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-primary-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:px-8 lg:py-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-primary-200">
                <ChartNoAxesCombined className="h-4 w-4" /> Grobaltech Business Suite
              </span>
              <h1 className="mt-7 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                Run your business with <span className="text-primary-300">one connected system.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
                Bring sales, stock, purchasing, customers and daily operations together. Choose the business category that fits your organisation and grow from one secure workspace.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#business-categories" className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-primary-950/20 transition hover:bg-primary-500">
                  Explore business categories <ArrowRight className="h-4 w-4" />
                </a>
                <a href="#suite-modules" className="inline-flex items-center rounded-xl border border-white/20 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">
                  Explore the modules
                </a>
                <a href="/features/business-suite/apply" className="inline-flex items-center rounded-xl border border-primary-300/40 bg-primary-500/10 px-6 py-3.5 text-sm font-bold text-primary-100 transition hover:bg-primary-500/20">
                  Apply for a workspace <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </div>
              <p className="mt-5 text-xs text-slate-400">Workspace access will follow Grobaltech application review and approval.</p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[.07] p-4 shadow-2xl shadow-slate-950/20 backdrop-blur-sm sm:p-6">
              <div className="rounded-2xl bg-white p-5 text-slate-900 sm:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Business overview</p>
                    <h2 className="mt-1 text-xl font-extrabold">Everything in sync</h2>
                  </div>
                  <span className="rounded-2xl bg-primary-50 p-3 text-primary-700"><Boxes className="h-6 w-6" /></span>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {[
                    ['Sales', 'Orders and receipts'],
                    ['Inventory', 'Stock and movement'],
                    ['Customers', 'Profiles and history'],
                    ['Operations', 'Teams and branches'],
                  ].map(([title, detail]) => (
                    <div key={title} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-sm font-bold">{title}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                  <ShieldCheck className="h-4 w-4 shrink-0" /> Separate, permission-controlled business workspaces
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="business-categories" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-700">Choose your business</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">One suite. Five business types.</h2>
            <p className="mt-4 leading-7 text-slate-600">Each category will have workflows tailored to its daily operations, while sharing the same reliable business foundations.</p>
          </div>
          <div className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {businessSuiteCategories.map(({ key, name, summary, examples, Icon }) => (
              <article key={key} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-xl">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 transition group-hover:bg-primary-600 group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-xl font-bold text-slate-900">{name}</h3>
                <p className="mt-2 min-h-14 text-sm leading-6 text-slate-600">{summary}</p>
                <p className="mt-4 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">{examples}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="suite-modules" className="scroll-mt-24 border-y border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:px-8 lg:py-16">
            <div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-700"><UsersRound className="h-6 w-6" /></span>
              <h2 className="mt-5 text-2xl font-extrabold text-slate-900 sm:text-3xl">Shared tools for the whole business</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">Core modules will be reused across the five categories, with permissions and branch access configured for each organisation.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {sharedModules.map((module) => <span key={module} className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700">{module}</span>)}
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
