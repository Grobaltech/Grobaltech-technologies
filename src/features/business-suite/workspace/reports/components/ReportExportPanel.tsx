import { Download, FileSpreadsheet, FileText } from 'lucide-react'

const formats = [
  { name: 'CSV', detail: 'Structured data for spreadsheet tools', icon: FileSpreadsheet },
  { name: 'Excel (XLSX)', detail: 'Formatted workbook exports', icon: FileSpreadsheet },
  { name: 'PDF', detail: 'Printable report layouts', icon: FileText },
]
export default function ReportExportPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><Download className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Export & delivery</h3><p className="text-xs text-slate-500">Formats are defined; file generation is not yet connected</p></div></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-3">{formats.map(({name,detail,icon:Icon})=><div key={name} className="rounded-xl border border-slate-200 p-3"><Icon className="h-5 w-5 text-primary-700"/><p className="mt-2 text-sm font-semibold text-slate-800">{name}</p><p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p></div>)}</div>
    <p className="mt-3 text-xs leading-5 text-slate-500">Exports must be generated server-side or through controlled services, re-check permissions, and avoid exposing personal or financial data in public links.</p>
  </section>
}
