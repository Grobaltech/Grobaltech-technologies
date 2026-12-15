import { RotateCcw } from 'lucide-react'

export default function SalesReturnsPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><RotateCcw className="h-5 w-5 text-primary-700" /><h3 className="font-bold text-slate-900">Returns & credit notes</h3></div><p className="mt-2 text-sm leading-6 text-slate-500">Customer returns should reference the original invoice, record inspection outcomes and route approved credits or refunds through inventory and accounting.</p><div className="mt-4 grid gap-2 sm:grid-cols-3">{['Awaiting inspection','Approved credits','Refund reconciliation'].map(label => <div key={label} className="rounded-lg bg-slate-50 p-3 text-xs font-semibold text-slate-600">{label}<p className="mt-1 font-normal text-slate-400">Not connected</p></div>)}</div></section>
}
