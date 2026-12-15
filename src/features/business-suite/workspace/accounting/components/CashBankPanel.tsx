import { Landmark } from 'lucide-react'

export default function CashBankPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><Landmark className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Cash & bank accounts</h3><p className="text-xs text-slate-500">Cash tills, bank accounts and reconciliation</p></div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-slate-200 p-4"><p className="font-semibold text-slate-800">Cash accounts</p><p className="mt-1 text-sm text-slate-500">Till and cash-at-hand accounts will be configured here.</p></div>
      <div className="rounded-xl border border-slate-200 p-4"><p className="font-semibold text-slate-800">Bank accounts</p><p className="mt-1 text-sm text-slate-500">Bank balances and statement matching will be managed here.</p></div>
    </div>
    <p className="mt-3 text-xs text-slate-500">No opening balances or reconciliation results are displayed until verified records are available.</p>
  </section>
}
