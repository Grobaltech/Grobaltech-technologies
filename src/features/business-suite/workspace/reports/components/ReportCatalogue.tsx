import { FileBarChart, LockKeyhole } from 'lucide-react'
import { businessSuiteReports, reportDomainLabels } from '../config/reports'

export default function ReportCatalogue() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><FileBarChart className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Report catalogue</h3><p className="text-xs text-slate-500">Reports available across Business Suite modules</p></div></div>
    <div className="mt-4 space-y-2">
      {businessSuiteReports.map((report) => <article key={report.key} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 p-3">
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h4 className="text-sm font-semibold text-slate-800">{report.title}</h4><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{reportDomainLabels[report.domain]}</span></div><p className="mt-1 text-xs leading-5 text-slate-500">{report.description}</p><p className="mt-1 text-[11px] text-slate-400">Formats: {report.supportedFormats.join(', ').toUpperCase()}</p></div>
        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800"><LockKeyhole className="h-3 w-3" /> Not connected</span>
      </article>)}
    </div>
  </section>
}
