import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, CircleUserRound, Clock3, Loader2, Mail, RefreshCw, Search, ShieldCheck, Users, XCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Membership = {
  platform: string
  organisation: string
  role: string
  active: boolean
}

type GlobalUser = {
  user_id: string
  email: string | null
  display_name: string
  phone: string | null
  created_at: string
  email_confirmed_at: string | null
  last_sign_in_at: string | null
  platforms: string[]
  memberships: Membership[]
}

const formatDate = (value: string | null) => value
  ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : 'Never'

const titleCase = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase())

export default function PlatformGlobalUsers() {
  const navigate = useNavigate()
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [users, setUsers] = useState<GlobalUser[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadUsers = useCallback(async (term = '') => {
    setError('')
    const { data, error: listError } = await supabase.rpc('platform_list_all_users', {
      p_search: term.trim() || null,
    })
    if (listError) throw listError
    setUsers((data || []) as GlobalUser[])
  }, [])

  useEffect(() => {
    let alive = true
    async function init() {
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError || !auth.user) {
        navigate('/platform/login?next=/platform/users', { replace: true })
        return
      }
      const { data: admin, error: adminError } = await supabase
        .from('platform_admins')
        .select('role,active')
        .eq('user_id', auth.user.id)
        .maybeSingle()
      if (!alive) return
      if (adminError || admin?.active !== true || admin.role !== 'super_admin') {
        setAuthorized(false)
        setLoading(false)
        return
      }
      setAuthorized(true)
      try {
        await loadUsers()
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Unable to load the global user directory.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void init()
    return () => { alive = false }
  }, [loadUsers, navigate])

  useEffect(() => {
    if (authorized !== true) return
    const handle = window.setTimeout(() => {
      setRefreshing(true)
      void loadUsers(search).catch(err => setError(err instanceof Error ? err.message : 'Unable to search users.'))
        .finally(() => setRefreshing(false))
    }, 250)
    return () => window.clearTimeout(handle)
  }, [search, authorized, loadUsers])

  const verifiedCount = useMemo(() => users.filter(user => Boolean(user.email_confirmed_at)).length, [users])
  const activeMembershipCount = useMemo(() => users.reduce((count, user) => count + user.memberships.filter(item => item.active).length, 0), [users])
  const platformCount = useMemo(() => new Set(users.flatMap(user => user.platforms)).size, [users])

  async function refresh() {
    setRefreshing(true)
    try { await loadUsers(search) }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to refresh the global user directory.') }
    finally { setRefreshing(false) }
  }

  if (loading && authorized === null) return <main className="grid min-h-screen place-items-center bg-slate-50 text-slate-500"><Loader2 className="animate-spin" /> Loading global user directory…</main>

  if (authorized === false) return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><section className="max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"><ShieldCheck className="mx-auto text-primary-600" size={38}/><h1 className="mt-4 text-xl font-extrabold">Super administrator access required</h1><p className="mt-2 text-sm leading-6 text-slate-500">The global user directory is restricted to the active Grobaltech Super Administrator.</p><Link to="/platform" className="mt-6 inline-flex rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Return to control centre</Link></section></main>

  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
    <div className="mx-auto max-w-7xl">
      <Link to="/platform" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 hover:underline"><ArrowLeft size={16}/> Super Administrator dashboard</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">Global control centre</p><h1 className="mt-2 text-3xl font-extrabold text-dark-900">All Grobaltech users</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">One directory of every Supabase Auth account, including users who have only accessed an individual Grobaltech platform or tenant workspace.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><ShieldCheck size={15}/> Super Admin · Global visibility</span>
      </div>

      {error && <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <section className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><Users size={16}/> Accounts in results</div><p className="mt-3 text-3xl font-extrabold text-slate-900">{users.length}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><CheckCircle2 size={16}/> Email verified</div><p className="mt-3 text-3xl font-extrabold text-slate-900">{verifiedCount}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><ShieldCheck size={16}/> Active memberships</div><p className="mt-3 text-3xl font-extrabold text-slate-900">{activeMembershipCount}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><CircleUserRound size={16}/> Platforms represented</div><p className="mt-3 text-3xl font-extrabold text-slate-900">{platformCount}</p></article>
      </section>

      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-extrabold text-slate-900">Universal user directory</h2><p className="mt-1 text-xs text-slate-500">Search by name, email address or phone number. Platform roles are displayed as memberships, not global privileges.</p></div>
          <button type="button" onClick={() => void refresh()} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{refreshing ? <Loader2 className="animate-spin" size={15}/> : <RefreshCw size={15}/>} Refresh</button>
        </div>
        <label className="relative mt-5 block"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search all Grobaltech users…" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-primary-500"/></label>

        <div className="mt-5 space-y-3">
          {loading || refreshing ? <div className="grid place-items-center rounded-2xl bg-slate-50 p-10 text-sm text-slate-500"><Loader2 className="mb-2 animate-spin" size={22}/>Loading accounts…</div>
          : users.length === 0 ? <div className="rounded-2xl bg-slate-50 p-10 text-center"><CircleUserRound className="mx-auto text-slate-300" size={32}/><p className="mt-2 text-sm font-semibold text-slate-600">No matching accounts</p><p className="mt-1 text-xs text-slate-400">Try another name, email or phone number.</p></div>
          : users.map(user => <article key={user.user_id} className="rounded-2xl border border-slate-100 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-700"><CircleUserRound size={21}/></span>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-extrabold text-slate-900">{user.display_name || user.email || 'Grobaltech User'}</h3>
                  <p className="mt-1 flex items-center gap-1.5 break-all text-xs text-slate-500"><Mail size={13}/>{user.email || 'No email address'}</p>
                  {user.phone && <p className="mt-1 text-xs text-slate-500">{user.phone}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${user.email_confirmed_at ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{user.email_confirmed_at ? <CheckCircle2 size={12}/> : <XCircle size={12}/>} {user.email_confirmed_at ? 'Verified' : 'Unverified'}</span>
                    {user.platforms.length === 0 && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">No platform membership yet</span>}
                    {user.platforms.map(platform => <span key={platform} className="rounded-full bg-primary-50 px-2.5 py-1 text-[10px] font-bold text-primary-700">{platform}</span>)}
                  </div>
                </div>
              </div>
              <div className="grid gap-2 text-right text-[11px] text-slate-500">
                <Link to={`/platform/users/${user.user_id}`} className="inline-flex items-center justify-end gap-1 rounded-lg bg-primary-50 px-3 py-2 text-xs font-bold text-primary-700 hover:bg-primary-100">View account history <span aria-hidden="true">→</span></Link><span>Created {formatDate(user.created_at)}</span>
                <span className="inline-flex items-center justify-end gap-1"><Clock3 size={12}/> Last login {formatDate(user.last_sign_in_at)}</span>
              </div>
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Platform memberships & roles</p>
              {user.memberships.length === 0 ? <p className="text-xs text-slate-400">This account exists in Grobaltech Auth but has not been assigned to a platform workspace.</p>
              : <div className="flex flex-wrap gap-2">{user.memberships.map((membership, index) => <span key={`${membership.platform}-${membership.organisation}-${membership.role}-${index}`} className={`rounded-xl border px-3 py-2 text-xs ${membership.active ? 'border-slate-200 bg-slate-50 text-slate-700' : 'border-amber-100 bg-amber-50 text-amber-800'}`}><strong>{membership.organisation}</strong><span className="mx-1.5 text-slate-300">·</span>{membership.platform}<span className="mx-1.5 text-slate-300">·</span>{titleCase(membership.role)}<span className="ml-2 font-bold">{membership.active ? 'Active' : 'Inactive'}</span></span>)}</div>}
            </div>
          </article>)}
        </div>
      </section>
    </div>
  </main>
}
