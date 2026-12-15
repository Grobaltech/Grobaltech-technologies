import { ArrowRight, FileText, PackageCheck, Receipt, RotateCcw, ClipboardCheck } from 'lucide-react'
import { purchaseWorkflowSteps } from '../config/purchases'

const icons = [FileText, ClipboardCheck, PackageCheck, Receipt, RotateCcw]

export default function PurchaseWorkflow() {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-4"><h3 className="font-bold text-slate-900">Purchase workflow</h3><p className="mt-1 text-sm text-slate-500">A controlled path from supplier quotation to returns</p></div><div className="grid gap-3 md:grid-cols-5">{purchaseWorkflowSteps.map((step, index) => { const Icon = icons[index]; return <div key={step.key} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="flex items-center justify-between"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-primary-700"><Icon className="h-4 w-4" /></span>{index < purchaseWorkflowSteps.length - 1 && <ArrowRight className="h-4 w-4 text-slate-300 md:hidden" />}</div><p className="mt-3 text-sm font-bold text-slate-800">{step.label}</p><p className="mt-1 text-xs leading-5 text-slate-500">{step.description}</p></div> })}</div></section>
}
