import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity, ArrowUpRight, Bell, BookOpen, Building2, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, CreditCard, FileText, FolderKanban, GraduationCap,
  Headset, LayoutDashboard, LogOut, Menu, Search, Settings, ShieldCheck, ClipboardCheck,
  Users, Wallet, X, BriefcaseBusiness, ClipboardList, Globe2, Plus
} from 'lucide-react'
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

const navigation = [
  { heading: 'Workspace', items: [
    { label: 'Dashboard', to: '/platform', icon: LayoutDashboard },
  ]},
  { heading: 'Features', items: [
    { label: 'School Management System', to: '/features/school-management-system', icon: GraduationCap },
    { label: 'School applications & approvals', to: '/platform/approvals?feature=school', icon: ClipboardCheck },
    { label: 'School directory', to: '/platform/schools', icon: Building2 },
    { label: 'Business Suite', to: '/features/business-suite', icon: BriefcaseBusiness },
    { label: 'Business Suite applications & approvals', to: '/platform/approvals?feature=business', icon: ClipboardCheck },
    { label: 'Money Lending', to: '/features/money-lending', icon: Wallet },
    { label: 'Money Lending applications & approvals', to: '/platform/approvals?feature=lending', icon: ClipboardCheck },
    { label: 'Social Publisher', to: '/features/social-publisher', icon: Activity },
    { label: 'Social Publisher applications & approvals', to: '/platform/approvals?feature=social', icon: ClipboardCheck },
    { label: 'Hospital Management System', to: '/features/hospital-management-system', icon: Headset },
    { label: 'Hospital applications & approvals', to: '/platform/approvals?feature=hospital', icon: ClipboardCheck },
  ]},
  { heading: 'People & operations', items: [
    { label: 'User & role management', to: '/platform/users', icon: Users },
    { label: 'Platform administrators', to: '/platform/admins', icon: ShieldCheck },
    { label: 'Platform staff', to: '/platform/staff', icon: BriefcaseBusiness },
    { label: 'Business leads & CRM', to: '/platform/leads', icon: ClipboardList },
    { label: 'Support tickets', to: '/platform/tickets', icon: Headset },
  ]},
  { heading: 'Business', items: [
    { label: 'Services & products', to: '/platform/services', icon: FolderKanban },
    { label: 'Plans & subscriptions', to: '/platform/plans', icon: CreditCard },
    { label: 'School subscriptions', to: '/platform/subscriptions', icon: BookOpen },
    { label: 'Invoices & billing', to: '/platform/invoices', icon: FileText },
    { label: 'Payment transactions', to: '/platform/payments', icon: Wallet },
  ]},
  { heading: 'System', items: [
    { label: 'Audit logs', to: '/platform/audit', icon: Activity },
    { label: 'System settings', to: '/platform/settings', icon: Settings },
  ]},
]

