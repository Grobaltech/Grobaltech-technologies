import { CalendarRange, Filter } from 'lucide-react'

const filters = [
  ['Reporting period', 'Start and end dates'],
  ['Branch', 'Limit results to authorised branches'],
  ['Category / item', 'Filter relevant products or services'],
  ['Status', 'Filter document or workflow status'],
  ['Grouping', 'Daily, weekly, monthly or quarterly'],
]
export default function ReportFiltersPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><Filter className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Report filters</h3><p className="text-xs text-slate-500">Common filter contract for report requests</p></div></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {filters.map(([label, detail], i) => <div key={label} className="rounded-xl border border-slate-200 p-3"><div className="flex items-center gap-2">{i === 0 && <CalendarRange className="h-4 w-4 text-primary-700" />}<p className="text-sm font-semibold text-slate-800">{label}</p></div><p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p></div>)}
    </div>
    <p className="mt-3 text-xs text-slate-500">Branch and employee filters must be restricted to the user's authorised scope.</p>
  </section>
}
