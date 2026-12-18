import { useParams } from 'react-router-dom'
import SchoolDashboard from '../workspace/SchoolDashboard'

export default function SchoolTeachersPortal() {
  const { slug } = useParams<{ slug: string }>()
  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-r from-sky-950 via-blue-900 to-indigo-900 px-5 py-7 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1500px] items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-xl">📚</span>
          <div><p className="text-[10px] font-black uppercase tracking-[.22em] text-sky-200">Teaching and learning workspace</p><h1 className="mt-1 text-xl font-black sm:text-2xl">Teachers’ Portal</h1><p className="mt-1 max-w-3xl text-xs leading-5 text-white/70">Class and subject teaching, learner registers, attendance, assessment, academic progress and classroom communication.</p></div>
        </div>
      </section>
      <SchoolDashboard portalType="teachers" schoolSlug={slug} />
    </>
  )
}
