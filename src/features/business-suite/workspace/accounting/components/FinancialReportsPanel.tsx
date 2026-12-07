import { FileBarChart } from 'lucide-react'

const reports = [
  ['Profit & loss', 'Income and expenses for a selected period'],
  ['Balance sheet', 'Assets, liabilities and equity at a reporting date'],
  ['Cash flow', 'Cash movements grouped by operating, investing and financing'],
  ['Trial balance', 'Debit and credit balances across ledger accounts'],
  ['General ledger', 'Account-by-account posted transaction history'],
]

export default function FinancialReportsPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><FileBarChart className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Financial reports</h3><p className="text-xs text-slate-500">Reports must be generated from posted ledger entries</p></div></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2">
      {reports.map(([name, description]) => <div key={name} className="rounded-xl border border-slate-200 p-3"><p className="text-sm font-semibold text-slate-800">{name}</p><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div>)}
    </div>
    <p className="mt-3 text-xs text-slate-500">Report generation remains unavailable until ledger data, period controls and reporting permissions are verified.</p>
  </section>
}
