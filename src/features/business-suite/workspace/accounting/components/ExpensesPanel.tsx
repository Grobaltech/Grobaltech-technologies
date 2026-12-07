import { ReceiptText } from 'lucide-react'

export default function ExpensesPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><ReceiptText className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Expense management</h3><p className="text-xs text-slate-500">Capture, classify, approve and pay expenses</p></div></div>
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
      <div className="grid grid-cols-[1fr_1fr] bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500"><span>Expense workflow</span><span>Control</span></div>
      {['Draft expense capture', 'Account and tax classification', 'Approval and supporting documents', 'Payment and ledger posting'].map((step, index) => <div key={step} className="grid grid-cols-[1fr_1fr] gap-3 border-t border-slate-100 px-4 py-3 text-sm"><span className="text-slate-700">{step}</span><span className="text-slate-500">{index === 0 ? 'Entry form pending' : 'Not connected'}</span></div>)}
    </div>
  </section>
}
