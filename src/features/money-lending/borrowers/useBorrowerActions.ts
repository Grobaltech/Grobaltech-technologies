import type { FormEvent } from 'react'
import { createBorrower } from './services/borrowerService'
import { supabase } from '../../../lib/supabase'
import type { Borrower } from '../shared/types'

/** Borrower registration and Director-controlled KYC review actions. */
export function useBorrowerActions(context: any) {
 const { institution, userId, userRole, setShowBorrower, setBusy, setError, setMessage, b, setB, borrowerLocation, setBorrowerLocation, load } = context

 async function saveBorrower(e:FormEvent){
  e.preventDefault();if(!institution)return
  setBusy(true);setError('');setMessage('')
  const {error}=await createBorrower({institutionId:institution.id,userId,branchId:b.branch_id,fullName:b.full_name,phone:b.phone,email:b.email,nationalId:b.national_id,dateOfBirth:b.date_of_birth,sex:b.sex,occupation:b.occupation,employer:b.employer,monthlyIncome:b.monthly_income,district:borrowerLocation.district,address:borrowerLocation.address_line,locationDetails:borrowerLocation,nextOfKinName:b.next_name,nextOfKinPhone:b.next_phone,nextOfKinRelation:b.next_relation,guarantorName:b.guarantor_name,guarantorPhone:b.guarantor_phone,guarantorNationalId:b.guarantor_national_id,guarantorRelationship:b.guarantor_relationship,guarantorAddress:b.guarantor_address,guarantorOccupation:b.guarantor_occupation})
  if(error)setError(error.message);else{setMessage('Borrower registered successfully. The borrower is now awaiting Director KYC review.');setShowBorrower(false);setB({branch_id:'',full_name:'',phone:'',email:'',national_id:'',date_of_birth:'',sex:'',occupation:'',employer:'',monthly_income:'',district:'',address:'',next_name:'',next_phone:'',next_relation:'',guarantor_name:'',guarantor_phone:'',guarantor_national_id:'',guarantor_relationship:'',guarantor_address:'',guarantor_occupation:''});setBorrowerLocation({country:'Uganda',countryOther:'',district:'',county:'',sub_county:'',parish:'',village:'',address_line:''});await load()}
  setBusy(false)
 }

 async function reviewBorrower(borrower:Borrower,decision:'verified'|'rejected'){
  if(!institution)return
  if(userRole!=='director'){setError('Only the institution Director can approve or reject borrowers.');return}
  const note=decision==='rejected'?window.prompt('Reason for rejecting this borrower KYC record:'):window.prompt('Approval note (optional):')
  if(decision==='rejected'&&!note?.trim()){setError('A rejection reason is required.');return}
  setBusy(borrower.id);setError('');setMessage('')
  const {error}=await supabase.rpc('lending_review_borrower',{
   p_institution_id:institution.id,p_borrower_id:borrower.id,p_decision:decision,p_note:note?.trim()||null,
  })
  if(error)setError(error.message);else{setMessage(decision==='verified'?'Borrower approved and KYC verified.':'Borrower KYC rejected.');await load()}
  setBusy(false)
 }
 return { saveBorrower, reviewBorrower }
}
