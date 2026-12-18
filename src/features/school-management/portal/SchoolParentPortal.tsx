import { useParams } from 'react-router-dom'
import SchoolPortal from './SchoolPortal'

export default function SchoolParentPortal() {\n  const { slug } = useParams<{ slug: string }>()
  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-r from-rose-950 via-slate-900 to-purple-950 px-5 py-6 text-white sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-xl">👨‍👩‍👧</span>
          <div><p className="text-[10px] font-black uppercase tracking-[.22em] text-rose-200">Family engagement workspace</p><h1 className="mt-1 text-xl font-black sm:text-2xl">Parents’ and Guardians’ Portal</h1><p className="mt-1 text-xs leading-5 text-white/70">Follow only the learners linked to your guardian account, including their class placement, progress and published school results.</p></div>
        </div>
      </section>
      <SchoolPortal audience="parent" schoolSlug={slug} />
    </>
  )
}
