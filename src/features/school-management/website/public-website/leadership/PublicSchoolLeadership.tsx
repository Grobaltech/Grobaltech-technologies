import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, BookOpen, GraduationCap, Landmark, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { supabase } from '../../../../lib/supabase'

type School = { id: string; name: string }
type DirectoryRow = { school_id: string; profile_type: 'staff' | 'prefect'; appointment_id: string; title: string; display_name: string; professional_title: string | null; biography: string | null; avatar_url: string | null }
const leadershipTitles = ['School Director', 'Headteacher', 'Deputy Headteacher', 'Director of Studies', 'Assistant Director of Studies']
const bodies = [
  { title: 'Student Council', description: 'Learner representation, consultation and student voice.', icon: Users },
  { title: 'Clubs & Societies', description: 'Academic, creative, service and interest-based clubs.', icon: Sparkles },
  { title: 'Sports & Games', description: 'Teams, captains, coaches and sporting achievements.', icon: Award },
  { title: 'Music, Dance & Drama', description: 'Performing arts, cultural expression and school productions.', icon: BookOpen },
  { title: 'Religious & Spiritual Bodies', description: 'Recognised fellowships and spiritual activities.', icon: Landmark },
  { title: 'Board of Governors & PTA', description: 'Parent partnership and school governance structures.', icon: ShieldCheck },
]
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase()

export default function PublicSchoolLeadership({ school, activeSlug, pagePath }: { school: School; activeSlug: string; pagePath: (slug: string) => string }) {
  const [rows, setRows] = useState<DirectoryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      setError(false)
      const result = await supabase.from('school_public_leadership')
        .select('school_id,profile_type,appointment_id,title,display_name,professional_title,biography,avatar_url')
        .eq('school_id', school.id)
      if (!alive) return
      if (result.error) setError(true)
      else setRows((result.data || []) as DirectoryRow[])
      setLoading(false)
    }
    void load()
    return () => { alive = false }
  }, [school.id])

  const staff = useMemo(() => rows.filter(row => row.profile_type === 'staff'), [rows])
  const prefects = useMemo(() => rows.filter(row => row.profile_type === 'prefect'), [rows])
  const filteredStaff = useMemo(() => staff.filter(item => {
    const query = search.trim().toLowerCase()
    return !query || [item.display_name, item.title, item.professional_title].some(value => value?.toLowerCase().includes(query))
  }), [staff, search])
  const leadership = filteredStaff.filter(item => leadershipTitles.some(title => item.title.toLowerCase().includes(title.toLowerCase())))
  const teachers = filteredStaff.filter(item => !leadershipTitles.some(title => item.title.toLowerCase().includes(title.toLowerCase())))
  const visibleStaff = activeSlug === 'teaching-staff' ? teachers : activeSlug === 'leadership' ? leadership : filteredStaff
  const pageTitle = activeSlug === 'prefects' ? 'Prefect Council' : activeSlug === 'teaching-staff' ? 'Our Teaching Team' : activeSlug === 'school-bodies' ? 'Our School Community' : 'Leadership & Governance'

  return <div className="min-h-[70vh] bg-slate-50">
    <section className="relative overflow-hidden px-5 py-16 text-white sm:px-8 sm:py-24" style={{ background: 'linear-gradient(120deg,#102b46 0%,#174e67 58%,#247b78 100%)' }}>
      <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full border-[40px] border-white/5" />
      <div className="relative mx-auto max-w-7xl">
        <p className="mb-4 text-xs font-black uppercase tracking-[.25em] text-amber-300">The people behind our purpose</p>
        <h1 className="max-w-3xl text-4xl font-black leading-tight sm:text-6xl">{pageTitle}</h1>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">Meet the leaders, educators and student representatives who shape the character, learning and daily life of {school.name}.</p>
        <div className="mt-8 flex flex-wrap gap-3"><a href="#people" className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-6 py-3 text-sm font-black text-slate-950 transition hover:-translate-y-0.5">Meet our people <ArrowRight size={16}/></a><a href="#school-bodies" className="rounded-full border border-white/30 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10">Explore school bodies</a></div>
      </div>
    </section>
    <section className="mx-auto grid max-w-7xl gap-4 px-5 py-8 sm:grid-cols-3 sm:px-8">
      {[{label:'School leaders',value:leadership.length,icon:Landmark},{label:'Teaching team',value:teachers.length,icon:GraduationCap},{label:'Prefect appointments',value:prefects.length,icon:Award}].map(stat => <div key={stat.label} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="grid h-12 w-12 place-items-center rounded-xl bg-sky-50 text-sky-800"><stat.icon size={22}/></span><span><strong className="block text-2xl font-black text-slate-900">{loading ? '—' : stat.value}</strong><small className="font-semibold text-slate-500">{stat.label}</small></span></div>)}
    </section>
    <section id="people" className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[.2em] text-teal-700">People & profiles</p><h2 className="mt-2 text-3xl font-black text-slate-900">Our people, our strength</h2></div><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name or role…" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600 sm:max-w-xs"/></div>
      <div className="mb-8 flex flex-wrap gap-2">{[{label:'Leadership',href:'leadership'},{label:'Teaching staff',href:'teaching-staff'},{label:'Prefects',href:'prefects'},{label:'School bodies',href:'school-bodies'}].map(item => <Link key={item.href} to={pagePath(item.href)} className={'rounded-full px-4 py-2 text-xs font-extrabold '+(activeSlug===item.href?'bg-slate-900 text-white':'border border-slate-200 bg-white text-slate-600')}>{item.label}</Link>)}</div>
      {loading ? <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">Loading current appointments…</div> : error ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">The public directory is not yet available. The school publication database update is pending.</div> : <>
        {activeSlug !== 'prefects' && activeSlug !== 'school-bodies' && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{visibleStaff.map(item => <article key={item.appointment_id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="h-1.5 bg-gradient-to-r from-teal-700 via-sky-600 to-amber-400"/><div className="flex gap-4 p-5"><div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-slate-100 text-xl font-black text-slate-500">{item.avatar_url ? <img src={item.avatar_url} alt={item.display_name} className="h-full w-full object-cover"/> : initials(item.display_name)}</div><div className="min-w-0"><h3 className="font-black text-slate-900">{item.display_name}</h3><p className="mt-1 text-xs font-extrabold uppercase tracking-wide text-teal-700">{item.title}</p>{item.professional_title && <p className="mt-1 text-xs text-slate-500">{item.professional_title}</p>}</div></div>{item.biography && <p className="px-5 pb-5 text-sm leading-6 text-slate-600">{item.biography}</p>}</article>)}</div>}
        {activeSlug === 'prefects' && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{prefects.map(item => <article key={item.appointment_id} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-amber-50 text-lg font-black text-amber-800">{initials(item.display_name)}</div><div><h3 className="font-black text-slate-900">{item.display_name}</h3><p className="mt-1 text-xs font-extrabold uppercase tracking-wide text-teal-700">{item.title}</p></div></article>)}</div>}
        {activeSlug === 'school-bodies' && <div id="school-bodies" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{bodies.map(body => <article key={body.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="grid h-12 w-12 place-items-center rounded-xl bg-teal-50 text-teal-800"><body.icon size={22}/></span><h3 className="mt-4 font-black text-slate-900">{body.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{body.description}</p></article>)}</div>}
        {activeSlug !== 'school-bodies' && activeSlug !== 'prefects' && visibleStaff.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No public profiles have been published in this category yet.</p>}
        {activeSlug === 'prefects' && prefects.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No current prefect appointments have been published.</p>}
      </>}
    </section>
  </div>
}
