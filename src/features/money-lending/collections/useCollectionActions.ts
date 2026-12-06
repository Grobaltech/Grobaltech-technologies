import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'

/** collections domain actions extracted from the lending workspace. */
export function useCollectionActions(context: any) {
 const {
 institution,userId,userRole,borrowers,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
} = context
 
 async function createFollowup(loan:any){
  if(!institution)return
  const followupDate=window.prompt('Follow-up date (YYYY-MM-DD)',new Date().toISOString().slice(0,10))
  if(!followupDate)return
  if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(followupDate)){setError('Enter the date as YYYY-MM-DD.');return}
  const channel=window.prompt('Contact channel: phone, sms, whatsapp, visit, email, other','phone')?.trim().toLowerCase()
  if(!channel)return
  if(!['phone','sms','whatsapp','visit','email','other'].includes(channel)){setError('Choose a supported contact channel.');return}
  const notes=window.prompt('Collection follow-up instructions or notes:')||''
  setBusy(loan.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_collection_followups').insert({institution_id:institution.id,loan_id:loan.id,followup_date:followupDate,channel,notes:notes.trim()||null,assigned_to:userId,created_by:userId})
  if(error)setError(error.message);else{setMessage('Collection follow-up scheduled.');await load()}
  setBusy(false)
 }

 async function completeFollowup(item:any){
  setBusy(item.id);setError('');setMessage('')
  const outcome=window.prompt('Outcome: no_answer, promised_payment, part_payment, dispute, rescheduled, refused, other','promised_payment')
  if(!outcome){setBusy(false);return}
  if(!['no_answer','promised_payment','part_payment','dispute','rescheduled','refused','other'].includes(outcome)){setError('Choose a supported outcome.');setBusy(false);return}
  const notes=window.prompt('Follow-up result / notes:',item.notes||'')||''
  const {error}=await supabase.from('lending_collection_followups').update({status:'completed',outcome,notes:notes.trim()||null,completed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',item.id).eq('institution_id',institution?.id)
  if(error)setError(error.message);else{setMessage('Follow-up marked completed.');await load()}
  setBusy(false)
 }

 async function assessLateFee(item:any){
  setBusy(item.id);setError('');setMessage('')
  const {data,error}=await supabase.rpc('lending_apply_late_fee',{p_institution_id:institution?.id,p_installment_id:item.id})
  if(error)setError(error.message);else{setMessage(Number(data)>0?'Late fee assessed: '+money(Number(data),item.loan?.currency_code||'UGX'):'No late fee was due or this instalment was already assessed.');await load()}
  setBusy(false)
 }

 function reminderText(item:any){
  const balance=Math.max(0,Number(item.principal_due)+Number(item.interest_due)+Number(item.penalty_amount)-Number(item.amount_paid))
  return 'Hello '+(item.loan?.borrower?.full_name||'Customer')+', this is a payment reminder from '+(institution?.name||'your lender')+'. Instalment '+item.installment_no+' for loan '+(item.loan?.application_number||'')+' was due on '+item.due_date+'. Outstanding instalment: '+money(balance,item.loan?.currency_code||'UGX')+'. Please contact us if you have already paid or need assistance.'
 }

 function sendReminder(item:any,channel:'sms'|'whatsapp'){
  const phone=String(item.loan?.borrower?.phone||'').replace(/[^0-9+]/g,'')
  if(!phone){setError('This borrower has no phone number saved.');return}
  const body=encodeURIComponent(reminderText(item))
  if(channel==='sms')window.location.href='sms:'+phone+'?body='+body
  else window.open('https://wa.me/'+phone.replace(/\D/g,'')+'?text='+body,'_blank','noopener,noreferrer')
 }
 return { createFollowup, completeFollowup, assessLateFee, reminderText, sendReminder }
}
