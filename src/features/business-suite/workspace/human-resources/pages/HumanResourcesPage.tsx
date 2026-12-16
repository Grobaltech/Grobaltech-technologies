import { Activity, ClipboardList, LockKeyhole } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import HRSummaryCards from '../components/HRSummaryCards'
import EmployeeDirectoryPanel from '../components/EmployeeDirectoryPanel'
import HRStructurePanel from '../components/HRStructurePanel'
import AttendanceLeavePanel from '../components/AttendanceLeavePanel'
import PayrollPanel from '../components/PayrollPanel'

interface HumanResourcesPageProps { workspace: BusinessSuiteTenantContext }

export default function HumanResourcesPage({ workspace }: HumanResourcesPageProps) {
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">People management</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Human Resources & Payroll</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><Activity className="h-3.5 w-3.5" /> Workspace active</span></div>
    <HRSummaryCards />
    <EmployeeDirectoryPanel />
    <HRStructurePanel />
    <AttendanceLeavePanel />
    <PayrollPanel />
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" /><p><strong>HR and payroll actions are disabled.</strong> Employee privacy, tenant RLS, role permissions, attendance rules, leave approvals, payroll calculations, statutory configuration and accounting integration must be verified before records or payments can be processed.</p></div>
    <p className="flex items-center gap-2 text-xs text-slate-400"><ClipboardList className="h-3.5 w-3.5" /> No sample employees, attendance, leave balances, payroll totals or payslips have been fabricated.</p>
  </div>
}
