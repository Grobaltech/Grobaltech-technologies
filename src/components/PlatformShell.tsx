import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity, Bell, BookOpen, BrainCircuit, BriefcaseBusiness,
  ChevronDown, ClipboardCheck, ClipboardList, CreditCard, FileText, FolderKanban,
  Globe2, GraduationCap, Headset, LayoutDashboard, LogOut, Menu, Search, Settings,
  ShieldCheck, Users, Wallet, X
} from 'lucide-react'
import { supabase } from '../lib/supabase'

const groups = [
  { title: 'Workspace', items: [
    { label: 'Dashboard', to: '/platform', icon: LayoutDashboard },
  ]},
  { title: 'Features', items: [
    { label: 'School Management System', to: '/features/school-management-system', icon: GraduationCap },
    { label: 'School directory', to: '/platform/schools', icon: BookOpen },
    { label: 'School applications & approvals', to: '/platform/applications', icon: ClipboardList },
    { label: 'Social Publisher', to: '/features/social-publisher', icon: Activity },
    { label: 'Social Publisher approvals', to: '/platform/approvals?feature=social', icon: ClipboardCheck },
    { label: 'Money Lending', to: '/features/money-lending', icon: Wallet },
    { label: 'Money Lending approvals', to: '/platform/approvals?feature=lending', icon: ClipboardCheck },
    { label: 'Hospital Management System', to: '/features/hospital-management-system', icon: Headset },
    { label: 'Hospital Management approvals', to: '/platform/approvals?feature=hospital', icon: ClipboardCheck },
    { label: 'Business Suite', to: '/features/business-suite', icon: BriefcaseBusiness },
    { label: 'National School AI', to: '/platform/school-ai-knowledge', icon: BrainCircuit },
    { label: 'School AI feedback', to: '/platform/school-ai-feedback', icon: ClipboardCheck },
  ]},
  { title: 'People & operations', items: [
    { label: 'All Grobaltech users', to: '/platform/users', icon: Users },
    { label: 'Platform administrators', to: '/platform/admins', icon: ShieldCheck },
    { label: 'Platform staff', to: '/platform/staff', icon: BriefcaseBusiness },
    { label: 'Business leads & CRM', to: '/platform/leads', icon: ClipboardList },
    { label: 'Support tickets', to: '/platform/tickets', icon: Headset },
  ]},
  { title: 'Business', items: [
    { label: 'Services & products', to: '/platform/services', icon: FolderKanban },
    { label: 'Plans & subscriptions', to: '/platform/plans', icon: CreditCard },
    { label: 'School subscriptions', to: '/platform/subscriptions', icon: BookOpen },
    { label: 'Invoices & billing', to: '/platform/invoices', icon: FileText },
    { label: 'Payment transactions', to: '/platform/payments', icon: Wallet },
  ]},
  { title: 'System', items: [
    { label: 'Audit logs', to: '/platform/audit', icon: Activity },
    { label: 'System settings', to: '/platform/settings', icon: Settings },
  ]},
]

