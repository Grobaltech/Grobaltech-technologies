import { ShieldCheck, Wallet } from 'lucide-react'

export default function CustomerCreditPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-2"><Wallet className="h-5 w-5 text-primary-700" /><h3 className="font-bold text-slate-900">Customer credit control</h3></div><p className="mt-2 text-sm leading-6 text-slate-500">Credit accounts should be enabled only after approval, with per-customer limits and account balances reconciled against posted invoices and payments.</p><div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-700" /> Credit limits and balances are read-only until accounting integration and approval permissions are verified.</div></section>
}