export default function PlatformDashboard() {
  const navigate = useNavigate()
  const location = useLocation()
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState<Metrics>(emptyMetrics)
  const [error, setError] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [collapsed, setCollapsed] = useState(true)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [createSchoolOpen, setCreateSchoolOpen] = useState(false)
  const [creatingSchool, setCreatingSchool] = useState(false)
  const [schoolForm, setSchoolForm] = useState({ name: '', country: 'Uganda', district: '', address: '', contact_phone: '', contact_email: '' })
  const [schoolCreated, setSchoolCreated] = useState<{ name: string; slug: string; url: string } | null>(null)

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

  async function createSchool(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isSuperAdmin || !schoolForm.name.trim()) return
    setCreatingSchool(true)
    setError('')
    setSchoolCreated(null)
    const { data, error: createError } = await supabase.rpc('create_school_tenant', {
      p_school_name: schoolForm.name.trim(),
      p_country: schoolForm.country || 'Uganda',
      p_district: schoolForm.district || null,
      p_address: schoolForm.address || null,
      p_contact_phone: schoolForm.contact_phone || null,
      p_contact_email: schoolForm.contact_email || null,
    })
    if (createError) {
      setError(createError.message)
    } else {
      const created = data as { school_name: string; slug: string; development_path: string }
      setSchoolCreated({
        name: created.school_name,
        slug: created.slug,
        url: window.location.origin + created.development_path,
      })
      setMetrics(current => ({ ...current, schools: current.schools + 1 }))
      setSchoolForm({ name: '', country: 'Uganda', district: '', address: '', contact_phone: '', contact_email: '' })
    }
    setCreatingSchool(false)
  }

  async function signOut() {
    setSigningOut(true)
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) {
      setError(signOutError.message)
      setSigningOut(false)
      return
    }
    navigate('/platform/login', { replace: true })
  }

  const filteredNavigation = useMemo(() => navigation.map(group => ({
    ...group,
    items: group.items.filter(item => item.label.toLowerCase().includes(search.trim().toLowerCase())),
  })).filter(group => group.items.length), [search])

  const cards = [
    { label: 'School tenants', value: metrics.schools, icon: Building2, note: 'Approved school workspaces', tone: 'violet' },
    { label: 'Pending applications', value: metrics.pendingApplications, icon: Users, note: 'Awaiting review and approval', tone: 'blue' },
    { label: 'Live subscriptions', value: metrics.subscriptions, icon: CreditCard, note: 'Trial, active or past due', tone: 'green' },
    { label: 'Outstanding invoices', value: metrics.invoices, icon: FileText, note: 'Issued, partial or overdue', tone: 'amber' },
  ]

  if (loading) return <main className="grid min-h-screen place-items-center bg-[#f7f8fc] text-sm font-medium text-slate-500">Loading Grobaltech administration…</main>

  if (authorized === false) return (
    <main className="min-h-screen bg-slate-50 px-4 py-16">
      <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <Activity className="mx-auto text-primary-600" size={38} />
        <h1 className="mt-4 text-2xl font-extrabold text-dark-900">Grobaltech administration</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">This area is restricted to explicitly provisioned Grobaltech platform administrators. A school owner account cannot grant itself platform access.</p>
        <button onClick={() => navigate('/platform/login')} className="mt-6 rounded-full bg-primary-600 px-6 py-3 font-semibold text-white">Sign in to platform</button>
      </section>
    </main>
  )

  const activeLabel = navigation.flatMap(group => group.items).find(item => item.to === location.pathname)?.label || 'Dashboard'
  const SidebarContent = ({ inMobile = false }: { inMobile?: boolean }) => (
    <div className="flex h-full flex-col">
      <div className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary-600 text-lg font-black text-white shadow-lg shadow-primary-600/20">G</div>
        {(!collapsed || inMobile) && <div className="min-w-0"><p className="truncate text-sm font-extrabold tracking-tight text-slate-900">Grobaltech</p><p className="text-[10px] font-semibold uppercase tracking-[.17em] text-slate-400">Control centre</p></div>}
        {inMobile && <button onClick={() => setMobileMenu(false)} className="ml-auto rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label="Close menu"><X size={19}/></button>}
      </div>
      {(!collapsed || inMobile) && <div className="px-4 pt-5">
        <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a workspace…" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none transition focus:border-primary-300 focus:bg-white"/></div>
      </div>}
      <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {(isSuperAdmin ? filteredNavigation : filteredNavigation.slice(0,1)).map(group => <div key={group.heading}>
          {(!collapsed || inMobile) && <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[.18em] text-slate-400">{group.heading}</p>}
          <div className="space-y-1">{group.items.map(item => {
            const Icon = item.icon
            const active = location.pathname === item.to
            return <Link key={item.to} to={collapsed && !inMobile ? location.pathname : item.to} onClick={event=>{if(collapsed && !inMobile){event.preventDefault();setCollapsed(false);return;}setMobileMenu(false);setSearch('')}} title={collapsed && !inMobile ? item.label : undefined} aria-label={item.label} className={`group flex items-center ${collapsed && !inMobile ? 'justify-center px-2' : 'gap-3 px-3'} rounded-xl py-2.5 text-[13px] transition-all ${active ? 'bg-primary-50 font-bold text-primary-700 shadow-sm shadow-primary-900/5' : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
              <Icon size={18} className={active ? 'shrink-0 text-primary-600' : 'shrink-0 text-slate-400 group-hover:text-slate-600'}/>
              {(!collapsed || inMobile) && <><span className="min-w-0 flex-1 truncate">{item.label}</span>{active && <span className="h-1.5 w-1.5 rounded-full bg-primary-600"/>}</>}
            </Link>
          })}</div>
        </div>)}
      </nav>
      <div className="border-t border-slate-100 p-3">
        <Link to="/" onClick={()=>setMobileMenu(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"><Globe2 size={17}/>{(!collapsed || inMobile) && 'View corporate website'}<ArrowUpRight size={13} className="ml-auto"/></Link>
        <button onClick={()=>void signOut()} disabled={signingOut} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"><LogOut size={17}/>{(!collapsed || inMobile) && (signingOut ? 'Signing out…' : 'Sign out')}</button>
        <button onClick={()=>setCollapsed(value=>!value)} className={`mt-2 hidden w-full items-center ${collapsed ? 'justify-center' : 'gap-3 px-3'} rounded-xl py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-50 hover:text-slate-700 lg:flex`} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand menu' : 'Collapse menu'}>{collapsed ? <ChevronRight size={17}/> : <><ChevronLeft size={17}/><span>Collapse menu</span></>}</button>
      </div>
    </div>
  )

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <div className="flex min-h-screen">
        <aside className={`sticky top-0 hidden h-screen shrink-0 border-r border-slate-100 bg-white transition-[width] duration-300 lg:block ${collapsed ? 'w-[76px]' : 'w-[260px]'}`}>{SidebarContent({})}</aside>
        {mobileMenu && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Close navigation" onClick={()=>setMobileMenu(false)} className="absolute inset-0 bg-slate-950/30"/><aside className="relative z-10 h-full w-[min(86vw,300px)] bg-white shadow-2xl">{SidebarContent({ inMobile: true })}</aside></div>}
        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur-xl sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button onClick={()=>setMobileMenu(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open navigation"><Menu size={20}/></button>
              <div className="min-w-0"><p className="truncate text-[10px] font-bold uppercase tracking-[.17em] text-primary-600">Grobaltech Technologies</p><p className="truncate text-sm font-bold text-slate-800">{activeLabel}</p></div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-400 md:flex"><Search size={15}/><span>Search workspaces</span><kbd className="ml-5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px]">⌘ K</kbd></div>
              <button className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100" aria-label="Notifications"><Bell size={19}/><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary-600"/></button>
              <button className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100" aria-label="Help"><CircleHelp size={19}/></button>
              <div className="relative">
                <button onClick={()=>setProfileOpen(value=>!value)} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2 transition hover:bg-slate-50">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-primary-100 text-xs font-extrabold text-primary-700">{(userEmail[0]||'G').toUpperCase()}</span>
                  <ChevronDown size={14} className="text-slate-400"/>
                </button>
                {profileOpen && <div className="absolute right-0 top-12 z-40 w-64 rounded-2xl border border-slate-100 bg-white p-3 shadow-xl"><p className="px-2 pt-1 text-xs font-bold text-slate-800">{isSuperAdmin ? 'Super Administrator' : 'Platform Administrator'}</p><p className="break-all px-2 pb-3 pt-1 text-[11px] text-slate-400">{userEmail}</p><div className="border-t border-slate-100 pt-2"><button onClick={()=>void signOut()} disabled={signingOut} className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"><LogOut size={15}/>{signingOut ? 'Signing out…' : 'Sign out'}</button></div></div>}
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div><p className="text-xs font-semibold text-slate-400">Welcome back{isSuperAdmin ? ', Super Administrator' : ''} 👋</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[30px]">Dashboard</h1><p className="mt-1 text-sm text-slate-500">A clear view of your platform operations and school network.</p></div>
              {isSuperAdmin && <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700"><ShieldCheck size={14}/> Super Admin · Full access</span>}
            </div>

            {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

            <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map(card=>{const Icon=card.icon;const tones:Record<string,string>={violet:'bg-violet-50 text-violet-600',blue:'bg-blue-50 text-blue-600',green:'bg-emerald-50 text-emerald-600',amber:'bg-amber-50 text-amber-600'};const content=<><span className={`grid h-11 w-11 place-items-center rounded-xl ${tones[card.tone]}`}><Icon size={21}/></span><p className="mt-5 text-xs font-semibold text-slate-500">{card.label}</p><p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums text-slate-900">{card.value.toLocaleString()}</p><p className="mt-2 text-[11px] text-slate-400">{card.note}</p></>;return card.label==='School tenants' ? <Link key={card.label} to="/platform/schools" className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_3px_18px_rgba(15,23,42,.035)] transition hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-500">{content}<p className="mt-3 text-[11px] font-bold text-primary-600">View school directory →</p></Link> : <article key={card.label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_3px_18px_rgba(15,23,42,.035)] transition hover:-translate-y-0.5 hover:shadow-lg">{content}</article>})}
            </div>

            <div className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
              <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_3px_18px_rgba(15,23,42,.035)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-bold text-slate-800">Platform overview</h2><p className="mt-1 text-xs text-slate-400">Live totals from your connected platform records</p></div><span className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-500">Current totals</span></div>
                <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {[{label:'Business enquiries',value:metrics.leads,icon:Activity},{label:'Payment records',value:metrics.payments,icon:Wallet},{label:'Support queue',value:metrics.tickets,icon:Headset}].map(item=>{const Icon=item.icon;return <div key={item.label} className="rounded-xl bg-slate-50/80 p-4"><Icon size={18} className="text-primary-600"/><p className="mt-4 text-2xl font-extrabold tabular-nums text-slate-900">{item.value.toLocaleString()}</p><p className="mt-1 text-[11px] font-medium text-slate-500">{item.label}</p></div>})}
                </div>
                <div className="mt-6 flex items-center gap-2 rounded-xl border border-primary-100 bg-primary-50/60 p-4 text-xs leading-5 text-primary-800"><Activity size={17} className="shrink-0"/><span>Metrics are retrieved from the live Supabase database. Detailed trends will appear as historical reporting data becomes available.</span></div>
              </section>
              <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_3px_18px_rgba(15,23,42,.035)] sm:p-6">
                <div className="flex items-center justify-between"><div><h2 className="text-sm font-bold text-slate-800">Quick access</h2><p className="mt-1 text-xs text-slate-400">Frequently used administration tasks</p></div><ArrowUpRight size={17} className="text-slate-300"/></div>
                <div className="mt-5 space-y-2">
                  {isSuperAdmin && <button onClick={()=>{setSchoolCreated(null);setCreateSchoolOpen(true)}} className="flex w-full items-center gap-3 rounded-xl border border-primary-200 bg-primary-50/60 p-3 text-left transition hover:border-primary-300 hover:bg-primary-50"><span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-600 text-white"><Plus size={18}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-primary-800">Create a school</span><span className="mt-0.5 block text-[10px] text-primary-700/70">Provision a new school tenant and generate its website URL</span></span><ChevronRight size={15} className="text-primary-400"/></button>}
                  <Link to="/platform/schools" className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-primary-200 hover:bg-primary-50/50"><span className="grid h-9 w-9 place-items-center rounded-lg bg-violet-50 text-violet-600"><GraduationCap size={18}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-700">Review school applications</span><span className="mt-0.5 block text-[10px] text-slate-400">Approve and provision school tenants</span></span><ChevronRight size={15} className="text-slate-300"/></Link>
                  <Link to="/platform/users" className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-primary-200 hover:bg-primary-50/50"><span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-50 text-blue-600"><Users size={18}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-700">Manage users & roles</span><span className="mt-0.5 block text-[10px] text-slate-400">Manage platform and school access</span></span><ChevronRight size={15} className="text-slate-300"/></Link>
                  <Link to="/platform/payments" className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-primary-200 hover:bg-primary-50/50"><span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><Wallet size={18}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-700">View payment transactions</span><span className="mt-0.5 block text-[10px] text-slate-400">Inspect the platform payment ledger</span></span><ChevronRight size={15} className="text-slate-300"/></Link>
                  <Link to="/platform/settings" className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-primary-200 hover:bg-primary-50/50"><span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-50 text-amber-600"><Settings size={18}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-700">Platform settings</span><span className="mt-0.5 block text-[10px] text-slate-400">Configure platform operations</span></span><ChevronRight size={15} className="text-slate-300"/></Link>
                </div>
              </section>
            </div>
            {createSchoolOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
              <section role="dialog" aria-modal="true" aria-labelledby="create-school-title" className="my-6 w-full max-w-2xl rounded-3xl border border-white/60 bg-white p-6 shadow-2xl sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-primary-600">School provisioning</p><h2 id="create-school-title" className="mt-2 text-2xl font-extrabold text-slate-900">Create a school</h2><p className="mt-2 text-sm leading-6 text-slate-500">Create a new tenant in the shared Grobaltech database. Its unique website address is generated and saved automatically.</p></div>
                  <button onClick={()=>setCreateSchoolOpen(false)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100" aria-label="Close"><X size={20}/></button>
                </div>
                {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}
                {schoolCreated ? <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                  <p className="text-sm font-extrabold text-emerald-800">School tenant created successfully</p>
                  <p className="mt-1 text-sm text-emerald-700">{schoolCreated.name}</p>
                  <p className="mt-4 text-[10px] font-bold uppercase tracking-wider text-emerald-700">Automatically generated website address</p>
                  <a href={schoolCreated.url} target="_blank" rel="noreferrer" className="mt-1 block break-all text-sm font-bold text-emerald-900 underline underline-offset-2">{schoolCreated.url}</a>
                  <p className="mt-3 text-xs leading-5 text-emerald-800">The address and school identifier are saved in the database. The school is currently in setup status; its public website becomes available after the website is configured and published.</p>
                  <div className="mt-5 flex flex-wrap gap-2"><button onClick={()=>{setSchoolCreated(null);setCreateSchoolOpen(false)}} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white">Done</button><button onClick={()=>setSchoolCreated(null)} className="rounded-xl border border-emerald-300 px-4 py-2.5 text-xs font-bold text-emerald-800">Create another school</button></div>
                </div> : <form onSubmit={e=>void createSchool(e)} className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-bold text-slate-600 sm:col-span-2">School name *
                    <input required autoFocus value={schoolForm.name} onChange={e=>setSchoolForm(current=>({...current,name:e.target.value}))} placeholder="e.g. Green Valley Secondary School" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none transition focus:border-primary-500"/>
                  </label>
                  <label className="block text-xs font-bold text-slate-600">Country
                    <input value={schoolForm.country} onChange={e=>setSchoolForm(current=>({...current,country:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/>
                  </label>
                  <label className="block text-xs font-bold text-slate-600">District / region
                    <input value={schoolForm.district} onChange={e=>setSchoolForm(current=>({...current,district:e.target.value}))} placeholder="e.g. Wakiso" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/>
                  </label>
                  <label className="block text-xs font-bold text-slate-600 sm:col-span-2">Physical address
                    <input value={schoolForm.address} onChange={e=>setSchoolForm(current=>({...current,address:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/>
                  </label>
                  <label className="block text-xs font-bold text-slate-600">Contact phone
                    <input type="tel" value={schoolForm.contact_phone} onChange={e=>setSchoolForm(current=>({...current,contact_phone:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/>
                  </label>
                  <label className="block text-xs font-bold text-slate-600">Contact email
                    <input type="email" value={schoolForm.contact_email} onChange={e=>setSchoolForm(current=>({...current,contact_email:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-normal outline-none focus:border-primary-500"/>
                  </label>
                  <div className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500 sm:col-span-2">The system creates a unique school slug and saves its development route automatically. No URL or slug needs to be typed manually. School website setup and owner access can be completed afterward.</div>
                  <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={()=>setCreateSchoolOpen(false)} className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600">Cancel</button><button disabled={creatingSchool} className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-xs font-bold text-white disabled:opacity-50"><Plus size={15}/>{creatingSchool?'Creating school…':'Create school tenant'}</button></div>
                </form>}
              </section>
            </div>}
            <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-5 text-[10px] text-slate-400"><span>Grobaltech Technologies · Platform administration</span><span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/> Connected workspace</span></footer>
          </div>
        </section>
      </div>
    </main>
  )
}
