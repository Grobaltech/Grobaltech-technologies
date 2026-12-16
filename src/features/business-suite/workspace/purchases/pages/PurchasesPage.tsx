import { Activity, ClipboardList, LockKeyhole } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import PurchaseSummaryCards from '../components/PurchaseSummaryCards'
import PurchaseWorkflow from '../components/PurchaseWorkflow'
import PurchaseOrderTable from '../components/PurchaseOrderTable'
import SupplierInvoicePanel from '../components/SupplierInvoicePanel'

interface PurchasesPageProps { workspace: BusinessSuiteTenantContext }

export default function PurchasesPage({ workspace }: PurchasesPageProps) {
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Business operations</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Purchases & procurement</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"><Activity className="h-3.5 w-3.5" /> Setup in progress</span></div>
    <PurchaseSummaryCards />
    <PurchaseWorkflow />
    <PurchaseOrderTable workspace={workspace} />
    <SupplierInvoicePanel />
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" /><p><strong>Purchase register is connected.</strong> Existing purchase records are tenant-scoped and searchable. Creating purchase documents and receiving goods remain disabled until the atomic purchase-to-stock workflow is implemented.</p></div>
    <p className="flex items-center gap-2 text-xs text-slate-400"><ClipboardList className="h-3.5 w-3.5" /> No sample suppliers, orders, invoices, balances or payments have been fabricated.</p>
  </div>
}
