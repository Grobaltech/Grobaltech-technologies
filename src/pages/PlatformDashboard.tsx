import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, ArrowUpRight, Building2, CreditCard, FileText, Headset, Users, Wallet } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Metrics = {
  schools: number
  pendingApplications: number
  leads: number
  subscriptions: number
  invoices: number
  payments: number
  tickets: number
}

const emptyMetrics: Metrics = {
  schools: 0, pendingApplications: 0, leads: 0,
  subscriptions: 0, invoices: 0, payments: 0, tickets: 0,
}

export default function PlatformDashboard() {
  const navigate = useNavigate()
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState<Metrics>(emptyMetrics)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      const { data: auth } = await supabase.auth.getUser()
      if (!alive) return
      if (!auth.user) {
        setAuthorized(false)
        setLoading(false)
        return
      }
      const { data: admin, error: adminError } = await supabase
        .from('platform_admins').select('active').eq('user_id', auth.user.id).maybeSingle()
      if (!alive) return
      if (adminError || !admin?.active) {
        setAuthorized(false)
        setLoading(false)
        return
      }
      setAuthorized(true)
      const count = async (table: string, configure?: (query: any) => any) => {
        let query = supabase.from(table).select('*', { count: 'exact', head: true })
        if (configure) query = configure(query)
        const result = await query
        if (result.error) throw result.error
        return result.count || 0
      }
      try {
        const [schools, pendingApplications, leads, subscriptions, invoices, payments, tickets] = await Promise.all([
          count('schools'),
          count('school_applications', q => q.eq('status', 'pending')),
          count('platform_leads'),
          count('platform_subscriptions', q => q.in('status', ['trialing', 'active', 'past_due'])),
          count('platform_invoices', q => q.in('status', ['issued', 'partially_paid', 'overdue'])),
          count('platform_payment_transactions'),
          count('platform_support_tickets', q => q.in('status', ['open', 'in_progress', 'waiting_on_customer'])),
        ])
        if (alive) setMetrics({ schools, pendingApplications, leads, subscriptions, invoices, payments, tickets })
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Unable to load platform metrics.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void load()
    return () => { alive = false }
  }, [])

  const cards = [
    { label: 'School tenants', value: metrics.schools, icon: Building2, href: '/platform/schools', note: 'Approved school workspaces' },
    { label: 'Pending applications', value: metrics.pendingApplications, icon: Users, href: '/platform/schools', note: 'Require review and approval' },
    { label: 'Business enquiries', value: metrics.leads, icon: Activity, href: '/platform/leads', note: 'Prospects in the CRM' },
    { label: 'Live subscriptions', value: metrics.subscriptions, icon: CreditCard, href: '/platform/billing', note: 'Trial, active or past due' },
    { label: 'Outstanding invoices', value: metrics.invoices, icon: FileText, href: '/platform/billing', note: 'Issued, partial or overdue' },
    { label: 'Payment records', value: metrics.payments, icon: Wallet, href: '/platform/billing', note: 'Platform payment ledger' },
    { label: 'Support queue', value: metrics.tickets, icon: Headset, href: '/platform/support', note: 'Tickets awaiting resolution' },
  ]

  if (loading) return <main className="min-h-screen bg-slate-50 p-8 text-center text-slate-500">Loading Grobaltech platform…</main>

  if (authorized === false) return (
    <main className="min-h-screen bg-slate-50 px-4 py-16">
      <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <Activity className="mx-auto text-primary-600" size={38} />
        <h1 className="mt-4 text-2xl font-extrabold text-dark-900">Grobaltech administration</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">This area is restricted to explicitly provisioned Grobaltech platform administrators. A school owner account cannot grant itself platform access.</p>
        <button onClick={() => navigate('/schools/login?next=/platform')} className="mt-6 rounded-full bg-primary-600 px-6 py-3 font-semibold text-white">Sign in to platform</button>
      </section>
    </main>
  )

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-primary-600">Grobaltech Technologies</p>
            <h1 className="mt-2 text-3xl font-extrabold text-dark-900 sm:text-4xl">Platform overview</h1>
            <p className="mt-2 text-sm text-slate-500">Manage the company operations behind the corporate website and school SaaS.</p>
          </div>
          <Link to="/" className="text-sm font-semibold text-primary-600 hover:underline">View corporate website <ArrowUpRight className="inline" size={15} /></Link>
        </div>
        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map(card => {
            const Icon = card.icon
            return <Link key={card.label} to={card.href} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Icon size={21} /></span>
                <ArrowUpRight size={17} className="text-slate-300 transition group-hover:text-primary-600" />
              </div>
              <p className="mt-5 text-sm font-medium text-slate-500">{card.label}</p>
              <p className="mt-1 text-3xl font-extrabold tabular-nums text-dark-900">{card.value}</p>
              <p className="mt-2 text-xs text-slate-400">{card.note}</p>
            </Link>
          })}
        </div>
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-dark-900">Administration shortcuts</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/platform/schools" className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white">Review school applications</Link>
            <Link to="/schools/register" className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700">School application page</Link>
            <Link to="/schools/status" className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700">Applicant status page</Link>
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-400">The dashboard metrics are live database counts. Detailed leads, billing, staff and support workspaces are the next interface layer; the underlying protected tables are now in place.</p>
        </section>
      </div>
    </main>
  )
}
