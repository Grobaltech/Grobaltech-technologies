import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, Activity, BadgeCheck, BriefcaseBusiness, Building2, CalendarDays,
  CheckCircle2, Clock3, Globe2, Loader2, Mail, MapPin, ShieldAlert,
  ShieldCheck, UserRound, XCircle
} from 'lucide-react'
import { supabase } from '../lib/supabase'

type Membership = { platform: string; organisation: string; role: string; active: boolean }
type Application = {
  id: string; feature_key: string; application_name: string | null; status: string
  created_at: string; updated_at: string; approved_at: string | null; provisioning_status: string | null
}
type ActivityEvent = {
  event_id: string; platform: string; organisation: string; action: string
  entity_type: string | null; entity_id: string | null; actor_user_id: string | null
  actor_name: string; actor_email: string | null; occurred_at: string; summary: string
}
type Account = {
  user_id: string; email: string | null; phone: string | null; display_name: string
  created_at: string; updated_at: string; email_confirmed_at: string | null
  phone_confirmed_at: string | null; last_sign_in_at: string | null; banned_until: string | null
  deleted_at: string | null; is_anonymous: boolean; is_sso_user: boolean; account_status: string
  professional_title: string | null; occupation: string | null; biography: string | null
  avatar_url: string | null; country: string | null; district: string | null; city: string | null
  website_url: string | null; profile_visibility: string | null; onboarding_completed_at: string | null
  profile_created_at: string | null; profile_updated_at: string | null
  auth_providers: { provider: string; created_at: string; last_sign_in_at: string | null }[]
}
type UserDetail = {
  account: Account; platforms: string[]; memberships: Membership[]
  applications: Application[]; activity: ActivityEvent[]; activity_limit: number
}

const formatDate = (value: string | null | undefined) => value
  ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : 'Not recorded'
const titleCase = (value: string | null | undefined) => (value || 'Unknown').replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase())
const statusTone = (status: string) => status === 'active' || status === 'approved' || status === 'complete' || status === 'completed'
  ? 'bg-emerald-50 text-emerald-700'
  : status === 'banned' || status === 'deleted' || status === 'rejected' || status === 'failed'
    ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'

