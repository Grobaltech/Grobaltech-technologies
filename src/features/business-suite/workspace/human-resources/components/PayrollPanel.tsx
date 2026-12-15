import { Wallet } from 'lucide-react'

const steps = ['Set payroll period and eligible employees', 'Calculate gross pay, allowances and overtime', 'Apply configured statutory and other deductions', 'Review and approve payroll run', 'Record payment and issue payslips']
export default function PayrollPanel() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center gap-2"><Wallet className="h-5 w-5 text-primary-700" /><div><h3 className="font-bold text-slate-900">Payroll & payslips</h3><p className="text-xs text-slate-500">Controlled payroll preparation and settlement</p></div></div>
    <ol className="mt-4 space-y-2">{steps.map((step, index) => <li key={step} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-primary-700">{index + 1}</span><span className="text-sm leading-6 text-slate-700">{step}</span></li>)}</ol>
    <p className="mt-3 text-xs leading-5 text-slate-500">Payroll calculations must be configurable for the tenant's jurisdiction, contracts, tax rules and approved deductions. No statutory rates are assumed here.</p>
  </section>
}
