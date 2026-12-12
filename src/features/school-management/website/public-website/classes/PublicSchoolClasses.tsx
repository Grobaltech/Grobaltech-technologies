import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, GraduationCap, Users } from 'lucide-react'
import { supabase } from '../../../../lib/supabase'

type School = { id: string; name: string }
type AcademicYear = { id: string; name: string; starts_on: string | null }
type ClassPage = {
  school_id: string
  academic_year_id: string
  academic_year: string
  class_id: string
  class_name: string
  level_code: string | null
  teacher_name: string | null
  teacher_title: string | null
  teacher_photo: string | null
  teacher_biography: string | null
  monitor_name: string | null
  monitor_title: string | null
  monitor_photo: string | null
}
type Stream = { id: string; name: string; sort_order: number }
const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase()
const isWebUrl = (value: string | null) => Boolean(value && /^https?:\/\//i.test(value))

function PersonFeature({ title, name, photo, biography, accent, emptyText }: {
  title: string; name: string | null; photo: string | null; biography?: string | null; accent: string; emptyText: string
}) {
  return <article className="overflow-hidden rounded-[2rem] border border-slate-100 bg-white shadow-[0_18px_55px_rgba(44,37,79,.09)]">
    <div className="h-2" style={{ background: accent }} />
    <div className="p-5 text-center sm:p-7">
      <div className="mx-auto grid h-36 w-36 place-items-center overflow-hidden rounded-full border-[7px] border-white bg-[#fff3f7] text-3xl font-black text-[#7a3762] shadow-[0_8px_30px_rgba(61,40,76,.13)] sm:h-44 sm:w-44">
        {isWebUrl(photo) ? <img src={photo!} alt={name || title} className="h-full w-full object-cover" /> : name ? initials(name) : <GraduationCap size={46} />}
      </div>
      <p className="mt-5 text-[11px] font-black uppercase tracking-[.2em]" style={{ color: accent }}>{title}</p>
      <h3 className="mt-2 text-xl font-black text-[#39234c] sm:text-2xl">{name || 'Profile coming soon'}</h3>
      {name ? <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">{biography || (title === 'Class Teacher' ? 'Guiding this class through learning, growth and discovery.' : 'Representing classmates and helping make our classroom a welcoming place for everyone.')}</p> : <p className="mt-3 text-sm leading-6 text-slate-500">{emptyText}</p>}
    </div>
  </article>
}

export default function PublicSchoolClasses({ school, activeSlug, pagePath }: {
  school: School; activeSlug: string; pagePath: (slug: string) => string
}) {
  const [years, setYears] = useState<AcademicYear[]>([])
  const [yearId, setYearId] = useState('')
  const [classes, setClasses] = useState<ClassPage[]>([])
  const [streams, setStreams] = useState<Stream[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let alive = true
    async function loadYears() {
      setLoading(true)
      const result = await supabase.from('academic_years')
        .select('id,name,starts_on')
        .eq('school_id', school.id)
        .order('starts_on', { ascending: false })
      if (!alive) return
      if (result.error) {
        setError(true)
        setLoading(false)
        return
      }
      const rows = (result.data || []) as AcademicYear[]
      setYears(rows)
      setYearId(current => current && rows.some(row => row.id === current) ? current : rows[0]?.id || '')
      setLoading(false)
    }
    void loadYears()
    return () => { alive = false }
  }, [school.id])

  useEffect(() => {
    if (!yearId) return
    let alive = true
    async function loadClassPages() {
      setLoading(true)
      setError(false)
      const result = await supabase.from('school_public_class_pages')
        .select('school_id,academic_year_id,academic_year,class_id,class_name,level_code,teacher_name,teacher_title,teacher_photo,teacher_biography,monitor_name,monitor_title,monitor_photo')
        .eq('school_id', school.id)
        .eq('academic_year_id', yearId)
        .order('class_name')
      if (!alive) return
      if (result.error) setError(true)
      else setClasses((result.data || []) as ClassPage[])
      setLoading(false)
    }
    void loadClassPages()
    return () => { alive = false }
  }, [school.id, yearId])

  const selected = useMemo(() => {
    if (!activeSlug.startsWith('class-')) return null
    const requested = activeSlug.slice('class-'.length)
    return classes.find(item => slugify(item.class_name) === requested) || null
  }, [activeSlug, classes])

  useEffect(() => {
    if (!selected || !yearId) { setStreams([]); return }
    let alive = true
    async function loadStreams() {
      const result = await supabase.from('streams')
        .select('id,name,sort_order')
        .eq('school_id', school.id)
        .eq('class_id', selected!.class_id)
        .eq('academic_year_id', yearId)
        .eq('active', true)
        .order('sort_order')
      if (alive) setStreams((result.data || []) as Stream[])
    }
    void loadStreams()
    return () => { alive = false }
  }, [school.id, selected?.class_id, yearId])

  const title = selected?.class_name || 'Our Classes'
  const isDetail = activeSlug.startsWith('class-')

  return <div className="min-h-[70vh] overflow-hidden bg-[#fffaf5] text-[#39234c]" style={{ fontFamily: 'Nunito, sans-serif' }}>
    <section className="relative overflow-hidden bg-gradient-to-br from-[#4b176e] via-[#733c83] to-[#e91e63] px-5 py-14 text-white sm:px-8 sm:py-20">
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border-[38px] border-white/10" />
      <div className="pointer-events-none absolute -bottom-24 left-[15%] h-56 w-56 rounded-full bg-[#ffd600]/20 blur-2xl" />
      <div className="relative mx-auto max-w-7xl">
        {isDetail && <Link to={pagePath('classes')} className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-white/10"><ArrowLeft size={15}/> All classes</Link>}
        <p className="text-xs font-black uppercase tracking-[.24em] text-[#ffe46b]">Little minds. Big possibilities.</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-black leading-tight sm:text-6xl">{isDetail ? title : 'Discover our classes'}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-white/85 sm:text-base">{isDetail ? 'Meet the two people who help make this classroom a place to learn, belong and shine.' : 'Every classroom is a happy place to explore, make friends, ask questions and grow with confidence.'}</p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <label htmlFor="class-academic-year" className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 text-xs font-extrabold text-white"><CalendarDays size={16}/> Academic year</label>
          <select id="class-academic-year" value={yearId} onChange={event => setYearId(event.target.value)} className="min-w-32 rounded-full border border-white/40 bg-white px-4 py-2.5 text-sm font-extrabold text-[#4b176e] outline-none">
            {years.map(year => <option key={year.id} value={year.id}>{year.name}</option>)}
          </select>
        </div>
      </div>
    </section>

    {loading ? <div className="mx-auto max-w-7xl px-5 py-16 text-center text-sm font-bold text-slate-500">Preparing our classrooms…</div> : error ? <div className="mx-auto max-w-3xl px-5 py-14 text-center"><div className="rounded-[2rem] border border-amber-200 bg-amber-50 p-8 text-sm leading-6 text-amber-900">Class pages are being prepared for public display. Please check again shortly.</div></div> : !years.length ? <div className="mx-auto max-w-3xl px-5 py-14 text-center text-sm text-slate-500">No academic years have been published yet.</div> : isDetail && !selected ? <div className="mx-auto max-w-3xl px-5 py-14 text-center"><div className="rounded-[2rem] bg-white p-8 shadow-sm"><h2 className="text-xl font-black">Class page not found</h2><p className="mt-2 text-sm text-slate-500">This class is not available for the selected academic year.</p><Link to={pagePath('classes')} className="mt-5 inline-flex items-center gap-2 font-extrabold text-[#e91e63]">Browse all classes <ArrowRight size={16}/></Link></div></div> : isDetail && selected ? <>
      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-10 sm:grid-cols-2 sm:px-8 sm:py-14">
        <PersonFeature title="Class Teacher" name={selected.teacher_name} photo={selected.teacher_photo} biography={selected.teacher_biography} accent="#e91e63" emptyText="The school has not yet published this class teacher's profile." />
        <PersonFeature title="Class Monitor · Elected by classmates" name={selected.monitor_name} photo={selected.monitor_photo} accent="#6b4bb5" emptyText="The elected class monitor's public profile will appear here once approved." />
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-14 sm:px-8">
        <div className="rounded-[2rem] border border-[#f3e4ee] bg-white p-7 shadow-[0_16px_50px_rgba(65,34,75,.06)] sm:p-10">
          <div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff0f6] text-[#e91e63]"><BookOpen size={23}/></span><div><p className="text-[10px] font-black uppercase tracking-[.2em] text-[#e91e63]">Our learning space</p><h2 className="text-2xl font-black">Welcome to {selected.class_name}</h2></div></div>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-slate-600">A classroom where learners are encouraged to be curious, kind, creative and confident. Our class community works together, celebrates effort and makes every school day count.</p>
          {streams.length > 0 && <div className="mt-7"><p className="mb-3 text-xs font-black uppercase tracking-[.18em] text-[#6b4bb5]">Class streams</p><div className="flex flex-wrap gap-2">{streams.map(stream => <span key={stream.id} className="rounded-full bg-[#f4efff] px-4 py-2 text-xs font-extrabold text-[#58348d]">{stream.name}</span>)}</div></div>}
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[{icon:BookOpen,title:'Learning',text:'Building knowledge and strong foundations.'},{icon:Users,title:'Belonging',text:'Respect, teamwork and friendship.'},{icon:GraduationCap,title:'Growing',text:'Confidence, responsibility and discovery.'}].map(item => <div key={item.title} className="rounded-2xl bg-[#fff8ed] p-5"><item.icon size={22} className="text-[#e91e63]"/><h3 className="mt-3 font-black">{item.title}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{item.text}</p></div>)}
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 pb-12 sm:px-8"><Link to={pagePath('classes')} className="inline-flex items-center gap-2 rounded-full bg-[#4b176e] px-6 py-3 text-xs font-black text-white transition hover:-translate-y-0.5">Explore other classes <ArrowRight size={16}/></Link></div>
    </> : <>
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="mb-7 flex items-end justify-between gap-4"><div><p className="text-[11px] font-black uppercase tracking-[.2em] text-[#e91e63]">A place to learn and belong</p><h2 className="mt-2 text-3xl font-black sm:text-4xl">Find your classroom</h2></div><span className="hidden rounded-full bg-[#fff0c2] px-4 py-2 text-xs font-black text-[#75520a] sm:inline-flex">{classes.length} classes</span></div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((item, index) => <Link key={item.class_id} to={pagePath('class-' + slugify(item.class_name))} className="group overflow-hidden rounded-[1.8rem] border border-[#f2e5ee] bg-white shadow-[0_12px_35px_rgba(62,37,78,.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(62,37,78,.12)]">
            <div className={['bg-[#fff0f6]','bg-[#f2efff]','bg-[#fff8df]'][index % 3] + ' relative flex h-32 items-center justify-center overflow-hidden'}>
              <span className="absolute -right-5 -top-8 h-28 w-28 rounded-full border-[14px] border-white/70"/>
              <span className="relative grid h-20 w-20 place-items-center rounded-[1.5rem] bg-white text-[#e91e63] shadow-sm"><BookOpen size={32}/></span>
            </div>
            <div className="p-6"><p className="text-[10px] font-black uppercase tracking-[.18em] text-[#9a6b9b]">{item.level_code || 'School class'}</p><h3 className="mt-2 text-xl font-black">{item.class_name}</h3><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-extrabold text-[#e91e63]"><span>Meet the class leaders</span><ArrowRight size={17} className="transition group-hover:translate-x-1"/></div></div>
          </Link>)}
        </div>
        {classes.length === 0 && <div className="rounded-[2rem] border border-dashed border-[#e7d9e7] bg-white p-10 text-center text-sm text-slate-500">Class pages will appear here once the school has configured its public class directory.</div>}
      </section>
    </>}
    <section className="bg-[#fff0f6] px-5 py-12 sm:px-8"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left"><div><p className="text-[10px] font-black uppercase tracking-[.2em] text-[#e91e63]">Our school family</p><h2 className="mt-2 text-2xl font-black">Every learner has a place to shine.</h2></div><Link to={pagePath('leadership')} className="inline-flex items-center gap-2 rounded-full bg-[#e91e63] px-6 py-3 text-xs font-black text-white shadow-md transition hover:-translate-y-0.5">Meet our school leaders <ArrowRight size={16}/></Link></div></section>
  </div>
}
