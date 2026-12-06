import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'

/** expenses domain actions extracted from the lending workspace. */
export function useExpenseActions(context: any) {
 const {
 institution,userId,userRole,borrowers,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
} = context
 
 async function saveExpense(e:FormEvent){
  e.preventDefault();if(!institution)return
  const amount=Number(expenseForm.amount)
  if(!expenseForm.description.trim()||!Number.isFinite(amount)||amount<=0){setError('Enter an expense description and a valid amount greater than zero.');return}
  if(expenseForm.receipt_url.trim()&&!/^https?:\/\//i.test(expenseForm.receipt_url.trim())){setError('Receipt link must begin with http:// or https://.');return}
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_expenses').insert({institution_id:institution.id,branch_id:expenseForm.branch_id||null,expense_date:expenseForm.expense_date,category:expenseForm.category,description:expenseForm.description.trim(),payee:expenseForm.payee.trim()||null,amount,currency_code:expenseForm.currency_code.toUpperCase(),payment_method:expenseForm.payment_method,payment_reference:expenseForm.payment_reference.trim()||null,receipt_url:expenseForm.receipt_url.trim()||null,notes:expenseForm.notes.trim()||null,created_by:userId,status:'pending'})
  if(error)setError(error.message);else{setMessage('Expense recorded and submitted for approval.');setShowExpense(false);setExpenseForm({expense_date:new Date().toISOString().slice(0,10),branch_id:'',category:'other',description:'',payee:'',amount:'',currency_code:'UGX',payment_method:'cash',payment_reference:'',receipt_url:'',notes:''});await load()}
  setBusy(false)
 }

 async function reviewExpense(expense:any,decision:'approved'|'rejected'){
  if(!institution)return
  if(expense.created_by===userId&&decision==='approved'){setError('For separation of duties, you cannot approve an expense you recorded.');return}
  const note=decision==='rejected'?window.prompt('Reason for rejecting this expense:'):null
  if(decision==='rejected'&&!note?.trim())return
  setBusy(expense.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_expenses').update({status:decision,approved_by:decision==='approved'?userId:null,approved_at:decision==='approved'?new Date().toISOString():null,notes:decision==='rejected'?[expense.notes,note].filter(Boolean).join(' | '):expense.notes,updated_at:new Date().toISOString()}).eq('id',expense.id).eq('institution_id',institution.id).eq('status','pending')
  if(error)setError(error.message);else{setMessage(decision==='approved'?'Expense approved.':'Expense rejected.');await load()}
  setBusy(false)
 }

 async function markExpensePaid(expense:any){
  if(!institution)return
  if(!window.confirm('Confirm payment of '+money(Number(expense.amount),expense.currency_code)+' for '+expense.description+'?'))return
  setBusy(expense.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_expenses').update({status:'paid',paid_by:userId,paid_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',expense.id).eq('institution_id',institution.id).eq('status','approved')
  if(error)setError(error.message);else{setMessage('Expense marked as paid.');await load()}
  setBusy(false)
 }
 return { saveExpense, reviewExpense, markExpensePaid }
}
