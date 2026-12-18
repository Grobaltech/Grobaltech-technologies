import { useParams } from 'react-router-dom'
import SchoolPortal from './SchoolPortal'

export default function SchoolStudentPortal() {\n  const { slug } = useParams<{ slug: string }>()
  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-r from-indigo-950 via-slate-900 to-blue-950 px-5 py-6 text-white sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-xl">🎓</span>
          <div><p className="text-[10px] font-black uppercase tracking-[.22em] text-indigo-200">Learner workspace</p><h1 className="mt-1 text-xl font-black sm:text-2xl">Students’ Portal</h1><p className="mt-1 text-xs leading-5 text-white/70">Your own school profile, class placement, learning progress, published results and subject choices.</p></div>
        </div>
      </section>
      <SchoolPortal audience="student" schoolSlug={slug} />
    </>
  )
}
