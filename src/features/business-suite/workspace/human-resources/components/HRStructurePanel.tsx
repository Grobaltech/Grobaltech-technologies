import { Network } from 'lucide-react'

export default function HRStructurePanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><Network className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Departments & positions</h3><p className="text-xs text-slate-500">Organisational structure and reporting relationships</p></div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-3">
      {['Departments', 'Job positions', 'Reporting lines'].map((label) => <div key={label} className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4"><p className="text-sm font-semibold text-slate-800">{label}</p><p className="mt-1 text-xs text-slate-500">Awaiting tenant setup</p></div>)}
    </div>
  </section>
}
