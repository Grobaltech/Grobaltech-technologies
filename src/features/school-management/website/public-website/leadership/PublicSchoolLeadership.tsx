import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Award, BookOpen, GraduationCap, Landmark, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { Link } from 'react-router-dom'\nimport { supabase } from '../../../../lib/supabase'

type School = { id: string; name: string }
type PublicProfile = { user_id: string; display_name: string | null; professional_title: string | null; biography: string | null; avatar_url: string | null }
type StaffAppointment = { id: string; staff_user_id: string; job_title: string; start_date: string | null }
type PrefectAppointment = { id: string; student_id: string; title: string; appointment_type: string | null; class_id: string | null }
type Person = { id: string; first_name: string; last_name: string; other_names: string | null }
type Student = { id: string; person_id: string; passport_photo_path: string | null }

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
  const [staff, setStaff] = useState<Array<StaffAppointment & { profile: PublicProfile }>>([])
  const [prefects, setPrefects] = useState<Array<PrefectAppointment & { name: string; photo: string | null }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [staffResult, prefectResult] = await Promise.all([
          supabase.from('school_staff_appointments').select('id,staff_user_id,job_title,start_date').eq('school_id', school.id).eq('status', 'active').is('end_date', null),
          supabase.from('school_prefect_appointments').select('id,student_id,title,appointment_type,class_id').eq('school_id', school.id).eq('active', true),
        ])
        if (staffResult.error) throw staffResult.error
        if (prefectResult.error) throw prefectResult.error
        const staffRows = (staffResult.data || []) as StaffAppointment[]
        const prefectRows = (prefectResult.data || []) as PrefectAppointment[]
        const staffIds = [...new Set(staffRows.map(row => row.staff_user_id).filter(Boolean))]
        const studentIds = [...new Set(prefectRows.map(row => row.student_id).filter(Boolean))]
        const [profilesResult, studentsResult] = await Promise.all([
          staffIds.length ? supabase.from('grobaltech_public_profiles').select('user_id,display_name,professional_title,biography,avatar_url').in('user_id', staffIds) : Promise.resolve({ data: [], error: null }),
          studentIds.length ? supabase.from('students').select('id,person_id,passport_photo_path').eq('school_id', school.id).in('id', studentIds) : Promise.resolve({ data: [], error: null }),
        ])
        if (profilesResult.error) throw profilesResult.error
        if (studentsResult.error) throw studentsResult.error
        const profiles = (profilesResult.data || []) as PublicProfile[]
        const students = (studentsResult.data || []) as Student[]
        const personIds = [...new Set(students.map(row => row.person_id).filter(Boolean))]
        const peopleResult = personIds.length
          ? await supabase.from('persons').select('id,first_name,last_name,other_names').eq('school_id', school.id).in('id', personIds)
          : { data: [], error: null }
        if (peopleResult.error) throw peopleResult.error
        const profileById = new Map(profiles.map(profile => [profile.user_id, profile]))
        const studentById = new Map(students.map(student => [student.id, student]))
        const peopleById = new Map(((peopleResult.data || []) as Person[]).map(person => [person.id, person]))
        const visibleStaff = staffRows.flatMap(row => {
          const profile = profileById.get(row.staff_user_id)
          return profile?.display_name ? [{ ...row, profile }] : []
        })
        const visiblePrefects = prefectRows.flatMap(row => {
          const student = studentById.get(row.student_id)
          const person = student ? peopleById.get(student.person_id) : undefined
          if (!person) return []
          const name = [person.first_name, person.other_names, person.last_name].filter(Boolean).join(' ')
          return [{ ...row, name, photo: student?.passport_photo_path || null }]
        })
        if (alive) {
          setStaff(visibleStaff)
          setPrefects(visiblePrefects)
        }
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : 'Public leadership information is temporarily unavailable.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void load()
    return () => { alive = false }
  }, [school.id])

  const pageTitle = activeSlug === 'prefects' ? 'Prefect Council'
    : activeSlug === 'teaching-staff' ? 'Our Teaching Team'
    : activeSlug === 'school-bodies' ? 'Our School Community'
    : 'Leadership & Governance'
  const filteredStaff = useMemo(() => staff.filter(item => {
    const query = search.trim().toLowerCase()
    return !query || [item.profile.display_name, item.job_title, item.profile.professional_title].some(value => value?.toLowerCase().includes(query))
  }), [staff, search])
  const leadership = filteredStaff.filter(item => leadershipTitles.some(title => item.job_title.toLowerCase().includes(title.toLowerCase())))
  const teachers = filteredStaff.filter(item => !leadershipTitles.some(title => item.job_title.toLowerCase().includes(title.toLowerCase())))
  const visibleStaff = activeSlug === 'teaching-staff' ? teachers : activeSlug === 'leadership' ? leadership : filteredStaff

  return <div className="min-h-[70vh] bg-slate-50">
    <section className="relative overflow-hidden px-5 py-16 text-white sm:px-8 sm:py-24" style={{ background: 'linear-gradient(120deg,#102b46 0%,#174e67 58%,#247b78 100%)' }}>
      <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full border-[40px] border-white/5" />
      <div className="relative mx-auto max-w-7xl">
        <p className="mb-4 text-xs font-black uppercase tracking-[.25em] text-amber-300">The people behind our purpose</p>
        <h1 className="max-w-3xl text-4xl font-black leading-tight sm:text-6xl">{pageTitle}</h1>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">Meet the leaders, educators and student representatives who shape the character, learning and daily life of {school.name}.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#people" className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-6 py-3 text-sm font-black text-slate-950 transition hover:-translate-y-0.5">Meet our people <ArrowRight size={16}/></a>
          <a href="#school-bodies" className="rounded-full border border-white/30 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10">Explore school bodies</a>
        </div>
      </div>
    </section>
    <section className="mx-auto grid max-w-7xl gap-4 px-5 py-8 sm:grid-cols-3 sm:px-8">
      {[{label:'School leaders',value:leadership.length,icon:Landmark},{label:'Teaching team',value:teachers.length,icon:GraduationCap},{label:'Prefect appointments',value:prefects.length,icon:Award}].map(stat => <div key={stat.label} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className="grid h-12 w-12 place-items-center rounded-xl bg-sky-50 text-sky-800"><stat.icon size={22}/></span><span><strong className="block text-2xl font-black text-slate-900">{loading ? '—' : stat.value}</strong><small className="font-semibold text-slate-500">{stat.label}</small></span></div>)}
    </section>
    <section id="people" className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[.2em] text-teal-700">People & profiles</p><h2 className="mt-2 text-3xl font-black text-slate-900">Our people, our strength</h2></div><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name or role…" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600 sm:max-w-xs"/></div>
      {loading ? <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">Loading current appointments…</div> : error ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">Leadership profiles could not be loaded at the moment.</div> : <>
        <div className="mb-8 flex flex-wrap gap-2">{[{label:'Leadership',href:'leadership'},{label:'Teaching staff',href:'teaching-staff'},{label:'Prefects',href:'prefects'},{label:'School bodies',href:'school-bodies'}].map(item => <Link key={item.href} to={pagePath(item.href)} className={'rounded-full px-4 py-2 text-xs font-extrabold '+(activeSlug===item.href?'bg-slate-900 text-white':'border border-slate-200 bg-white text-slate-600')}>{item.label}</Link>)}</div>
        {activeSlug !== 'prefects' && activeSlug !== 'school-bodies' && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{visibleStaff.map(item => <article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="h-1.5 bg-gradient-to-r from-teal-700 via-sky-600 to-amber-400"/><div className="flex gap-4 p-5"><div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-slate-100 text-xl font-black text-slate-500">{item.profile.avatar_url ? <img src={item.profile.avatar_url} alt={item.profile.display_name || 'Staff profile'} className="h-full w-full object-cover"/> : initials(item.profile.display_name || 'School leader')}</div><div className="min-w-0"><h3 className="font-black text-slate-900">{item.profile.display_name}</h3><p className="mt-1 text-xs font-extrabold uppercase tracking-wide text-teal-700">{item.job_title}</p>{item.profile.professional_title && <p className="mt-1 text-xs text-slate-500">{item.profile.professional_title}</p>}</div></div>{item.profile.biography && <p className="px-5 pb-5 text-sm leading-6 text-slate-600">{item.profile.biography}</p>}</article>)}</div>}
        {activeSlug === 'prefects' && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{prefects.map(item => <article key={item.id} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-amber-50 text-lg font-black text-amber-800">{item.photo ? <img src={item.photo} alt={item.name} className="h-full w-full object-cover"/> : initials(item.name)}</div><div><h3 className="font-black text-slate-900">{item.name}</h3><p className="mt-1 text-xs font-extrabold uppercase tracking-wide text-teal-700">{item.title}</p></div></article>)}</div>}
        {activeSlug === 'school-bodies' && <div id="school-bodies" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{bodies.map(body => <article key={body.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><span className="grid h-12 w-12 place-items-center rounded-xl bg-teal-50 text-teal-800"><body.icon size={22}/></span><h3 className="mt-4 font-black text-slate-900">{body.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{body.description}</p></article>)}</div>}
        {activeSlug !== 'school-bodies' && activeSlug !== 'prefects' && visibleStaff.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No public profiles have been published in this category yet. The school can publish profiles from its staff records.</p>}
        {activeSlug === 'prefects' && prefects.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No current prefect appointments have been published.</p>}
      </>}
    </section>
  </div>
}
