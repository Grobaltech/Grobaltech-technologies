import { ReceiptText } from 'lucide-react'

export default function SupplierInvoicePanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><ReceiptText className="h-5 w-5 text-primary-700" /><h3 className="font-bold text-slate-900">Supplier invoice control</h3></div><p className="mt-2 text-sm leading-6 text-slate-500">Invoices will be matched against approved purchase orders and verified goods received. Payment status will come from the accounting module, not be marked paid manually here.</p><div className="mt-4 grid gap-2 sm:grid-cols-3">{['Unmatched invoices','Awaiting verification','Payment reconciliation'].map(label => <div key={label} className="rounded-lg bg-slate-50 p-3 text-xs font-semibold text-slate-600">{label}<p className="mt-1 font-normal text-slate-400">Not connected</p></div>)}</div></section>
}
