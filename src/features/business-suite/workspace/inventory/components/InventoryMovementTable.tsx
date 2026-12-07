import { ArrowDownUp } from 'lucide-react'

export default function InventoryMovementTable() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2"><ArrowDownUp className="h-5 w-5 text-primary-700" /><h3 className="font-bold text-slate-900">Stock movement history</h3></div>
      <p className="mt-1 text-sm text-slate-500">An auditable record of every stock increase, decrease and transfer</p>
      <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
        <p className="text-sm font-bold text-slate-800">Movement ledger not connected</p>
        <p className="mx-auto mt-1 max-w-lg text-xs leading-5 text-slate-500">This history will be populated from immutable stock movement records. It will not be inferred from sales totals or manually fabricated balances.</p>
      </div>
    </section>
  )
}
