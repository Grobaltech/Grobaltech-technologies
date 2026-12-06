import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'
import type { Product } from '../shared/types'

/** loan-products domain actions extracted from the lending workspace. */
export function useLoanProductActions(context: any) {
 const {
 institution,userId,userRole,borrowers,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
} = context
 
 async function saveProduct(e:FormEvent){
  e.preventDefault();if(!institution)return
  const min=Number(p.min_amount),max=Number(p.max_amount),days=Number(p.term_days),rate=Number(p.interest_rate)
  if(!p.name.trim()||min<=0||max<min||days<=0||rate<0){setError('Enter a product name, valid amount range, positive loan term and non-negative interest rate.');return}
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_loan_products').insert({institution_id:institution.id,name:p.name.trim(),description:p.description.trim()||null,min_amount:min,max_amount:max,currency_code:p.currency_code.toUpperCase(),term_days:days,interest_method:p.interest_method,interest_rate:rate,repayment_frequency:p.repayment_frequency,grace_period_days:Number(p.grace_period_days),late_fee_type:p.late_fee_type,late_fee_value:Number(p.late_fee_value),fees:{},active:true})
  if(error)setError(error.message);else{setMessage('Loan product created successfully.');setShowProduct(false);setP({name:'',description:'',min_amount:'',max_amount:'',currency_code:'UGX',term_days:'30',interest_method:'flat',interest_rate:'0',repayment_frequency:'bullet',grace_period_days:'0',late_fee_type:'none',late_fee_value:'0'});await load()}
  setBusy(false)
 }

 async function toggleProduct(product:Product){
  setBusy(product.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_loan_products').update({active:!product.active}).eq('id',product.id).eq('institution_id',institution?.id)
  if(error)setError(error.message);else{setMessage(product.active?'Loan product deactivated.':'Loan product activated.');await load()}
  setBusy('')
 }
 return { saveProduct, toggleProduct }
}
