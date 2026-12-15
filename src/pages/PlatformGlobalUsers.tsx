import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, CircleUserRound, Clock3, Loader2, Mail, RefreshCw, Search, ShieldCheck, Users, XCircle, Smartphone, ExternalLink } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Membership = { platform: string; organisation: string; role: string; active: boolean }
type GlobalUser = {
  user_id: string; email: string | null; display_name: string; phone: string | null
  created_at: string; email_confirmed_at: string | null; phone_confirmed_at: string | null; last_sign_in_at: string | null
  platforms: string[]; memberships: Membership[]
}
const formatDate = (value: string | null) => value
  ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : 'Never'
const titleCase = (value: string) => value.replaceAll('_', ' ').replace(/\\b\\w/g, letter => letter.toUpperCase())

export default function PlatformGlobalUsers() {
  const navigate = useNavigate()
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [users, setUsers] = useState<GlobalUser[]>([])
  const [search, setSearch] = useState('')
  const [platformFilter, setPlatformFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [verificationFilter, setVerificationFilter] = useState('all')
  const [membershipFilter, setMembershipFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [busyUser, setBusyUser] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const loadUsers = useCallback(async (term = '') => {
    setError('')
    const [listResult, verificationResult] = await Promise.all([
      supabase.rpc('platform_list_all_users', { p_search: term.trim() || null }),
      supabase.rpc('platform_list_user_verification_status'),
    ])
    if (listResult.error) throw listResult.error
    if (verificationResult.error) throw verificationResult.error
    const phoneVerification = new Map<string, string | null>((verificationResult.data || []).map((item: { user_id: string; phone_confirmed_at: string | null }) => [item.user_id, item.phone_confirmed_at] as const))
    setUsers((listResult.data || []).map((user: Omit<GlobalUser, 'phone_confirmed_at'>) => ({
      ...user,
      phone_confirmed_at: phoneVerification.get(user.user_id) || null,
    })))
  }, [])

  useEffect(() => {
    let alive = true
    async function init() {
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError || !auth.user) { navigate('/platform/login?next=/platform/users', { replace: true }); return }
      const { data: admin, error: adminError } = await supabase.from('platform_admins').select('role,active').eq('user_id', auth.user.id).maybeSingle()
      if (!alive) return
      if (adminError || admin?.active !== true || admin.role !== 'super_admin') { setAuthorized(false); setLoading(false); return }
      setAuthorized(true)
      try { await loadUsers() }
      catch (err) { if (alive) setError(err instanceof Error ? err.message : 'Unable to load the global user directory.') }
      finally { if (alive) setLoading(false) }
    }
    void init()
    return () => { alive = false }
  }, [loadUsers, navigate])

  useEffect(() => {
    if (authorized !== true) return
    const handle = window.setTimeout(() => {
      setRefreshing(true)
      void loadUsers(search).catch(err => setError(err instanceof Error ? err.message : 'Unable to search users.')).finally(() => setRefreshing(false))
    }, 250)
    return () => window.clearTimeout(handle)
  }, [search, authorized, loadUsers])

  const platformOptions = useMemo(() => [...new Set(users.flatMap(user => user.platforms))].sort(), [users])
  const roleOptions = useMemo(() => [...new Set(users.flatMap(user => user.memberships.map(item => item.role)))].sort(), [users])
  const filteredUsers = useMemo(() => users.filter(user => {
    const platformMatch = platformFilter === 'all' || user.platforms.includes(platformFilter)
    const roleMatch = roleFilter === 'all' || user.memberships.some(item => item.role === roleFilter)
    const membershipMatch = membershipFilter === 'all'
      || (membershipFilter === 'active' && user.memberships.some(item => item.active))
      || (membershipFilter === 'inactive' && user.memberships.some(item => !item.active))
      || (membershipFilter === 'none' && user.memberships.length === 0)
    const verificationMatch = verificationFilter === 'all'
      || (verificationFilter === 'email_verified' && Boolean(user.email_confirmed_at))
      || (verificationFilter === 'email_unverified' && !user.email_confirmed_at)
      || (verificationFilter === 'phone_verified' && Boolean(user.phone_confirmed_at))
      || (verificationFilter === 'phone_unverified' && Boolean(user.phone) && !user.phone_confirmed_at)
    return platformMatch && roleMatch && membershipMatch && verificationMatch
  }), [users, platformFilter, roleFilter, membershipFilter, verificationFilter])
  const verifiedCount = useMemo(() => filteredUsers.filter(user => Boolean(user.email_confirmed_at)).length, [filteredUsers])
  const activeMembershipCount = useMemo(() => filteredUsers.reduce((count, user) => count + user.memberships.filter(item => item.active).length, 0), [filteredUsers])
  const platformCount = useMemo(() => new Set(filteredUsers.flatMap(user => user.platforms)).size, [filteredUsers])

  async function refresh() {
    setRefreshing(true)
    try { await loadUsers(search) }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to refresh the global user directory.') }
    finally { setRefreshing(false) }
  }

  async function resendVerification(user: GlobalUser) {
    if (!user.email || user.email_confirmed_at) return
    setBusyUser(user.user_id); setError(''); setNotice('')
    const { data, error: actionError } = await supabase.functions.invoke('platform-admin-user-management', {
      body: { action: 'resend_verification', user_id: user.user_id },
    })
    if (actionError || data?.error) setError(data?.error || actionError?.message || 'Could not request a verification email.')
    else setNotice(`A new verification email has been requested for ${user.email}.`)
    setBusyUser(null)
  }

  if (loading && authorized === null) return <main className="grid min-h-screen place-items-center bg-slate-50 text-slate-500"><Loader2 className="animate-spin" /> Loading global user directory…</main>
  if (authorized === false) return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><section className="max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"><ShieldCheck className="mx-auto text-primary-600" size={38}/><h1 className="mt-4 text-xl font-extrabold">Super administrator access required</h1><p className="mt-2 text-sm leading-6 text-slate-500">The global user directory is restricted to the active Grobaltech Super Administrator.</p><Link to="/platform" className="mt-6 inline-flex rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Return to control centre</Link></section></main>

  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
    <div className="mx-auto max-w-[1600px]">
      <Link to="/platform" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 hover:underline"><ArrowLeft size={16}/> Super Administrator dashboard</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">Global control centre</p><h1 className="mt-2 text-3xl font-extrabold text-dark-900">User administration</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">A consolidated register of every Grobaltech Auth account, including users who registered through individual platforms and tenant workspaces.</p></div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><ShieldCheck size={15}/> Super Admin · Global access</span>
      </div>
      {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><Users size={16}/> Accounts in results</div><p className="mt-3 text-3xl font-extrabold text-slate-900">{users.length}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><CheckCircle2 size={16}/> Email verified</div><p className="mt-3 text-3xl font-extrabold text-slate-900">{verifiedCount}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><ShieldCheck size={16}/> Active memberships</div><p className="mt-3 text-3xl font-extrabold text-slate-900">{activeMembershipCount}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><CircleUserRound size={16}/> Platforms represented</div><p className="mt-3 text-3xl font-extrabold text-slate-900">{platformCount}</p></article>
      </section>

      <section className="mt-5 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div><h2 className="font-extrabold text-slate-900">All registered users</h2><p className="mt-1 text-xs text-slate-500">User identity, contact, platform role, verification and account management.</p></div>
          <button type="button" onClick={() => void refresh()} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{refreshing ? <Loader2 className="animate-spin" size={15}/> : <RefreshCw size={15}/>} Refresh</button>
        </div>
        <div className="space-y-3 border-b border-slate-100 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative min-w-[240px] flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name, email or contact…" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-primary-500"/></label>
            <span className="text-xs font-semibold text-slate-500">{filteredUsers.length} of {users.length} accounts</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Platform
              <select value={platformFilter} onChange={event => setPlatformFilter(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium normal-case tracking-normal text-slate-800 outline-none focus:border-primary-500">
                <option value="all">All platforms</option>{platformOptions.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Role
              <select value={roleFilter} onChange={event => setRoleFilter(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium normal-case tracking-normal text-slate-800 outline-none focus:border-primary-500">
                <option value="all">All roles</option>{roleOptions.map(option => <option key={option} value={option}>{titleCase(option)}</option>)}
              </select>
            </label>
            <label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Verification
              <select value={verificationFilter} onChange={event => setVerificationFilter(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium normal-case tracking-normal text-slate-800 outline-none focus:border-primary-500">
                <option value="all">All verification statuses</option><option value="email_verified">Email verified</option><option value="email_unverified">Email unverified</option><option value="phone_verified">Phone verified</option><option value="phone_unverified">Phone unverified</option>
              </select>
            </label>
            <label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Membership
              <select value={membershipFilter} onChange={event => setMembershipFilter(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-medium normal-case tracking-normal text-slate-800 outline-none focus:border-primary-500">
                <option value="all">All membership states</option><option value="active">Has active membership</option><option value="inactive">Has inactive membership</option><option value="none">No membership</option>
              </select>
            </label>
          </div>
          {(platformFilter !== 'all' || roleFilter !== 'all' || verificationFilter !== 'all' || membershipFilter !== 'all') && <button type="button" onClick={() => { setPlatformFilter('all'); setRoleFilter('all'); setVerificationFilter('all'); setMembershipFilter('all') }} className="text-xs font-bold text-primary-700 hover:underline">Clear filters</button>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1250px] border-collapse text-left">
            <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              <tr>{['User ID','User','Email address','Contact','Platform','Role / organisation','Verification','Last sign-in','Management'].map(label => <th key={label} className="whitespace-nowrap border-b border-slate-200 px-4 py-4">{label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {loading || refreshing ? <tr><td colSpan={9} className="p-12 text-center text-slate-500"><Loader2 className="mx-auto mb-2 animate-spin" size={22}/>Loading user records…</td></tr>
              : filteredUsers.length === 0 ? <tr><td colSpan={9} className="p-12 text-center text-slate-500">No users match the selected filters.</td></tr>
              : filteredUsers.map(user => <tr key={user.user_id} className="align-top hover:bg-slate-50/70">
                <td className="max-w-[190px] px-4 py-4"><button type="button" title="Copy user ID" onClick={() => void navigator.clipboard?.writeText(user.user_id)} className="break-all text-left font-mono text-[10px] text-slate-500 hover:text-primary-700">{user.user_id}</button></td>
                <td className="min-w-[150px] px-4 py-4"><div className="flex items-center gap-2"><CircleUserRound size={17} className="shrink-0 text-primary-600"/><span className="font-bold text-slate-900">{user.display_name || 'Grobaltech User'}</span></div><p className="mt-1 pl-6 text-[10px] text-slate-400">Joined {formatDate(user.created_at)}</p></td>
                <td className="max-w-[220px] break-all px-4 py-4">{user.email || '—'}</td>
                <td className="whitespace-nowrap px-4 py-4">{user.phone || '—'}</td>
                <td className="max-w-[180px] px-4 py-4"><div className="flex flex-wrap gap-1">{user.platforms.length ? user.platforms.map(platform => <span key={platform} className="rounded-md bg-primary-50 px-2 py-1 text-[10px] font-semibold text-primary-700">{platform}</span>) : <span className="text-slate-400">No platform yet</span>}</div></td>
                <td className="max-w-[230px] px-4 py-4">{user.memberships.length ? <div className="space-y-2">{user.memberships.map((membership,index) => <div key={membership.platform + membership.organisation + membership.role + index}><p className="font-semibold text-slate-800">{titleCase(membership.role)} <span className={membership.active ? 'text-emerald-700' : 'text-amber-700'}>· {membership.active ? 'Active' : 'Inactive'}</span></p><p className="mt-0.5 text-[10px] text-slate-500">{membership.organisation} · {membership.platform}</p></div>)}</div> : <span className="text-slate-400">No assigned role</span>}</td>
                <td className="whitespace-nowrap px-4 py-4"><div className="space-y-2"><span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${user.email_confirmed_at ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{user.email_confirmed_at ? <CheckCircle2 size={12}/> : <XCircle size={12}/>} Email {user.email_confirmed_at ? 'Verified' : 'Unverified'}</span><p className="inline-flex items-center gap-1 text-[10px] text-slate-500"><Smartphone size={12}/> {user.phone ? `Phone ${user.phone_confirmed_at ? 'Verified' : 'Unverified'}` : 'No phone on record'}</p></div></td>
                <td className="whitespace-nowrap px-4 py-4"><span className="inline-flex items-center gap-1 text-[10px] text-slate-500"><Clock3 size={12}/>{formatDate(user.last_sign_in_at)}</span></td>
                <td className="whitespace-nowrap px-4 py-4"><div className="flex flex-col items-start gap-2"><Link to={`/platform/users/${user.user_id}`} className="inline-flex items-center gap-1 rounded-lg bg-primary-50 px-3 py-2 font-bold text-primary-700 hover:bg-primary-100">Manage account <ExternalLink size={12}/></Link>{!user.email_confirmed_at && <button type="button" onClick={() => void resendVerification(user)} disabled={busyUser === user.user_id || !user.email} className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-3 py-2 font-bold text-amber-800 hover:bg-amber-50 disabled:opacity-50">{busyUser === user.user_id ? <Loader2 className="animate-spin" size={12}/> : <Mail size={12}/>} Resend verification</button>}</div></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <p className="border-t border-slate-100 px-5 py-3 text-[10px] leading-5 text-slate-400">Email verification is distinct from phone verification and platform membership approval. Resending an email does not verify the account; the user must complete the verification link.</p>
      </section>
    </div>
  </main>
}
