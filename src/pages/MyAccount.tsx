import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, ClipboardList, Clock3, ExternalLink, FolderGit2, GraduationCap, LogOut, PlusCircle, ShieldCheck, UserRound } from 'lucide-react'
import { supabase } from '../lib/supabase'

type Application = {
  id: string
  feature_key: string
  application_name: string
  status: string
  created_at: string
  provisioning_status?: string | null
  tenant_slug?: string | null
  access_url?: string | null
  github_folder_path?: string | null
  provisioning_error?: string | null
}
type SchoolMembership = { school_id: string; role: string; active: boolean }
type School = { id: string; name: string; slug: string; status: string; school_category?: string | null }

const features = [
  { key: 'school_management', name: 'School Management', path: '/features/school-management-system/register' },
  { key: 'hospital_management', name: 'Hospital Management', path: '/features/hospital-management-system/apply' },
  { key: 'money_lending', name: 'Money Lending', path: '/features/money-lending/register' },
  { key: 'social_publisher', name: 'Social Publisher', path: '/features/social-publisher/apply/' },
]
const roleLabel = (role: string) => role.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase())
const featureLabel = (key: string) => key.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase())

export default function MyAccount() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [applications, setApplications] = useState<Application[]>([])
  const [schools, setSchools] = useState<School[]>([])
  const [schoolRoles, setSchoolRoles] = useState<Record<string, string[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    void (async () => {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (!alive) return
      if (userError || !user) {
        navigate('/account/login?next=/my-account', { replace: true })
        return
      }
      setEmail(user.email || '')
      setName(String(user.user_metadata?.full_name || ''))

      const [applicationResult, membershipResult] = await Promise.all([
        supabase.from('grobaltech_applications')
          .select('id,feature_key,application_name,status,created_at,provisioning_status,tenant_slug,access_url,github_folder_path,provisioning_error')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase.from('school_members')
          .select('school_id,role,active')
          .eq('user_id', user.id)
          .eq('active', true),
      ])
      if (!alive) return

      const loadErrors = [applicationResult.error?.message, membershipResult.error?.message].filter(Boolean)
      if (loadErrors.length) setError(loadErrors.join(' · '))
      setApplications((applicationResult.data || []) as Application[])

      const memberships = (membershipResult.data || []) as SchoolMembership[]
      const rolesBySchool: Record<string, string[]> = {}
      for (const membership of memberships) {
        if (!rolesBySchool[membership.school_id]) rolesBySchool[membership.school_id] = []
        if (!rolesBySchool[membership.school_id].includes(membership.role)) rolesBySchool[membership.school_id].push(membership.role)
      }
      setSchoolRoles(rolesBySchool)

      const schoolIds = Object.keys(rolesBySchool)
      if (schoolIds.length) {
        const { data: schoolRows, error: schoolError } = await supabase.from('schools')
          .select('id,name,slug,status,school_category')
          .in('id', schoolIds)
          .is('deleted_at', null)
          .order('name')
        if (!alive) return
        if (schoolError) setError(current => [current, schoolError.message].filter(Boolean).join(' · '))
        setSchools((schoolRows || []) as School[])
      } else {
        setSchools([])
      }
      if (alive) setLoading(false)
    })()
    return () => { alive = false }
  }, [navigate])

  const activeApplications = useMemo(() => applications.filter(application => application.status === 'approved'), [applications])

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  return (
    <main className="min-h-[75vh] bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[.2em] text-primary-700">My Grobaltech</p>
            <h1 className="mt-2 text-3xl font-black text-slate-950">Your account</h1>
            <p className="mt-2 text-sm text-slate-500">{name ? name + ' · ' : ''}{email}</p>
          </div>
          <button onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600">
            <LogOut size={16}/> Sign out
          </button>
        </div>

        <section className="mt-8 rounded-3xl bg-dark-900 p-6 text-white sm:p-8">
          <div className="flex items-start gap-4">
            <span className="rounded-2xl bg-white/10 p-3 text-primary-200"><ShieldCheck size={25}/></span>
            <div>
              <h2 className="text-xl font-bold">One account. All your Grobaltech services.</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                Your account brings together the schools where you hold an active role and the Grobaltech features you have applied for. Each workspace keeps its own permissions and records. You do not need a platform administrator account to use an approved service.
              </p>
            </div>
          </div>
        </section>

        {error && <p role="alert" className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Some account information could not be loaded: {error}. Refresh the page or contact Grobaltech support if this continues.</p>}

        {loading ? <p className="py-12 text-center text-sm text-slate-500">Loading your schools and services…</p> : (
          <>
            <section className="mt-8">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">My schools</h2>
                  <p className="mt-1 text-sm text-slate-500">Schools where your account has an active appointment or membership.</p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">{schools.length} school{schools.length === 1 ? '' : 's'}</span>
              </div>
              {schools.length ? (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {schools.map(school => {
                    const roles = schoolRoles[school.id] || []
                    const available = school.status === 'active'
                    return (
                      <article key={school.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex items-start gap-3">
                          <span className="rounded-xl bg-blue-50 p-3 text-blue-700"><GraduationCap size={22}/></span>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-slate-900">{school.name}</h3>
                            <p className="mt-1 text-xs text-slate-500">{school.school_category || 'School Management'} · {school.status.replaceAll('_', ' ')}</p>
                            <p className="mt-3 text-xs font-semibold text-slate-600">Your role{roles.length === 1 ? '' : 's'}: {roles.map(roleLabel).join(', ')}</p>
                          </div>
                        </div>
                        {available ? (
                          <Link to={'/school/' + encodeURIComponent(school.slug) + '/login'} className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800">
                            Open school portal <ArrowRight size={14}/>
                          </Link>
                        ) : <p className="mt-4 text-xs text-amber-700">This school's portal is not currently active.</p>}
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <GraduationCap className="mx-auto text-slate-400" size={28}/>
                  <p className="mt-2 font-semibold text-slate-800">No active school assignments found</p>
                  <p className="mt-1 text-sm text-slate-500">School applications and appointments will appear here once linked to this account.</p>
                  <Link to="/features/school-management-system/register" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary-700">Apply for School Management <ArrowRight size={15}/></Link>
                </div>
              )}
            </section>

            <section className="mt-10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">My feature applications</h2>
                  <p className="mt-1 text-sm text-slate-500">Applications submitted by this signed-in account and their latest status.</p>
                </div>
                <span className="rounded-full bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-700">{applications.length} application{applications.length === 1 ? '' : 's'}</span>
              </div>
              {applications.length ? (
                <div className="mt-4 grid gap-3">
                  {applications.map(application => {
                    const approved = application.status === 'approved'
                    const provisioned = application.provisioning_status === 'provisioned'
                    return (
                      <article key={application.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-bold text-slate-900">{application.application_name}</p>
                            <p className="mt-1 text-xs text-slate-500">{featureLabel(application.feature_key)} · Submitted {new Date(application.created_at).toLocaleDateString()}</p>
                          </div>
                          <span className={'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold capitalize ' + (approved ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800')}>
                            <Clock3 size={13}/>{application.status.replaceAll('_', ' ')}
                          </span>
                        </div>
                        {approved && (
                          <div className="mt-4 rounded-xl bg-slate-50 p-4">
                            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-800">
                              <FolderGit2 size={16}/> Workspace setup: <span className="capitalize">{(application.provisioning_status || 'pending').replaceAll('_', ' ')}</span>
                            </div>
                            {application.provisioning_error && <p className="mt-2 text-xs text-rose-700">Setup needs attention: {application.provisioning_error}</p>}
                            {provisioned && application.tenant_slug ? (
                              <Link to={'/tenant/' + encodeURIComponent(application.tenant_slug)} className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-700">
                                Open approved workspace <ArrowRight size={14}/>
                              </Link>
                            ) : <p className="mt-2 text-xs text-slate-500">Your approval is recorded. Grobaltech is preparing the workspace access link.</p>}
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <ClipboardList className="mx-auto text-slate-400" size={28}/>
                  <p className="mt-2 font-semibold text-slate-800">No feature applications linked to this account</p>
                  <p className="mt-1 text-sm text-slate-500">Applications submitted under this email will appear here. Contact Grobaltech if an application was submitted using another account.</p>
                </div>
              )}
            </section>
          </>
        )}

        <section className="mt-10">
          <h2 className="text-xl font-extrabold text-slate-900">Explore and apply</h2>
          <p className="mt-1 text-sm text-slate-500">Choose another service to begin a new application.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(feature => (
              <Link key={feature.key} to={feature.path} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-primary-300 hover:shadow-md">
                <PlusCircle className="text-primary-600"/>
                <h3 className="mt-3 font-bold text-slate-800">{feature.name}</h3>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary-700">Start application <ArrowRight size={14}/></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-primary-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-primary-50 p-3 text-primary-700"><UserRound size={20}/></span>
              <div>
                <h2 className="font-extrabold text-slate-900">My Professional Profile</h2>
                <p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">Create and maintain your universal Grobaltech identity, including your professional title, biography, contact details and profile visibility.</p>
              </div>
            </div>
            <Link to="/my-account/profile" className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-700">Manage profile <ArrowRight size={15}/></Link>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-start gap-3">
            <Building2 className="mt-1 text-primary-600"/>
            <div>
              <h3 className="font-bold text-slate-900">Your own public domain later</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">When your organisation is ready, Grobaltech can verify and connect its public domain to the same tenant. Its account, records, users and configuration remain attached to the same tenant identity.</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
