import { CalendarClock, ShieldCheck } from 'lucide-react'

export default function SupplierPaymentTermsPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><CalendarClock className="h-5 w-5 text-primary-700" /><h3 className="font-bold text-slate-900">Payment terms</h3></div><p className="mt-2 text-sm leading-6 text-slate-500">Record agreed settlement terms such as prepaid, cash on delivery, or approved 7, 15, 30 and 60-day terms. Custom terms should retain their approval history.</p><div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-700" /> Payment terms are reference data only until supplier approval and purchase-payment permissions are connected.</div></section>
}
