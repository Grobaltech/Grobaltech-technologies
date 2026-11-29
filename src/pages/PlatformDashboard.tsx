import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, ArrowUpRight, Building2, CreditCard, FileText, Headset, LogOut, Users, Wallet } from 'lucide-react'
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
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState<Metrics>(emptyMetrics)
  const [error, setError] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [signingOut, setSigningOut] = useState(false)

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
      setUserEmail(auth.user.email || '')
      const { data: admin, error: adminError } = await supabase
        .from('platform_admins').select('role,active').eq('user_id', auth.user.id).maybeSingle()
      if (!alive) return
      if (adminError || !admin?.active) {
        setAuthorized(false)
        setLoading(false)
        return
      }
      setAuthorized(true)
      setIsSuperAdmin(admin.role === 'super_admin')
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

  async function signOut() {
    setSigningOut(true)
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) {
      setError(signOutError.message)
      setSigningOut(false)
      return
    }
    navigate('/schools/login', { replace: true })
  }

  const cards = [
    { label: 'School tenants', value: metrics.schools, icon: Building2, note: 'Approved school workspaces' },
    { label: 'Pending applications', value: metrics.pendingApplications, icon: Users, note: 'Require review and approval' },
    { label: 'Business enquiries', value: metrics.leads, icon: Activity, note: 'Prospects in the CRM' },
    { label: 'Live subscriptions', value: metrics.subscriptions, icon: CreditCard, note: 'Trial, active or past due' },
    { label: 'Outstanding invoices', value: metrics.invoices, icon: FileText, note: 'Issued, partial or overdue' },
    { label: 'Payment records', value: metrics.payments, icon: Wallet, href: '/platform/billing', note: 'Platform payment ledger' },
    { label: 'Support queue', value: metrics.tickets, icon: Headset, note: 'Tickets awaiting resolution' },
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
          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-slate-700">{isSuperAdmin ? 'Super Administrator' : 'Platform Administrator'}</p>
              <p className="text-[11px] text-slate-400">{userEmail}</p>
            </div>
            <Link to="/" className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Corporate website <ArrowUpRight className="inline" size={15} /></Link>
            <button type="button" onClick={() => void signOut()} disabled={signingOut} className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-100 disabled:opacity-60">
              <LogOut size={16} /> {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
        {isSuperAdmin && <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-[11px] font-extrabold uppercase tracking-[.2em] text-primary-600">Control centre</p><h2 className="mt-1 text-lg font-extrabold text-dark-900">Super Administrator menu</h2><p className="mt-1 text-xs text-slate-500">Global access across the Grobaltech platform and every school tenant.</p></div>
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">Super Admin · Full access</span>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/platform" className="rounded-2xl bg-primary-50 px-4 py-3 text-sm font-bold text-primary-700">Overview</Link>
            <Link to="/platform/schools" className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">Schools & applications</Link>
            <Link to="/schools/register" className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">School onboarding</Link>
            <Link to="/" className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100">Corporate website</Link>
            <Link to="/platform/users" className="rounded-2xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm font-bold text-primary-700 hover:bg-primary-100">User & role management <span className="mt-1 block text-[10px] font-semibold text-primary-600">Manage school leaders and staff</span></Link>
            {[{label:'Platform administrators',to:'/platform/admins'},{label:'Platform staff',to:'/platform/staff'},{label:'Business leads & CRM',to:'/platform/leads'},{label:'Services & products',to:'/platform/services'},{label:'Plans & subscriptions',to:'/platform/plans'},{label:'School subscriptions',to:'/platform/subscriptions'},{label:'Invoices & billing',to:'/platform/invoices'},{label:'Payment transactions',to:'/platform/payments'},{label:'Support tickets',to:'/platform/tickets'},{label:'Audit logs',to:'/platform/audit'},{label:'System settings',to:'/platform/settings'}].map(item => <Link key={item.to} to={item.to} className="rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 transition hover:border-primary-200 hover:bg-primary-50"><span className="font-semibold">{item.label}</span><span className="mt-1 block text-[10px] font-bold uppercase tracking-wider text-primary-600">Open workspace →</span></Link>)}
          </div>
        </section>}
        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map(card => {
            const Icon = card.icon
            return <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Icon size={21} /></span>
                
              </div>
              <p className="mt-5 text-sm font-medium text-slate-500">{card.label}</p>
              <p className="mt-1 text-3xl font-extrabold tabular-nums text-dark-900">{card.value}</p>
              <p className="mt-2 text-xs text-slate-400">{card.note}</p>
            </div>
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
