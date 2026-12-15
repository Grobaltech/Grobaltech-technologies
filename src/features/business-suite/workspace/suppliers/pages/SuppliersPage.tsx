import { LockKeyhole, Truck } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import SupplierSummaryCards from '../components/SupplierSummaryCards'
import SupplierDirectory from '../components/SupplierDirectory'
import SupplierPaymentTermsPanel from '../components/SupplierPaymentTermsPanel'
import SupplierInvoicesPanel from '../components/SupplierInvoicesPanel'
import SupplierPerformancePanel from '../components/SupplierPerformancePanel'

interface SuppliersPageProps { workspace: BusinessSuiteTenantContext }

export default function SuppliersPage({ workspace }: SuppliersPageProps) {
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Business operations</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Supplier management</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div><span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">Setup in progress</span></div>
    <SupplierSummaryCards />
    <SupplierDirectory />
    <div className="grid gap-5 xl:grid-cols-2"><SupplierPaymentTermsPanel /><SupplierInvoicesPanel /></div>
    <SupplierPerformancePanel />
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" /><p><strong>Supplier writes are disabled.</strong> Tenant-scoped supplier tables, duplicate checks, purchase-order matching, payable calculations and accounting permissions must be verified before records can be created or changed.</p></div>
    <p className="flex items-center gap-2 text-xs text-slate-400"><Truck className="h-3.5 w-3.5" /> No sample supplier profiles, invoices, payments or payable balances have been fabricated.</p>
  </div>
}
