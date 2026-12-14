import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Hospital, ShieldCheck, RefreshCw } from 'lucide-react'
import FeatureBreadcrumbs from '../components/FeatureBreadcrumbs'
import { supabase } from '../lib/supabase'

type HospitalMembership = {
  id: string
  role: string
  hospitals: { id: string; name: string; slug: string; status: string } | null
}

export default function HospitalAccess() {
  const [slug, setSlug] = useState('')
  const [error, setError] = useState('')
  const [memberships, setMemberships] = useState<HospitalMembership[]>([])
  const [loading, setLoading] = useState(true)
  const [signedIn, setSignedIn] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const navigate = useNavigate()

  const loadWorkspaces = async (quiet = false) => {
    if (quiet) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser()
      if (authError) throw authError
      if (!auth.user) {
        setSignedIn(false)
        setMemberships([])
        return
      }
      setSignedIn(true)
      const { data, error: membershipError } = await supabase
        .from('hospital_memberships')
        .select('id,role,hospitals(id,name,slug,status)')
        .eq('user_id', auth.user.id)
        .eq('active', true)
        .order('created_at', { ascending: false })
      if (membershipError) throw membershipError
      setMemberships((data || []) as unknown as HospitalMembership[])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Hospital workspaces could not be loaded. Please refresh and try again.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => { void loadWorkspaces() }, [])

  const openWorkspace = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = slug.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^[^/]+\//, '').replace(/^hospital\//, '').replace(/^\/+|\/+$/g, '')
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) {
      setError('Enter the hospital workspace address provided by Grobaltech.')
      return
    }
    navigate(`/hospital/${normalized}`)
  }

  const field = 'mt-2 w-full rounded-xl border border-[#e4d7c8] bg-white px-4 py-3 text-sm text-[#392c23] outline-none focus:border-[#9b7654] focus:ring-2 focus:ring-[#9b7654]/15'

  return <><FeatureBreadcrumbs/><main className="min-h-[70vh] bg-[#fbf8f3] px-4 py-14 sm:px-6"><section className="mx-auto max-w-2xl rounded-3xl border border-[#eadfce] bg-white p-7 shadow-sm sm:p-9"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#f7f1e8] text-[#8a6547]"><Hospital size={24}/></span><p className="mt-5 text-xs font-bold uppercase tracking-[.2em] text-[#9b7654]">Grobaltech healthcare</p><h1 className="mt-2 text-3xl font-bold text-[#392c23]">Hospital staff access</h1><p className="mt-3 text-sm leading-7 text-[#766453]">Choose a hospital workspace already linked to your Grobaltech account, or enter the workspace address supplied by Grobaltech.</p>

    <div className="mt-7 flex items-center justify-between gap-3"><h2 className="font-bold text-[#392c23]">Your hospital workspaces</h2><button type="button" onClick={() => void loadWorkspaces(true)} disabled={loading || refreshing} className="inline-flex items-center gap-2 rounded-full border border-[#eadfce] px-3 py-2 text-xs font-semibold text-[#79583e] disabled:opacity-50"><RefreshCw size={14} className={refreshing ? 'animate-spin' : ''}/> Refresh</button></div>
    {loading ? <p className="mt-4 rounded-xl bg-[#fbf8f3] p-4 text-sm text-[#766453]">Checking your hospital access…</p> : memberships.length > 0 ? <div className="mt-3 space-y-3">{memberships.map(item => item.hospitals && <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#eadfce] bg-[#fffdfa] p-4"><div><p className="font-bold text-[#392c23]">{item.hospitals.name}</p><p className="mt-1 text-xs text-[#988574]">/hospital/{item.hospitals.slug} · {item.role.replaceAll('_',' ')}</p><p className="mt-1 text-[11px] font-semibold uppercase text-emerald-700">{item.hospitals.status}</p></div><button type="button" onClick={() => navigate(`/hospital/${item.hospitals!.slug}`)} className="inline-flex items-center gap-2 rounded-full bg-[#8a6547] px-4 py-2.5 text-xs font-bold text-white">Open workspace <ArrowRight size={14}/></button></article>)}</div> : <div className="mt-3 rounded-xl bg-[#fbf8f3] p-4 text-sm leading-6 text-[#766453]">{signedIn ? <>No active hospital workspace is linked to this account yet. If your application was approved, refresh this page or contact Grobaltech support with your application details.</> : <>Sign in to see the hospital workspaces linked to your account. <Link className="font-bold text-[#8a6547] underline" to="/features/hospital-management-system/login">Sign in</Link>.</>}</div>}

    <div className="mt-7 border-t border-[#eee5da] pt-6"><h2 className="font-bold text-[#392c23]">Open by workspace address</h2><form onSubmit={openWorkspace} className="mt-3"><label className="block text-sm font-semibold text-[#594536]">Hospital workspace address<input required value={slug} onChange={e=>{setSlug(e.target.value);setError('')}} className={field} placeholder="e.g. city-medical-centre"/><span className="mt-1 block text-xs font-normal text-[#988574]">You can enter the workspace name or its full Grobaltech URL.</span></label><button className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#8a6547] px-6 py-3 text-sm font-bold text-white">Continue to workspace <ArrowRight size={16}/></button></form></div>

    <div className="mt-6 flex gap-2 rounded-xl bg-[#f7f1e8] p-3 text-xs leading-5 text-[#76583e]"><ShieldCheck size={16} className="mt-0.5 shrink-0"/><p>Access is checked against your active hospital staff membership. Knowing a workspace address does not grant access to patient information.</p></div>
    {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
  </section></main></>
}
