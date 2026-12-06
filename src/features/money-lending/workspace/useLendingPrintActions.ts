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
 return { escapePrint, printDocument }
}
