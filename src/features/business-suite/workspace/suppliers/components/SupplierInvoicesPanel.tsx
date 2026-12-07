import { FileText } from 'lucide-react'

export default function SupplierInvoicesPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary-700" /><h3 className="font-bold text-slate-900">Supplier invoices and payables</h3></div><p className="mt-2 text-sm leading-6 text-slate-500">Supplier invoices should match approved purchase orders and goods-received records before becoming payable. Payments and balances must reconcile with the accounting ledger.</p><div className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center"><p className="text-sm font-semibold text-slate-700">No supplier invoices available</p><p className="mt-1 text-xs text-slate-500">Invoice and payable records are not connected yet.</p></div></section>
}
