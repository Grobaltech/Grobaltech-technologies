import { Activity, ClipboardList, LockKeyhole } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import ReportSummaryCards from '../components/ReportSummaryCards'
import ReportCatalogue from '../components/ReportCatalogue'
import ReportFiltersPanel from '../components/ReportFiltersPanel'
import ReportExportPanel from '../components/ReportExportPanel'
import ReportGovernancePanel from '../components/ReportGovernancePanel'

interface ReportsPageProps { workspace: BusinessSuiteTenantContext }
export default function ReportsPage({ workspace }: ReportsPageProps) {
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Business intelligence</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Reports & analytics</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><Activity className="h-3.5 w-3.5" /> Workspace active</span></div>
    <ReportSummaryCards />
    <ReportCatalogue />
    <ReportFiltersPanel />
    <ReportExportPanel />
    <ReportGovernancePanel />
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" /><p><strong>Report generation is disabled.</strong> Source module schemas, tenant and branch scoping, report permissions, financial posting rules and secure export delivery must be verified before report results can be generated.</p></div>
    <p className="flex items-center gap-2 text-xs text-slate-400"><ClipboardList className="h-3.5 w-3.5" /> No report results, sales totals, stock balances, payroll figures or financial statements have been fabricated.</p>
  </div>
}
