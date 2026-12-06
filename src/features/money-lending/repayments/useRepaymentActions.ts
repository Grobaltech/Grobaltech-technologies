import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'

/** repayments domain actions extracted from the lending workspace. */
export function useRepaymentActions(context: any) {
 const {
 institution,userId,userRole,borrowers,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
} = context
 
 async function recordRepayment(loan:any){
  if(!institution)return
  const raw=window.prompt('Repayment amount ('+loan.currency_code+'). Outstanding: '+money(Number(loan.outstanding_balance),loan.currency_code))
  if(raw===null)return
  const amount=Number(raw)
  if(!Number.isFinite(amount)||amount<=0){setError('Enter a valid repayment amount greater than zero.');return}
  const method=window.prompt('Payment method: cash, mobile_money, bank, or other','cash')?.trim().toLowerCase()
  if(!method)return
  if(!['cash','mobile_money','bank','other'].includes(method)){setError('Choose cash, mobile_money, bank or other.');return}
  const provider=method==='mobile_money'?window.prompt('Mobile money provider (e.g. MTN or Airtel):')||'':method==='bank'?window.prompt('Bank name:')||'':''
  const reference=window.prompt('Payment transaction reference (optional):')||''
  const note=window.prompt('Payment note (optional):')||''
  setBusy(loan.id);setError('');setMessage('')
  const {data,error}=await supabase.rpc('lending_record_repayment',{p_institution_id:institution.id,p_loan_id:loan.id,p_amount:amount,p_method:method,p_provider:provider,p_provider_reference:reference.trim()||null,p_note:note.trim()||null})
  if(error)setError(error.message);else{
   const receipt=Array.isArray(data)?data[0]:data
   setMessage('Repayment recorded. Receipt '+(receipt?.receipt_number||'created')+'. Outstanding balance: '+money(Number(receipt?.outstanding_balance??(Number(loan.outstanding_balance)-amount)),loan.currency_code)+'.')
   await load()
  }
  setBusy(false)
 }

 return { recordRepayment, printReceiptRecord, printLoanStatement }
}
