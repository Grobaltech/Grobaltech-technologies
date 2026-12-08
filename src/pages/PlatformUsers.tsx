import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Building2, CheckCircle2, CircleUserRound, KeyRound, Loader2, Mail, Search, ShieldCheck, UserPlus, UserRoundX } from 'lucide-react'
import { supabase } from '../lib/supabase'

type School = { id: string; name: string; slug: string; status: string }
type Member = { user_id: string; email: string; full_name: string; role: string; active: boolean; created_at: string; email_confirmed_at: string | null }

const roles = [
  { value: 'school_director', label: 'School Director' },
  { value: 'headteacher', label: 'Headteacher' },
  { value: 'deputy_headteacher', label: 'Deputy Headteacher' },
  { value: 'director_of_studies', label: 'Director of Studies' },
  { value: 'assistant_director_of_studies', label: 'Assistant Director of Studies' },
  { value: 'bursar', label: 'Bursar' },
  { value: 'assistant_bursar', label: 'Assistant Bursar' },
  { value: 'secretary', label: 'Secretary' },
  { value: 'assistant_secretary', label: 'Assistant Secretary / Secretarial Assistant' },
  { value: 'librarian', label: 'Librarian' },
  { value: 'assistant_librarian', label: 'Assistant Librarian' },
  { value: 'class_teacher', label: 'Class Teacher' },
  { value: 'subject_teacher', label: 'Subject Teacher' },
  { value: 'general_teacher', label: 'Teacher (General / Assistant Teacher)' },
]

const roleLabel = (value: string) => roles.find(role => role.value === value)?.label || ({
  owner: 'School Director', admin: 'Headteacher', registrar: 'Secretary', teacher: 'Teacher (General / Assistant Teacher)',
  staff: 'School Staff', catering: 'Catering', sports: 'Sports',
  librarian: 'Librarian', assistant_librarian: 'Assistant Librarian',
}[value] || value.replaceAll('_', ' '))

