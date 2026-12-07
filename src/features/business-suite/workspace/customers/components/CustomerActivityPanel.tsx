import { Activity } from 'lucide-react'

export default function CustomerActivityPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><Activity className="h-5 w-5 text-primary-700" /><h3 className="font-bold text-slate-900">Customer activity</h3></div><p className="mt-2 text-sm leading-6 text-slate-500">A customer timeline will bring together quotations, sales orders, invoices, payments, returns and internal notes from the connected modules.</p><div className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center"><p className="text-sm font-semibold text-slate-700">No customer activity available</p><p className="mt-1 text-xs text-slate-500">Activity history is not connected yet.</p></div></section>
}
