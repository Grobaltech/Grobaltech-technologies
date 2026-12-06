import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'

/** inspections domain actions extracted from the lending workspace. */
export function useInspectionActions(context: any) {
 const {
 institution,userId,userRole,borrowers,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
} = context
 
 async function saveInspection(e:FormEvent){
  e.preventDefault();if(!institution||!reviewLoan)return
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_inspections').insert({institution_id:institution.id,loan_id:reviewLoan.id,officer_id:userId,visited_at:new Date().toISOString(),visit_location:inspection.visit_location||null,identity_verified:inspection.identity_verified,residence_verified:inspection.residence_verified,income_verified:inspection.income_verified,guarantor_contacted:inspection.guarantor_contacted,estimated_income:inspection.estimated_income?Number(inspection.estimated_income):null,findings:inspection.findings||null,recommendation:inspection.recommendation,recommended_amount:inspection.recommended_amount?Number(inspection.recommended_amount):null})
  if(error)setError(error.message);else{const {error:updateError}=await supabase.from('lending_loans').update({status:'inspected'}).eq('id',reviewLoan.id).eq('institution_id',institution.id).eq('status','pending');if(updateError)setError(updateError.message);else setMessage('Inspection saved and application marked as inspected.');setReviewLoan(null);await load()}
  setBusy(false)
 }
 return { saveInspection }
}
