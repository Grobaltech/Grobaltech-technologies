import { Activity, ContactRound, LockKeyhole } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import CustomerSummaryCards from '../components/CustomerSummaryCards'
import CustomerDirectory from '../components/CustomerDirectory'
import CustomerCreditPanel from '../components/CustomerCreditPanel'
import CustomerActivityPanel from '../components/CustomerActivityPanel'

interface CustomersPageProps { workspace: BusinessSuiteTenantContext }

export default function CustomersPage({ workspace }: CustomersPageProps) {
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Business operations</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Customer management</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><Activity className="h-3.5 w-3.5" /> Workspace active</span></div>
    <CustomerSummaryCards />
    <CustomerDirectory />
    <div className="grid gap-5 xl:grid-cols-2"><CustomerCreditPanel /><CustomerActivityPanel /></div>
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" /><p><strong>Customer writes are disabled.</strong> Tenant-scoped customer tables, duplicate detection, role permissions, credit approval and Sales/POS integration must be verified before records can be created or changed.</p></div>
    <p className="flex items-center gap-2 text-xs text-slate-400"><ContactRound className="h-3.5 w-3.5" /> No sample customer profiles, credit limits or balances have been fabricated.</p>
  </div>
}
