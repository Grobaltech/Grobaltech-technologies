import type { FormEvent } from 'react'
import { createBorrower } from './services/borrowerService'

/** borrowers domain actions extracted from the lending workspace. */
export function useBorrowerActions(context: any) {
 const { institution, userId, setShowBorrower, setBusy, error, setError, message, setMessage, b, setB, load } = context
 
 async function saveBorrower(e:FormEvent){
  e.preventDefault();if(!institution)return
  setBusy(true);setError('');setMessage('')
  const {error}=await createBorrower({institutionId:institution.id,userId,branchId:b.branch_id,fullName:b.full_name,phone:b.phone,email:b.email,nationalId:b.national_id,dateOfBirth:b.date_of_birth,sex:b.sex,occupation:b.occupation,employer:b.employer,monthlyIncome:b.monthly_income,district:b.district,address:b.address,nextOfKinName:b.next_name,nextOfKinPhone:b.next_phone,nextOfKinRelation:b.next_relation})
  if(error)setError(error.message);else{setMessage('Borrower registered successfully.');setShowBorrower(false);setB({branch_id:'',full_name:'',phone:'',email:'',national_id:'',date_of_birth:'',sex:'',occupation:'',employer:'',monthly_income:'',district:'',address:'',next_name:'',next_phone:'',next_relation:''});await load()}
  setBusy(false)
 }
 return { saveBorrower }
}
