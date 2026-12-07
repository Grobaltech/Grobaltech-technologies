import { BarChart3, FileClock, FileSpreadsheet, ShieldCheck } from 'lucide-react'

const cards = [
  { label: 'Available reports', value: '13', note: 'Report definitions prepared', icon: BarChart3 },
  { label: 'Generated reports', value: 'Not available', note: 'No report runs are connected', icon: FileClock },
  { label: 'Export formats', value: 'CSV · XLSX · PDF', note: 'Available per report after integration', icon: FileSpreadsheet },
  { label: 'Access control', value: 'Required', note: 'Permission checks before every run', icon: ShieldCheck },
]
export default function ReportSummaryCards() {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    {cards.map(({ label, value, note, icon: Icon }) => <section key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-600">{label}</p><Icon className="h-5 w-5 text-primary-700" /></div>
      <p className="mt-3 text-lg font-extrabold text-slate-800">{value}</p><p className="mt-1 text-xs leading-5 text-slate-500">{note}</p>
    </section>)}
  </div>
}
