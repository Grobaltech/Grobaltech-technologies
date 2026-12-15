import { ShieldCheck } from 'lucide-react'

const controls = ['Tenant isolation and row-level security', 'Permission checks for each report domain', 'Branch and employee data scope', 'Sensitive payroll and financial report restrictions', 'Report generation audit trail and retention']
export default function ReportGovernancePanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Report access & governance</h3><p className="text-xs text-slate-500">Security requirements before reports can be run</p></div></div>
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">{controls.map((item)=> <li key={item} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm leading-5 text-slate-700"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-700"/>{item}</li>)}</ul>
  </section>
}
