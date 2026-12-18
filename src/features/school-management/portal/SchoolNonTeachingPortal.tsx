import { useParams } from 'react-router-dom'
import SchoolDashboard from '../workspace/SchoolDashboard'

export default function SchoolNonTeachingPortal() {
  const { slug } = useParams<{ slug: string }>()
  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-r from-emerald-950 via-teal-900 to-cyan-950 px-5 py-7 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1500px] items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-xl">🧰</span>
          <div><p className="text-[10px] font-black uppercase tracking-[.22em] text-emerald-200">School operations workspace</p><h1 className="mt-1 text-xl font-black sm:text-2xl">Non-Teaching Staff Portal</h1><p className="mt-1 max-w-3xl text-xs leading-5 text-white/70">Role-specific tools for finance, records, secretarial services, library, boarding, transport, stores and other support functions.</p></div>
        </div>
      </section>
      <SchoolDashboard portalType="non-teaching" schoolSlug={slug} />
    </>
  )
}
