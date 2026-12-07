import { BookOpen } from 'lucide-react'
import { accountTypeLabels } from '../config/accounting'

export default function ChartOfAccountsPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Chart of accounts</h3><p className="text-xs text-slate-500">A tenant-specific structure for the general ledger</p></div></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {Object.entries(accountTypeLabels).map(([key, label]) => <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-sm font-semibold text-slate-800">{label}</p><p className="mt-1 text-xs text-slate-500">Awaiting account setup</p></div>)}
    </div>
    <p className="mt-4 text-sm text-slate-500">Account codes, parent-child grouping, system accounts and category-specific defaults will be configured per business workspace.</p>
  </section>
}
