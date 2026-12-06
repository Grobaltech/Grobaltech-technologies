import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'

/** disbursements domain actions extracted from the lending workspace. */
export function useDisbursementActions(context: any) {
 const {
 institution,userId,userRole,borrowers,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
} = context
 
 async function disburseLoan(loan:any){
  if(!institution)return
  const method=window.prompt('Disbursement method: cash, mobile_money, bank, or other','mobile_money')?.trim().toLowerCase()
  if(!method)return
  if(!['cash','mobile_money','bank','other'].includes(method)){setError('Choose cash, mobile_money, bank or other.');return}
  const reference=window.prompt('Transaction / disbursement reference (optional):')||''
  if(method!=='cash'&&!reference.trim()){setError('Enter the bank or mobile money transaction reference.');return}
  if(!window.confirm('Confirm that '+money(Number(loan.principal),loan.currency_code)+' has been disbursed to this borrower?'))return
  setBusy(loan.id);setError('');setMessage('')
  const {data,error}=await supabase.rpc('lending_disburse_loan',{p_institution_id:institution.id,p_loan_id:loan.id,p_method:method,p_reference:reference.trim()||null})
  if(error)setError(error.message);else{setMessage('Loan disbursed and '+Number(data||0)+' repayment instalment(s) scheduled.');await load()}
  setBusy(false)
 }
 return { disburseLoan }
}