export default function PlatformShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)
  const [email, setEmail] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    let alive = true
    void (async () => {
      const { data: auth } = await supabase.auth.getUser()
      if (!alive) return
      if (!auth.user) { setAuthorized(false); return }
      setEmail(auth.user.email || '')
      const { data } = await supabase.from('platform_admins').select('active,role').eq('user_id', auth.user.id).maybeSingle()
      if (alive) { setAuthorized(Boolean(data?.active)); setIsSuperAdmin(Boolean(data?.active && data?.role === 'super_admin')) }
    })()
    return () => { alive = false }
  }, [])

  useEffect(() => { setMobileOpen(false) }, [location.pathname])

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/schools/login?next=/platform', { replace: true })
  }

  const page = location.pathname.startsWith('/platform/users/') ? 'User account details' : groups.flatMap(group => group.items).find(item => item.to === location.pathname)?.label
    || (location.pathname.startsWith('/platform/') ? 'Platform workspace' : 'Dashboard')
  const filtered = groups.map(group => ({ ...group, items: group.items.filter(item => item.label.toLowerCase().includes(query.toLowerCase()) && (!['/platform/users','/platform/school-ai-knowledge','/platform/school-ai-feedback'].includes(item.to) || isSuperAdmin)) })).filter(group => group.items.length)

  if (authorized === null) return <main className="grid min-h-screen place-items-center bg-[#f7f8fc] text-sm font-semibold text-slate-500">Verifying platform access…</main>
  if (!authorized) return <main className="grid min-h-screen place-items-center bg-slate-50 p-5"><section className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center"><ShieldCheck className="mx-auto text-primary-600" size={38}/><h1 className="mt-4 text-xl font-extrabold">Platform administrator access required</h1><p className="mt-2 text-sm leading-6 text-slate-500">This workspace is available only to active Grobaltech platform administrators.</p><button onClick={() => navigate('/schools/login?next=/platform')} className="mt-5 rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Sign in</button></section></main>

  const Sidebar = ({ mobile = false }: { mobile?: boolean }) => <div className="flex h-full flex-col bg-white">
    <div className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-5">
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary-600 text-lg font-black text-white">G</span>
      <span className="min-w-0"><b className="block text-sm text-slate-900">Grobaltech</b><small className="text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">Control centre</small></span>
      {mobile && <button onClick={() => setMobileOpen(false)} className="ml-auto rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label="Close menu"><X size={19}/></button>}
    </div>
    <div className="px-4 pt-4"><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a workspace…" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-primary-300"/></div></div>
    <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5">{filtered.map(group=><section key={group.title}><p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[.18em] text-slate-400">{group.title}</p><div className="space-y-1">{group.items.map(item=>{const Icon=item.icon;const active=location.pathname===item.to;return <Link key={item.to} to={item.to} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition ${active?'bg-primary-50 font-bold text-primary-700':'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}><Icon size={17} className={active?'text-primary-600':'text-slate-400'}/><span className="min-w-0 flex-1 truncate">{item.label}</span>{active&&<span className="h-1.5 w-1.5 rounded-full bg-primary-600"/>}</Link>})}</div></section>)}</nav>
    <div className="border-t border-slate-100 p-3"><Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50"><Globe2 size={16}/> View corporate website</Link><button onClick={()=>void signOut()} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50"><LogOut size={16}/> Sign out</button></div>
  </div>

  return <main className="min-h-screen bg-[#f7f8fc] text-slate-900"><div className="flex min-h-screen">
    <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 border-r border-slate-100 lg:block"><Sidebar/></aside>
    {mobileOpen&&<div className="fixed inset-0 z-[70] lg:hidden"><button onClick={()=>setMobileOpen(false)} aria-label="Close menu" className="absolute inset-0 bg-slate-950/40"/><aside className="relative z-10 h-full w-[min(88vw,310px)] shadow-2xl"><Sidebar mobile/></aside></div>}
    <section className="min-w-0 flex-1"><header className="sticky top-0 z-40 flex h-[76px] items-center justify-between border-b border-slate-100 bg-white/95 px-4 backdrop-blur sm:px-7"><div className="flex min-w-0 items-center gap-3"><button onClick={()=>setMobileOpen(true)} aria-label="Open admin menu" className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20}/></button><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.17em] text-primary-600">Grobaltech Technologies</p><p className="truncate text-sm font-bold text-slate-800">{page}</p></div></div><div className="relative flex items-center gap-3"><Bell size={18} className="text-slate-400"/><button onClick={()=>setProfileOpen(v=>!v)} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary-100 text-xs font-extrabold text-primary-700">{(email[0]||'G').toUpperCase()}</span><ChevronDown size={14} className="text-slate-400"/></button>{profileOpen&&<div className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-slate-100 bg-white p-3 shadow-xl"><p className="text-xs font-bold">Platform administrator</p><p className="mt-1 break-all text-[11px] text-slate-400">{email}</p><button onClick={()=>void signOut()} className="mt-3 flex w-full items-center gap-2 border-t border-slate-100 pt-3 text-left text-xs font-bold text-red-600"><LogOut size={14}/> Sign out</button></div>}</div></header><div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9"><Outlet/></div></section>
  </div></main>
}
