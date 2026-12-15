import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'

/** branches domain actions extracted from the lending workspace. */
export function useBranchActions(context: any) {
 const { institution, branchForm, setBranchForm, setBusy, setError, setMessage, load } = context
 
 async function saveBranch(e:FormEvent){
  e.preventDefault();if(!institution)return
  if(!branchForm.name.trim()){setError('Enter a branch name.');return}
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_branches').insert({institution_id:institution.id,name:branchForm.name.trim(),branch_code:branchForm.branch_code.trim()||null,district:branchForm.location_details.district.trim()||branchForm.district.trim()||null,address:branchForm.location_details.address_line.trim()||branchForm.address.trim()||null,location_details:branchForm.location_details,phone:branchForm.phone.trim()||null,email:branchForm.email.trim()||null,opened_on:branchForm.opened_on||null,manager_staff_id:branchForm.manager_staff_id||null,active:true})
  if(error)setError(error.message);else{setMessage('Branch created successfully.');setBranchForm({name:'',branch_code:'',district:'',address:'',location_details:{country:'Uganda',countryOther:'',district:'',county:'',sub_county:'',parish:'',village:'',address_line:''},phone:'',email:'',opened_on:'',manager_staff_id:''});await load()}
  setBusy(false)
 }

 async function toggleBranch(branch:any){
  setBusy(branch.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_branches').update({active:!branch.active}).eq('id',branch.id).eq('institution_id',institution?.id)
  if(error)setError(error.message);else{setMessage(branch.active?'Branch deactivated.':'Branch activated.');await load()}
  setBusy(false)
 }
 return { saveBranch, toggleBranch }
}
