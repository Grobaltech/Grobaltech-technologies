import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Hospital, ShieldCheck } from 'lucide-react'
import FeatureBreadcrumbs from '../components/FeatureBreadcrumbs'

export default function HospitalAccess() {
  const [slug, setSlug] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const openWorkspace = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = slug.trim().toLowerCase().replace(/^\/hospital\//, '').replace(/^\/+|\/+$/g, '')
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) {
      setError('Enter the hospital workspace address provided by Grobaltech.')
      return
    }
    navigate(`/hospital/${normalized}`)
  }

  const field = 'mt-2 w-full rounded-xl border border-[#e4d7c8] bg-white px-4 py-3 text-sm text-[#392c23] outline-none focus:border-[#9b7654] focus:ring-2 focus:ring-[#9b7654]/15'

  return <><FeatureBreadcrumbs/><main className="min-h-[70vh] bg-[#fbf8f3] px-4 py-14 sm:px-6"><section className="mx-auto max-w-lg rounded-3xl border border-[#eadfce] bg-white p-7 shadow-sm sm:p-9"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#f7f1e8] text-[#8a6547]"><Hospital size={24}/></span><p className="mt-5 text-xs font-bold uppercase tracking-[.2em] text-[#9b7654]">Grobaltech healthcare</p><h1 className="mt-2 text-3xl font-bold text-[#392c23]">Hospital staff access</h1><p className="mt-3 text-sm leading-7 text-[#766453]">Enter your hospital's Grobaltech workspace address. You will then sign in using the email linked to your staff account.</p><form onSubmit={openWorkspace} className="mt-7"><label className="block text-sm font-semibold text-[#594536]">Hospital workspace address<input required value={slug} onChange={e=>{setSlug(e.target.value);setError('')}} className={field} placeholder="e.g. city-medical-centre"/><span className="mt-1 block text-xs font-normal text-[#988574]">Enter the address name only, not the full website URL.</span></label>{error&&<p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}<button className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#8a6547] px-6 py-3 text-sm font-bold text-white">Continue to workspace <ArrowRight size={16}/></button></form><div className="mt-6 flex gap-2 rounded-xl bg-[#f7f1e8] p-3 text-xs leading-5 text-[#76583e]"><ShieldCheck size={16} className="mt-0.5 shrink-0"/><p>Access is checked against your active hospital staff membership. Knowing a workspace address does not grant access to patient information.</p></div></section></main></>
}