export default function PlatformGlobalUserDetail() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const [detail, setDetail] = useState<UserDetail | null>(null)
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [platformFilter, setPlatformFilter] = useState('All platforms')

  useEffect(() => {
    let alive = true
    async function load() {
      if (!userId) { setError('A user account was not selected.'); setLoading(false); return }
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError || !auth.user) {
        navigate('/platform/login?next=' + encodeURIComponent('/platform/users/' + userId), { replace: true })
        return
      }
      const { data: admin, error: adminError } = await supabase.from('platform_admins')
        .select('role,active').eq('user_id', auth.user.id).maybeSingle()
      if (!alive) return
      if (adminError || admin?.active !== true || admin.role !== 'super_admin') {
        setAuthorized(false); setLoading(false); return
      }
      setAuthorized(true)
      const [detailResult, activityResult] = await Promise.all([
        supabase.rpc('platform_get_user_detail', { p_user_id: userId }),
        supabase.rpc('platform_get_user_activity_extra', { p_user_id: userId }),
      ])
      if (!alive) return
      if (detailResult.error) setError(detailResult.error.message)
      else if (!detailResult.data) setError('This user account could not be found.')
      else if (activityResult.error) setError(activityResult.error.message)
      else {
        const base = detailResult.data as UserDetail
        const additional = (activityResult.data || []) as ActivityEvent[]
        setDetail({
          ...base,
          activity: [...(base.activity || []), ...additional]
            .sort((left, right) => new Date(right.occurred_at).getTime() - new Date(left.occurred_at).getTime())
            .slice(0, 300),
        })
      }
      setLoading(false)
    }
    void load()
    return () => { alive = false }
  }, [navigate, userId])

  const events = useMemo(() => {
    const all = detail?.activity || []
    return platformFilter === 'All platforms' ? all : all.filter(event => event.platform === platformFilter)
  }, [detail, platformFilter])
  const eventPlatforms = useMemo(() => ['All platforms', ...Array.from(new Set(detail?.activity.map(event => event.platform) || []))], [detail])

  if (loading) return <main className="grid min-h-[50vh] place-items-center text-sm font-semibold text-slate-500"><Loader2 className="mb-2 animate-spin" size={24}/>Loading user account…</main>
  if (authorized === false) return <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center"><ShieldCheck className="mx-auto text-primary-600" size={36}/><h1 className="mt-4 text-xl font-extrabold">Super administrator access required</h1><p className="mt-2 text-sm text-slate-500">Only the active Grobaltech Super Administrator can inspect global user account history.</p><Link to="/platform/users" className="mt-5 inline-flex rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Back to users</Link></section>
  if (error || !detail) return <section className="mx-auto max-w-xl rounded-3xl border border-red-200 bg-white p-8 text-center"><ShieldAlert className="mx-auto text-red-500" size={36}/><h1 className="mt-4 text-xl font-extrabold">Unable to load account</h1><p className="mt-2 text-sm text-slate-500">{error || 'The requested account is unavailable.'}</p><Link to="/platform/users" className="mt-5 inline-flex rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Back to users</Link></section>

  const account = detail.account
  return <main className="mx-auto max-w-7xl space-y-5">
    <Link to="/platform/users" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 hover:underline"><ArrowLeft size={16}/> All Grobaltech users</Link>

    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-5 p-5 sm:p-7">
        <div className="flex min-w-0 items-start gap-4">
          {account.avatar_url ? <img src={account.avatar_url} alt="" className="h-16 w-16 rounded-2xl object-cover"/> : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-700"><UserRound size={30}/></span>}
          <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-primary-600">Universal Grobaltech identity</p><h1 className="mt-1 break-words text-2xl font-extrabold text-slate-900">{account.display_name}</h1><p className="mt-1 break-all text-sm text-slate-500">{account.email || 'No email address'}{account.phone ? ' · ' + account.phone : ''}</p><div className="mt-3 flex flex-wrap gap-2"><span className={`rounded-full px-3 py-1 text-[11px] font-bold ${statusTone(account.account_status)}`}>{titleCase(account.account_status)} account</span><span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${account.email_confirmed_at ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{account.email_confirmed_at ? <CheckCircle2 size={12}/> : <XCircle size={12}/>} Email {account.email_confirmed_at ? 'verified' : 'not verified'}</span><span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600">{detail.platforms.length} platform labels</span></div></div>
        </div>
        <div className="grid gap-2 text-xs text-slate-500 sm:text-right"><span className="inline-flex items-center gap-1.5 sm:justify-end"><CalendarDays size={14}/> Created {formatDate(account.created_at)}</span><span className="inline-flex items-center gap-1.5 sm:justify-end"><Clock3 size={14}/> Last sign-in {formatDate(account.last_sign_in_at)}</span><span className="inline-flex items-center gap-1.5 sm:justify-end"><BadgeCheck size={14}/> Auth providers: {account.auth_providers.map(provider => provider.provider).join(', ') || 'None listed'}</span></div>
      </div>
      {account.account_status !== 'active' && <div className="border-t border-red-100 bg-red-50 px-5 py-3 text-xs font-semibold text-red-700">{account.account_status === 'banned' ? 'This account is currently banned until ' + formatDate(account.banned_until) : 'This account has been deleted.'}</div>}
    </section>

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2"><UserRound className="text-primary-600" size={18}/><h2 className="font-extrabold text-slate-900">Account & profile</h2></div>
        <dl className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Professional title</dt><dd className="mt-1 text-sm font-semibold text-slate-700">{account.professional_title || 'Not provided'}</dd></div>
          <div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Occupation</dt><dd className="mt-1 text-sm font-semibold text-slate-700">{account.occupation || 'Not provided'}</dd></div>
          <div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Phone verification</dt><dd className="mt-1 text-sm font-semibold text-slate-700">{account.phone_confirmed_at ? 'Verified' : 'Not verified'}</dd></div>
          <div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Profile visibility</dt><dd className="mt-1 text-sm font-semibold text-slate-700">{titleCase(account.profile_visibility)}</dd></div>
          <div className="sm:col-span-2"><dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400"><MapPin size={12}/> Location</dt><dd className="mt-1 text-sm font-semibold text-slate-700">{[account.city, account.district, account.country].filter(Boolean).join(', ') || 'Not provided'}</dd></div>
          {account.website_url && <div className="sm:col-span-2"><dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400"><Globe2 size={12}/> Website</dt><dd className="mt-1 break-all text-sm font-semibold text-primary-600">{account.website_url}</dd></div>}
          <div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Onboarding</dt><dd className="mt-1 text-sm font-semibold text-slate-700">{formatDate(account.onboarding_completed_at)}</dd></div>
          <div><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Profile last updated</dt><dd className="mt-1 text-sm font-semibold text-slate-700">{formatDate(account.profile_updated_at)}</dd></div>
        </dl>
        {account.biography && <div className="mt-4 border-t border-slate-100 pt-4"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Biography</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{account.biography}</p></div>}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2"><Building2 className="text-primary-600" size={18}/><h2 className="font-extrabold text-slate-900">Platform memberships</h2></div>
        <div className="mt-4 space-y-3">
          {detail.memberships.length === 0 ? <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">No platform memberships are currently assigned to this account.</p>
          : detail.memberships.map((membership,index) => <article key={membership.platform + membership.organisation + membership.role + index} className="rounded-2xl border border-slate-100 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-sm font-extrabold text-slate-800">{membership.organisation}</p><p className="mt-1 text-xs text-slate-500">{membership.platform} · {titleCase(membership.role)}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${membership.active ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{membership.active ? 'Active' : 'Inactive'}</span></div></article>)}
        </div>
      </section>
    </div>

    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><BriefcaseBusiness className="text-primary-600" size={18}/><h2 className="font-extrabold text-slate-900">Feature applications</h2></div><p className="mt-1 text-xs text-slate-500">Applications and provisioning status associated with this universal account.</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">{detail.applications.length} applications</span></div>
      {detail.applications.length === 0 ? <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">No feature applications found.</p> : <div className="mt-4 grid gap-3 md:grid-cols-2">{detail.applications.map(application => <article key={application.id} className="rounded-2xl border border-slate-100 p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-sm font-extrabold text-slate-800">{application.application_name || titleCase(application.feature_key)}</p><p className="mt-1 text-xs text-slate-500">{titleCase(application.feature_key)}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusTone(application.status)}`}>{titleCase(application.status)}</span></div><p className="mt-3 text-[11px] text-slate-500">Applied {formatDate(application.created_at)} · Provisioning: {titleCase(application.provisioning_status)}</p>{application.approved_at && <p className="mt-1 text-[11px] text-slate-500">Approved {formatDate(application.approved_at)}</p>}</article>)}</div>}
    </section>

    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><Activity className="text-primary-600" size={18}/><h2 className="font-extrabold text-slate-900">Cross-platform activity history</h2></div><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">Actions recorded across Grobaltech administration, schools, lending, hospitals and Social Publisher. The latest {detail.activity_limit} events are shown.</p></div><select value={platformFilter} onChange={event => setPlatformFilter(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-primary-500">{eventPlatforms.map(platform => <option key={platform}>{platform}</option>)}</select></div>
      {detail.activity.length === 0 ? <div className="mt-5 rounded-2xl bg-slate-50 p-8 text-center"><Activity className="mx-auto text-slate-300" size={28}/><p className="mt-2 text-sm font-semibold text-slate-600">No recorded platform actions yet</p><p className="mt-1 text-xs text-slate-400">Account creation and last sign-in information remain available above.</p></div>
      : events.length === 0 ? <p className="mt-5 rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">No activity recorded for this platform.</p>
      : <div className="mt-5 space-y-3">{events.map(event => <article key={event.event_id} className="relative rounded-2xl border border-slate-100 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-primary-50 px-2.5 py-1 text-[10px] font-bold text-primary-700">{event.platform}</span><span className="text-[11px] font-semibold text-slate-500">{event.organisation}</span></div><p className="mt-2 text-sm font-bold text-slate-800">{event.summary}</p><p className="mt-1 text-xs text-slate-500">{titleCase(event.action)}{event.entity_type ? ' · ' + titleCase(event.entity_type) : ''}</p><p className="mt-2 text-[11px] text-slate-400">Actor: {event.actor_name}{event.actor_email ? ' · ' + event.actor_email : ''}</p></div><time className="shrink-0 text-[11px] text-slate-500">{formatDate(event.occurred_at)}</time></div></article>)}</div>}
      <p className="mt-4 text-[10px] leading-5 text-slate-400">Privacy note: hospital events are intentionally summarized. Patient names, diagnoses, clinical notes, medical-record contents and claim details are not included in this administrator timeline. Sign-in history reflects the latest timestamp available from Supabase Auth, not a complete historical IP/device log.</p>
    </section>
  </main>
}
