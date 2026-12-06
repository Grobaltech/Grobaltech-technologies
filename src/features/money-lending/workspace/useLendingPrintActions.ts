import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'

/** printing domain actions extracted from the lending workspace. */
export function useLendingPrintActions(context: any) {
 const {
 institution,userId,userRole,borrowers,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
} = context
 
 function escapePrint(value:any){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]||ch))}

 function printDocument(title:string,body:string){
  const popup=window.open('','_blank','width=900,height=700')
  if(!popup){setError('Allow pop-ups to print this document.');return}
  popup.document.write('<!doctype html><html><head><title>'+escapePrint(title)+'</title><style>body{font:14px Arial;margin:32px;color:#172033}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{padding:9px;border-bottom:1px solid #ddd;text-align:left}.muted{color:#667085;font-size:12px}.box{border:1px solid #ddd;padding:14px;margin:16px 0}</style></head><body>'+body+'</body></html>')
  popup.document.close();popup.focus();popup.print()
 }
 function printReceiptRecord(r:any){
  const body='<h1>'+escapePrint(institution?.name)+'</h1><p class="muted">PAYMENT RECEIPT</p><div class="box"><p><b>Receipt:</b> '+escapePrint(r.receipt_number||'—')+'</p><p><b>Borrower:</b> '+escapePrint(r.loan?.borrower?.full_name||'Borrower')+'</p><p><b>Loan:</b> '+escapePrint(r.loan?.application_number||'—')+'</p><p><b>Paid on:</b> '+escapePrint(new Date(r.paid_at).toLocaleString())+'</p><p><b>Method:</b> '+escapePrint(String(r.method||'').replaceAll('_',' '))+'</p><p><b>Reference:</b> '+escapePrint(r.provider_reference||'—')+'</p></div><h2>Amount received: '+escapePrint(money(Number(r.amount),r.loan?.currency_code||'UGX'))+'</h2><p style="margin-top:45px">Received by: ________________________</p>'
  printDocument('Payment receipt',body)
 }

 function printLoanStatement(loan:any){
  const payments=repayments.filter(r=>r.loan_id===loan.id).sort((a,b)=>new Date(a.paid_at).getTime()-new Date(b.paid_at).getTime())
  const rows=payments.map(r=>'<tr><td>'+escapePrint(new Date(r.paid_at).toLocaleDateString())+'</td><td>'+escapePrint(r.receipt_number||'—')+'</td><td>'+escapePrint(String(r.method||'').replaceAll('_',' '))+'</td><td>'+escapePrint(money(Number(r.amount),loan.currency_code))+'</td></tr>').join('')
  const body='<h1>'+escapePrint(institution?.name)+'</h1><p class="muted">BORROWER LOAN STATEMENT</p><div class="box"><p><b>Borrower:</b> '+escapePrint(loan.borrower?.full_name||'Borrower')+'</p><p><b>Phone:</b> '+escapePrint(loan.borrower?.phone||'—')+'</p><p><b>Loan application:</b> '+escapePrint(loan.application_number||'—')+'</p><p><b>Status:</b> '+escapePrint(loan.status)+'</p><p><b>Final due date:</b> '+escapePrint(loan.due_date)+'</p></div><table><tr><th>Principal</th><th>Total due</th><th>Paid</th><th>Outstanding</th></tr><tr><td>'+escapePrint(money(Number(loan.principal),loan.currency_code))+'</td><td>'+escapePrint(money(Number(loan.total_due),loan.currency_code))+'</td><td>'+escapePrint(money(Number(loan.amount_paid),loan.currency_code))+'</td><td>'+escapePrint(money(Number(loan.outstanding_balance),loan.currency_code))+'</td></tr></table><h2>Repayment history</h2><table><tr><th>Date</th><th>Receipt</th><th>Method</th><th>Amount</th></tr>'+(rows||'<tr><td colspan="4">No repayments recorded</td></tr>')+'</table>'
  printDocument('Loan statement',body)
 }

 return { escapePrint, printDocument, printReceiptRecord, printLoanStatement }
}
