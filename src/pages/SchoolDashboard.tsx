import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, Building2, ClipboardList, GraduationCap, LogOut, ShieldCheck, Users, Wallet } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { resolveDashboardDestination } from '../lib/dashboard-routing'

type Membership = { school_id: string; role: string; school: { name: string; status: string } | null }

const roleLabels: Record<string, string> = {
  owner: 'School Owner', admin: 'School Administrator', registrar: 'Registrar',
  bursar: 'Bursar', teacher: 'Teacher', catering: 'Catering', sports: 'Sports',
  staff: 'School Staff',
}

export default function SchoolDashboard() {
  const navigate = useNavigate()
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) { navigate('/schools/login', { replace: true }); return }
      try {
        const destination = await resolveDashboardDestination(auth.user.id)
        if (destination.kind !== 'school') { navigate(destination.path, { replace: true }); return }
        const { data, error: queryError } = await supabase
          .from('school_members')
          .select('school_id,role,schools(name,status)')
          .eq('user_id', auth.user.id)
          .eq('active', true)
        if (queryError) throw queryError
        if (active) setMemberships((data || []).map((item: any) => ({
          school_id: item.school_id,
          role: item.role,
          school: Array.isArray(item.schools) ? item.schools[0] || null : item.schools || null,
        })))
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load your school profile.')
      } finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [navigate])

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/schools/login', { replace: true })
  }

  const roles = [...new Set(memberships.map(item => item.role))]
  const isManager = roles.some(role => role === 'owner' || role === 'admin')
  const modules = [
    { label: 'School profile', description: 'Institution details and setup', icon: Building2, roles: ['owner','admin'] },
    { label: 'Staff & learners', description: 'People, student records and guardians', icon: Users, roles: ['owner','admin','registrar','teacher','staff'] },
    { label: 'Admissions & enrolment', description: 'Applications, classes and enrolments', icon: ClipboardList, roles: ['owner','admin','registrar'] },
    { label: 'Academics', description: 'Academic years, terms, classes and streams', icon: BookOpen, roles: ['owner','admin','registrar','teacher'] },
    { label: 'Finance', description: 'Fees, invoices and school accounts', icon: Wallet, roles: ['owner','admin','bursar'] },
    { label: 'School activities', description: 'Sports and co-curricular programmes', icon: GraduationCap, roles: ['owner','admin','sports','staff'] },
  ]

  if (loading) return <main className="min-h-screen grid place-items-center bg-slate-50 text-slate-500">Loading your school workspace…</main>
  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
    <div className="mx-auto max-w-7xl">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[.2em] text-primary-600">Grobaltech School System</p><h1 className="mt-2 text-3xl font-extrabold text-dark-900">My school workspace</h1><p className="mt-1 text-sm text-slate-500">Your dashboard is assembled from your active school role.</p></div>
        <div className="flex items-center gap-3"><Link to="/" className="text-sm font-semibold text-primary-600">Corporate website</Link><button onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700"><LogOut size={16}/> Sign out</button></div>
      </header>
      {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {memberships.map(membership => <section key={membership.school_id} className="mt-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Institution</p><h2 className="mt-1 text-2xl font-bold text-dark-900">{membership.school?.name || 'Your school'}</h2></div><span className="rounded-full bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-700">{roleLabels[membership.role] || membership.role}</span></div>
        <p className="mt-2 text-sm text-slate-500">School status: {membership.school?.status?.replaceAll('_',' ') || 'Active membership'}</p>
      </section>)}
      {memberships.length === 0 && <section className="mt-8 rounded-2xl bg-white p-8 text-center">No active school membership was found.</section>}
      <section className="mt-8"><div className="flex items-center gap-2"><ShieldCheck className="text-primary-600" size={20}/><h2 className="text-xl font-bold text-dark-900">Your available modules</h2></div><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.filter(module => module.roles.some(role => roles.includes(role))).map(module => { const Icon = module.icon; return <article key={module.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600"><Icon size={21}/></span><h3 className="mt-4 font-bold text-dark-900">{module.label}</h3><p className="mt-1 text-sm text-slate-500">{module.description}</p><p className="mt-3 text-xs font-semibold text-slate-400">Module access follows your assigned role</p></article>})}
      </div></section>
      {isManager && <p className="mt-6 text-xs text-slate-400">As a school owner or administrator, you can manage the institution profile and authorized school operations. Grobaltech platform administration remains separate.</p>}
    </div>
  </main>
}
