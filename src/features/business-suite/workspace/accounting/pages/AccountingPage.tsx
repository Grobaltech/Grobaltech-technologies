import { Activity,ClipboardList,LockKeyhole } from 'lucide-react'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import AccountingSummaryCards from '../components/AccountingSummaryCards'
import ChartOfAccountsPanel from '../components/ChartOfAccountsPanel'
import JournalEntriesPanel from '../components/JournalEntriesPanel'
import CashBankPanel from '../components/CashBankPanel'
import ExpensesPanel from '../components/ExpensesPanel'
import TaxCompliancePanel from '../components/TaxCompliancePanel'
import FinancialReportsPanel from '../components/FinancialReportsPanel'
interface AccountingPageProps {workspace:BusinessSuiteTenantContext}
export default function AccountingPage({workspace}:AccountingPageProps){
 return <div className="space-y-5">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Financial management</p><h2 className="mt-1 text-2xl font-extrabold text-slate-900">Accounting</h2><p className="mt-1 text-sm text-slate-500">{workspace.companyName}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><Activity className="h-3.5 w-3.5"/> Workspace active</span></div>
  <AccountingSummaryCards/><ChartOfAccountsPanel/><JournalEntriesPanel/><CashBankPanel/><ExpensesPanel workspace={workspace}/><TaxCompliancePanel workspace={workspace}/><FinancialReportsPanel/>
  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0"/><p><strong>Ledger posting and final tax calculations remain disabled.</strong> Expense, obligation and reserve registers capture records and evidence; they do not post journal entries, file returns, move money or certify deductible amounts.</p></div>
  <p className="flex items-center gap-2 text-xs text-slate-400"><ClipboardList className="h-3.5 w-3.5"/> No sample balances, journals, expenses, cash positions or financial statements have been fabricated.</p>
 </div>
}