export default function PlatformUsers() {
  const navigate = useNavigate()
  const schoolAdminPage = window.location.pathname === '/schools/users'
  const [authorized, setAuthorized] = useState<boolean | null>(null)
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false)
  const [schools, setSchools] = useState<School[]>([])
  const [schoolId, setSchoolId] = useState('')
  const [members, setMembers] = useState<Member[]>([])
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('headteacher')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busyUser, setBusyUser] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const activeSchool = schools.find(school => school.id === schoolId)
  const filteredMembers = useMemo(() => members.filter(member =>
    [member.email, member.full_name, roleLabel(member.role)].join(' ').toLowerCase().includes(search.toLowerCase())
  ), [members, search])

  async function loadMembers(id: string) {
    if (!id) { setMembers([]); return }
    const { data, error: listError } = await supabase.rpc('platform_list_school_members', { p_school_id: id })
    if (listError) throw listError
    setMembers((data || []) as Member[])
  }

  useEffect(() => {
    let alive = true
    async function init() {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) {
        navigate('/schools/login?next=' + (schoolAdminPage ? '/schools/users' : '/platform/users'), { replace: true })
        return
      }

      const { data: admin, error: adminError } = await supabase.from('platform_admins')
        .select('role,active').eq('user_id', auth.user.id).maybeSingle()
      if (!alive) return
      const platformSuperAdmin = !adminError && admin?.active === true && admin.role === 'super_admin'
      setIsPlatformAdmin(platformSuperAdmin)

      if (!schoolAdminPage && !platformSuperAdmin) {
        setAuthorized(false)
        setLoading(false)
        return
      }

      let list: School[] = []
      if (platformSuperAdmin) {
        const { data, error: schoolError } = await supabase.from('schools')
          .select('id,name,slug,status').is('deleted_at', null).order('name')
        if (schoolError) setError(schoolError.message)
        else list = (data || []) as School[]
      } else if (schoolAdminPage) {
        const { data, error: membershipError } = await supabase.from('school_members')
          .select('school_id,role,schools(id,name,slug,status)')
          .eq('user_id', auth.user.id).eq('active', true)
        if (membershipError) setError(membershipError.message)
        else {
          const allowed = (data || []).filter((item: any) =>
            ['owner', 'school_director', 'admin', 'headteacher'].includes(item.role)
          )
          list = allowed.map((item: any) => Array.isArray(item.schools) ? item.schools[0] : item.schools).filter(Boolean) as School[]
        }
      }

      if (!alive) return
      if (!list.length) {
        setAuthorized(false)
        setLoading(false)
        return
      }
      setAuthorized(true)
      setSchools(list)
      const requested = new URLSearchParams(window.location.search).get('schoolId')
      const initialSchool = list.find(school => school.id === requested) || list[0]
      setSchoolId(initialSchool.id)
      try { await loadMembers(initialSchool.id) }
      catch (err) { setError(err instanceof Error ? err.message : 'Unable to load staff.') }
      if (alive) setLoading(false)
    }
    void init()
    return () => { alive = false }
  }, [navigate, schoolAdminPage])

  async function changeSchool(id: string) {
    setSchoolId(id)
    setError('')
    setNotice('')
    setLoading(true)
    try { await loadMembers(id) }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to load staff.') }
    finally { setLoading(false) }
  }

  async function assignRole(event: FormEvent) {
    event.preventDefault()
    if (!schoolId) return
    setSaving(true); setError(''); setNotice('')
    const { data: result, error: assignError } = await supabase.functions.invoke('invite-school-member', {
      body: { school_id: schoolId, email: email.trim(), role },
    })
    if (assignError) setError(assignError.message)
    else if (result?.error) setError(result.error)
    else {
      setNotice(result?.message || `Access assigned to ${email.trim()} at ${activeSchool?.name || 'the selected school'}.`)
      setEmail('')
      try { await loadMembers(schoolId) }
      catch (err) { setError(err instanceof Error ? err.message : 'Role saved, but the directory could not refresh.') }
    }
    setSaving(false)
  }

  async function resendInvitation(member: Member) {
    setBusyUser(member.user_id); setError(''); setNotice('')
    const { data, error: resendError } = await supabase.functions.invoke('resend-user-invitation', {
      body: { school_id: schoolId, user_id: member.user_id },
    })
    if (resendError) setError(resendError.message)
    else if (data?.error) setError(data.error)
    else setNotice(data?.message || `Verification email requested for ${member.email}.`)
    setBusyUser('')
  }

  async function sendPasswordLink(member: Member) {
    setBusyUser(member.user_id); setError(''); setNotice('')
    const redirectTo = `${window.location.origin}/auth/complete`
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(member.email, { redirectTo })
    if (resetError) setError(resetError.message)
    else setNotice(`A secure password setup/reset link has been sent to ${member.email}. The user will choose and confirm their own password.`)
    setBusyUser('')
  }

  async function toggleMember(member: Member) {
    setBusyUser(member.user_id); setError(''); setNotice('')
    const { error: actionError } = await supabase.rpc('platform_set_school_member_active', {
      p_school_id: schoolId, p_user_id: member.user_id, p_active: !member.active,
    })
    if (actionError) setError(actionError.message)
    else {
      setNotice(`${member.email} access ${member.active ? 'suspended' : 'restored'}.`)
      try { await loadMembers(schoolId) }
      catch (err) { setError(err instanceof Error ? err.message : 'Unable to refresh staff list.') }
    }
    setBusyUser('')
  }

  if (loading && authorized === null) return <main className="grid min-h-screen place-items-center bg-slate-50 text-slate-500"><Loader2 className="animate-spin" /> Loading user management…</main>

  if (authorized === false) return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><section className="max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"><ShieldCheck className="mx-auto text-primary-600" size={38}/><h1 className="mt-4 text-xl font-extrabold">User management access required</h1><p className="mt-2 text-sm leading-6 text-slate-500">Only the Grobaltech Super Administrator or an authorized School Director, Headteacher or school administrator can manage users. School administrators can only access their own school's directory.</p><Link to={schoolAdminPage ? '/schools/dashboard' : '/platform'} className="mt-6 inline-flex rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white">Return to dashboard</Link></section></main>

  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
    <div className="mx-auto max-w-7xl">
      <Link to={schoolAdminPage ? '/schools/dashboard' : '/platform'} className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 hover:underline"><ArrowLeft size={16}/> {schoolAdminPage ? 'School dashboard' : 'Super Administrator dashboard'}</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-extrabold uppercase tracking-[.2em] text-primary-600">{schoolAdminPage ? 'School administration' : 'Global control centre'}</p><h1 className="mt-2 text-3xl font-extrabold text-dark-900">User & role management</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Manage staff accounts, school roles, invitations, email verification and secure password setup/reset links. {schoolAdminPage ? 'Your access is limited to schools where you are an authorized administrator.' : 'Manage memberships across all school tenants.'}</p></div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><ShieldCheck size={15}/> {isPlatformAdmin ? 'Super Admin · Full access' : 'School administrator'}</span>
      </div>

      {error && <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-6 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 size={17}/>{notice}</p>}

      <section className="mt-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-50 text-primary-600"><Building2 size={21}/></span><div><h2 className="font-extrabold text-slate-900">Select school tenant</h2><p className="text-xs text-slate-500">Choose which school's staff directory to manage.</p></div></div>
        <select value={schoolId} onChange={event => void changeSchool(event.target.value)} className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold outline-none focus:border-primary-500 sm:max-w-xl">
          {schools.map(school => <option key={school.id} value={school.id}>{school.name} · {school.slug}</option>)}
        </select>
      </section>

      {activeSchool && <div className="mt-5 grid gap-5 xl:grid-cols-[.85fr_1.15fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-50 text-primary-600"><UserPlus size={21}/></span><div><h2 className="font-extrabold text-slate-900">Assign a role</h2><p className="text-xs text-slate-500">Invite a new colleague or assign an existing account.</p></div></div>
          <form onSubmit={event => void assignRole(event)} className="mt-5 space-y-4">
            <label className="block text-sm font-semibold text-slate-700">Staff email address<input type="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="person@example.com" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-primary-500"/></label>
            <label className="block text-sm font-semibold text-slate-700">School title<select value={role} onChange={event => setRole(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 outline-none focus:border-primary-500">{roles.filter(item => isPlatformAdmin || item.value !== 'school_director').map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <button disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white hover:bg-primary-700 disabled:opacity-50">{saving ? <Loader2 className="animate-spin" size={17}/> : <UserPlus size={17}/>} Assign school access</button>
          </form>
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">New staff receive an email invitation to finish setting up their login. Existing Grobaltech accounts are assigned directly. Unverified accounts can receive a fresh invitation; verified accounts can receive a secure password setup/reset link. Passwords are chosen by the account holder and are never displayed to administrators.</p>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-extrabold text-slate-900">School staff directory</h2><p className="mt-1 text-xs text-slate-500">{members.length} membership{members.length === 1 ? '' : 's'} · {activeSchool.name}</p></div><label className="relative block w-full sm:w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search staff…" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary-500"/></label></div>
          <div className="mt-5 space-y-2">
            {filteredMembers.length === 0 ? <div className="rounded-2xl bg-slate-50 p-8 text-center"><CircleUserRound className="mx-auto text-slate-300" size={30}/><p className="mt-2 text-sm font-semibold text-slate-600">No matching staff members</p><p className="mt-1 text-xs text-slate-400">Add an existing account using the form.</p></div> : filteredMembers.map(member => <article key={member.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 p-3.5">
              <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500"><CircleUserRound size={19}/></span><div className="min-w-0"><p className="truncate text-sm font-bold text-slate-800">{member.full_name || member.email}</p><p className="truncate text-xs text-slate-400">{member.email}</p><div className="mt-1 flex flex-wrap items-center gap-2"><span className="rounded-full bg-primary-50 px-2.5 py-1 text-[10px] font-bold text-primary-700">{roleLabel(member.role)}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${member.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{member.active ? 'Active' : 'Suspended'}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${member.email_confirmed_at ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{member.email_confirmed_at ? 'Email verified' : 'Email pending'}</span></div></div></div>
              <div className="flex flex-wrap items-center gap-2">
                {!member.email_confirmed_at ? <button disabled={busyUser === member.user_id} onClick={() => void resendInvitation(member)} className="inline-flex items-center gap-2 rounded-xl border border-amber-200 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-50 disabled:opacity-50">{busyUser === member.user_id ? <Loader2 className="animate-spin" size={14}/> : <Mail size={14}/>} Resend invitation</button> : <button disabled={busyUser === member.user_id} onClick={() => void sendPasswordLink(member)} className="inline-flex items-center gap-2 rounded-xl border border-primary-200 px-3 py-2 text-xs font-bold text-primary-700 hover:bg-primary-50 disabled:opacity-50">{busyUser === member.user_id ? <Loader2 className="animate-spin" size={14}/> : <KeyRound size={14}/>} Send password link</button>}
                <button disabled={busyUser === member.user_id} onClick={() => void toggleMember(member)} className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-50 ${member.active ? 'border-red-100 text-red-600 hover:bg-red-50' : 'border-emerald-100 text-emerald-700 hover:bg-emerald-50'}`}>{busyUser === member.user_id ? <Loader2 className="animate-spin" size={14}/> : <UserRoundX size={14}/>} {member.active ? 'Suspend' : 'Restore'}</button>
              </div>
            </article>)}
          </div>
        </section>
      </div>}
    </div>
  </main>
}
