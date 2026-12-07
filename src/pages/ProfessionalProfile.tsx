import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Globe2, LoaderCircle, LockKeyhole, Save, ShieldCheck, UserRound } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ProfessionalProfileSections from './ProfessionalProfileSections'

type ProfileForm = {
  display_name: string
  professional_title: string
  occupation: string
  biography: string
  avatar_url: string
  phone: string
  country: string
  district: string
  city: string
  website_url: string
  profile_visibility: 'private' | 'grobaltech_members' | 'public'
  public_slug: string
  onboarding_completed_at: string | null
}

const emptyProfile: ProfileForm = {
  display_name: '',
  professional_title: '',
  occupation: '',
  biography: '',
  avatar_url: '',
  phone: '',
  country: '',
  district: '',
  city: '',
  website_url: '',
  profile_visibility: 'private',
  public_slug: '',
  onboarding_completed_at: null,
}

const requiredFields: (keyof ProfileForm)[] = ['display_name', 'professional_title', 'biography', 'country', 'city']

export default function ProfessionalProfile() {
  const navigate = useNavigate()
  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')
  const [profile, setProfile] = useState<ProfileForm>(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!active) return
      if (!user) {
        navigate('/account/login?next=/my-account/profile', { replace: true })
        return
      }
      setUserId(user.id)
      setEmail(user.email || '')
      const { data, error: loadError } = await supabase
        .from('grobaltech_user_profiles')
        .select('display_name,professional_title,occupation,biography,avatar_url,phone,country,district,city,website_url,profile_visibility,public_slug,onboarding_completed_at')
        .eq('user_id', user.id)
        .maybeSingle()
      if (!active) return
      if (loadError) {
        setError(loadError.message)
      } else {
        setProfile({
          ...emptyProfile,
          ...(data || {}),
          display_name: data?.display_name || String(user.user_metadata?.full_name || user.user_metadata?.name || ''),
          phone: data?.phone || String(user.user_metadata?.phone || ''),
          public_slug: data?.public_slug || '',
          professional_title: data?.professional_title || '',
          occupation: data?.occupation || '',
          biography: data?.biography || '',
          avatar_url: data?.avatar_url || '',
          country: data?.country || '',
          district: data?.district || '',
          city: data?.city || '',
          website_url: data?.website_url || '',
        })
      }
      setLoading(false)
    })()
    return () => { active = false }
  }, [navigate])

  const completedCount = useMemo(() => {
    const completed = [
      profile.display_name,
      profile.professional_title,
      profile.occupation,
      profile.biography,
      profile.avatar_url,
      profile.phone,
      profile.country,
      profile.city,
      profile.website_url,
    ].filter(value => String(value || '').trim()).length
    return completed
  }, [profile])

  const completeness = Math.round((completedCount / 9) * 100)
  const isComplete = requiredFields.every(field => String(profile[field] || '').trim())

  function update<K extends keyof ProfileForm>(field: K, value: ProfileForm[K]) {
    setProfile(current => ({ ...current, [field]: value }))
    setNotice('')
  }

  async function saveProfile(complete = false) {
    if (!userId) return
    setError('')
    setNotice('')
    if (complete && !isComplete) {
      setError('Please complete your name, professional title, biography, country and city before finishing setup.')
      return
    }
    setSaving(true)
    const generatedSlug = profile.public_slug || (profile.display_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) + '-' + userId.slice(0, 6))
    const payload = {
      ...profile,
      public_slug: profile.profile_visibility === 'public' ? generatedSlug : profile.public_slug,
      user_id: userId,
      onboarding_completed_at: complete ? (profile.onboarding_completed_at || new Date().toISOString()) : profile.onboarding_completed_at,
    }
    const { error: saveError } = await supabase
      .from('grobaltech_user_profiles')
      .upsert(payload, { onConflict: 'user_id' })
    setSaving(false)
    if (saveError) {
      setError(saveError.message)
      return
    }
    setProfile(current => ({ ...current, public_slug: payload.public_slug, onboarding_completed_at: payload.onboarding_completed_at }))
    setNotice(complete ? 'Your professional profile setup is complete.' : 'Your profile changes have been saved.')
    if (complete) navigate('/my-account', { replace: true })
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !userId) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG or WebP image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Your profile photograph must be 5 MB or smaller.')
      return
    }
    setError('')
    setNotice('')
    setUploading(true)
    const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
    const path = userId + '/' + crypto.randomUUID() + '.' + extension
    const { error: uploadError } = await supabase.storage
      .from('grobaltech-profile-avatars')
      .upload(path, file, { contentType: file.type, cacheControl: '3600', upsert: false })
    if (uploadError) {
      setUploading(false)
      setError(uploadError.message)
      return
    }
    const { data: publicData } = supabase.storage.from('grobaltech-profile-avatars').getPublicUrl(path)
    const avatarUrl = publicData.publicUrl
    const { error: updateError } = await supabase
      .from('grobaltech_user_profiles')
      .update({ avatar_url: avatarUrl })
      .eq('user_id', userId)
    setUploading(false)
    if (updateError) {
      setError(updateError.message)
      return
    }
    setProfile(current => ({ ...current, avatar_url: avatarUrl }))
    setNotice('Your profile photograph has been uploaded.')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void saveProfile(false)
  }

  if (loading) return <main className="grid min-h-[65vh] place-items-center bg-slate-50"><div className="flex items-center gap-3 text-sm font-semibold text-slate-500"><LoaderCircle className="animate-spin" size={18}/> Loading your professional profile…</div></main>

  return (
    <main className="min-h-[75vh] bg-slate-50 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link to="/my-account" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-primary-700"><ArrowLeft size={16}/> Back to My Grobaltech</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[.2em] text-primary-700">Your universal identity</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Professional profile</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Build one professional identity you can use across Grobaltech services. Your service roles and permissions remain separate.</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600"><ShieldCheck size={15} className="text-primary-600"/> Universal Grobaltech profile</span>
        </div>

        <section className="mt-7 rounded-3xl bg-dark-900 p-5 text-white sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><p className="text-sm font-bold">Profile completeness</p><p className="mt-1 text-xs text-slate-300">Add the details that help people understand your professional background.</p></div>
            <strong className="text-2xl">{completeness}%</strong>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-primary-400 transition-all" style={{ width: completeness + '%' }}/></div>
          <p className="mt-3 text-xs text-slate-300">{completedCount} of 9 profile details added</p>
        </section>

        {(error || notice) && <p role={error ? 'alert' : 'status'} className={'mt-5 rounded-xl p-4 text-sm ' + (error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800')}>{error || notice}</p>}

        <form onSubmit={submit} className="mt-6 space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-50 text-primary-700"><UserRound size={20}/></span><div><h2 className="text-lg font-extrabold text-slate-900">Personal identity</h2><p className="text-xs text-slate-500">How your name and contact details appear.</p></div></div>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-primary-50 bg-slate-100 text-slate-400">
                {profile.avatar_url ? <img src={profile.avatar_url} alt="Your profile" className="h-full w-full object-cover"/> : <UserRound size={38}/>}
              </div>
              <div><label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-primary-300 hover:bg-primary-50"><Camera size={16}/>{uploading ? 'Uploading…' : 'Upload photograph'}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={uploadAvatar}/></label><p className="mt-2 text-xs text-slate-500">JPG, PNG or WebP · Maximum 5 MB</p></div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">Full name<input required value={profile.display_name} onChange={e => update('display_name', e.target.value)} autoComplete="name" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-primary-500"/></label>
              <label className="block text-sm font-semibold text-slate-700">Email address<input value={email} readOnly className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-500"/></label>
              <label className="block text-sm font-semibold text-slate-700">Phone number<input type="tel" value={profile.phone} onChange={e => update('phone', e.target.value)} autoComplete="tel" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label>
              <label className="block text-sm font-semibold text-slate-700">Country<input value={profile.country} onChange={e => update('country', e.target.value)} autoComplete="country-name" placeholder="e.g. Uganda" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label>
              <label className="block text-sm font-semibold text-slate-700">District / region<input value={profile.district} onChange={e => update('district', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label>
              <label className="block text-sm font-semibold text-slate-700">City / town<input value={profile.city} onChange={e => update('city', e.target.value)} autoComplete="address-level2" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-50 text-primary-700"><Globe2 size={20}/></span><div><h2 className="text-lg font-extrabold text-slate-900">Professional information</h2><p className="text-xs text-slate-500">Introduce your work, expertise and professional presence.</p></div></div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">Professional title<input required value={profile.professional_title} onChange={e => update('professional_title', e.target.value)} placeholder="e.g. Business Consultant" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label>
              <label className="block text-sm font-semibold text-slate-700">Occupation / industry<input value={profile.occupation} onChange={e => update('occupation', e.target.value)} placeholder="e.g. Education, Technology, Healthcare" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label>
              <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">Professional biography<textarea required rows={5} maxLength={1200} value={profile.biography} onChange={e => update('biography', e.target.value)} placeholder="Tell people about your professional background, experience and what you do…" className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/><span className="mt-1 block text-right text-xs font-normal text-slate-400">{String(profile.biography || '').length}/1200</span></label>
              <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">Professional website<input type="url" value={profile.website_url} onChange={e => update('website_url', e.target.value)} placeholder="https://" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500"/></label>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-50 text-primary-700"><LockKeyhole size={20}/></span><div><h2 className="text-lg font-extrabold text-slate-900">Privacy and visibility</h2><p className="text-xs text-slate-500">Choose who can view your professional profile.</p></div></div>
            <label className="mt-5 block text-sm font-semibold text-slate-700">Who can view your profile?
              <select value={profile.profile_visibility} onChange={e => update('profile_visibility', e.target.value as ProfileForm['profile_visibility'])} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-primary-500 sm:max-w-md">
                <option value="private">Private · Only me</option>
                <option value="grobaltech_members">Grobaltech members</option>
                <option value="public">Public · Anyone with the profile link</option>
              </select>
            </label>
            <p className="mt-3 text-xs leading-5 text-slate-500">Your profile starts private. Changing visibility does not change your account login, service memberships or permissions.</p>
          </section>

          {profile.profile_visibility === 'public' && <div className="rounded-2xl bg-primary-50 p-4 text-sm text-primary-900"><b>Your public profile link</b><p className="mt-1 break-all">{window.location.origin}/professionals/{profile.public_slug || (profile.display_name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) + '-' + userId.slice(0, 6))}</p><p className="mt-1 text-xs text-primary-700">Save your profile to activate this link. Phone number and email are never shown on the public page.</p></div>}
          <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
            <Link to="/my-account" className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</Link>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="submit" disabled={saving || uploading} className="inline-flex items-center justify-center gap-2 rounded-full border border-primary-200 bg-white px-5 py-3 text-sm font-bold text-primary-700 hover:bg-primary-50 disabled:opacity-60"><Save size={16}/>{saving ? 'Saving…' : 'Save progress'}</button>
              <button type="button" disabled={saving || uploading || !isComplete} onClick={() => void saveProfile(true)} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary-600/20 hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"><CheckCircle2 size={16}/>{saving ? 'Saving…' : 'Complete profile setup'}<ArrowRight size={16}/></button>
            </div>
          </div>
        </form>
        <ProfessionalProfileSections userId={userId} />
      </div>
    </main>
  )
}
