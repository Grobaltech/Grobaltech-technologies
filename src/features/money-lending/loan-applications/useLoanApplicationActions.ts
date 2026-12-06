import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'
import { createLoanApplication, decideLoanApplication } from './services/loanApplicationService'

/** loan-applications domain actions extracted from the lending workspace. */
export function useLoanApplicationActions(context: any) {
 const {
 institution,userId,userRole,borrowers,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
} = context
 
 async function decideLoan(loan:any,decision:'approved'|'rejected'){
  if(!institution)return
  const note=window.prompt(decision==='approved'?'Approval note (optional):':'Reason for rejection:')
  if(decision==='rejected'&&!note?.trim()){setError('A rejection reason is required.');return}
  setBusy(loan.id);setError('');setMessage('')
  const {error}=await decideLoanApplication(institution.id,userId,loan.id,decision,note?.trim()||null)
  if(error)setError(error.message);else{setMessage(decision==='approved'?'Loan application approved.':'Loan application rejected.');await load()}
  setBusy(false)
 }

 async function saveLoan(e:FormEvent){
  e.preventDefault();if(!institution)return
  const p=products.find(x=>x.id===l.product_id)
  const amount=Number(l.principal)
  if(!p||amount<p.min_amount||amount>p.max_amount){setError('Choose a loan product and enter an amount within its approved range.');return}
  const interest=p.interest_method==='flat'?amount*Number(p.interest_rate)/100:amount*Number(p.interest_rate)/100
  const total=amount+interest
  const due=new Date(l.applied_on+'T12:00:00');due.setDate(due.getDate()+p.term_days)
  setBusy(true);setError('');setMessage('')
  const {error}=await createLoanApplication({institutionId:institution.id,userId,branchId:l.branch_id,borrowerId:l.borrower_id,productId:p.id,principal:amount,currencyCode:p.currency_code,interestAmount:interest,totalDue:total,appliedOn:l.applied_on,dueDate:due.toISOString().slice(0,10),purpose:l.purpose})
  if(error)setError(error.message);else{setMessage('Loan application recorded and queued for review.');setShowLoan(false);setTab('applications');await load()}
  setBusy(false)
 }
 return { decideLoan, saveLoan }
}
