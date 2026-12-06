import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'

/** hr domain actions extracted from the lending workspace. */
export function useHumanResourceActions(context: any) {
 const {
 institution,userId,userRole,borrowers,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
} = context
 
 async function saveJobApplication(e:FormEvent){
  e.preventDefault();if(!institution)return
  if(!jobForm.full_name.trim()||!jobForm.phone.trim()||!jobForm.position_applied){setError('Enter the applicant name, phone and position.');return}
  if(jobForm.resume_url.trim()&&!/^https?:\/\//i.test(jobForm.resume_url.trim())){setError('CV / résumé link must begin with http:// or https://.');return}
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_job_applications').insert({institution_id:institution.id,branch_id:jobForm.branch_id||null,full_name:jobForm.full_name.trim(),email:jobForm.email.trim()||null,phone:jobForm.phone.trim(),position_applied:jobForm.position_applied,experience_years:jobForm.experience_years?Number(jobForm.experience_years):null,education_level:jobForm.education_level.trim()||null,district:jobForm.district.trim()||null,address:jobForm.address.trim()||null,resume_url:jobForm.resume_url.trim()||null,created_by:userId})
  if(error)setError(error.message);else{setMessage('Recruitment application recorded.');setJobForm({full_name:'',email:'',phone:'',position_applied:'loans_officer',branch_id:'',experience_years:'',education_level:'',district:'',address:'',resume_url:''});await load()}
  setBusy(false)
 }

 async function updateJobStatus(app:any,status:string){
  if(!institution)return
  let interviewDate=app.interview_date||null
  if(status==='interview_scheduled'){const chosen=window.prompt('Interview date and time (YYYY-MM-DDTHH:MM)',interviewDate?String(interviewDate).slice(0,16):'');if(!chosen)return;interviewDate=new Date(chosen).toISOString()}
  const note=status==='rejected'?window.prompt('Reason / reviewer notes:')||'':app.reviewer_notes||''
  setBusy(app.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_job_applications').update({status,interview_date:interviewDate,reviewer_notes:note,reviewed_by:userId,updated_at:new Date().toISOString()}).eq('id',app.id).eq('institution_id',institution.id)
  if(error)setError(error.message);else{setMessage('Recruitment record updated.');await load()}
  setBusy(false)
 }

 async function hireApplicant(app:any){
  if(!institution||app.hired_staff_id)return
  const role=staffRoles.includes(String(app.position_applied).toLowerCase().replaceAll(' ','_'))?String(app.position_applied).toLowerCase().replaceAll(' ','_'):'other'
  if(!window.confirm('Create an employee record for '+app.full_name+' as '+String(app.position_applied).replaceAll('_',' ')+'? The employee will not receive system login access until an existing Grobaltech account is linked by an authorised administrator.'))return
  setBusy(app.id);setError('');setMessage('')
  const {data:employee,error:staffError}=await supabase.from('lending_staff_profiles').insert({institution_id:institution.id,user_id:null,branch_id:app.branch_id,full_name:app.full_name,phone:app.phone,email:app.email,role,employment_status:'probation',employment_type:'full_time',start_date:new Date().toISOString().slice(0,10),active:true}).select('id').single()
  if(staffError){setError(staffError.message);setBusy(false);return}
  const {error}=await supabase.from('lending_job_applications').update({status:'hired',hired_staff_id:employee.id,reviewed_by:userId,updated_at:new Date().toISOString()}).eq('id',app.id).eq('institution_id',institution.id)
  if(error)setError(error.message);else{setMessage('Applicant hired and employee record created. Login access remains unassigned until account linking.');await load()}
  setBusy(false)
 }

 async function updateStaffStatus(person:any,status:string){
  setBusy(person.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_staff_profiles').update({employment_status:status,active:status==='active'||status==='probation'}).eq('id',person.id).eq('institution_id',institution?.id)
  if(error)setError(error.message);else{setMessage('Employee status updated.');await load()}
  setBusy(false)
 }

 async function saveDepartment(form:any){
  if(!institution||!form.name?.trim())return
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_departments').insert({institution_id:institution.id,name:form.name.trim(),code:form.code.trim()||null,description:form.description.trim()||null,manager_staff_id:form.manager_staff_id||null,created_by:userId})
  if(error)setError(error.message);else{setMessage('Department created.');await load()}
  setBusy(false)
 }

 async function toggleDepartment(department:any){
  if(!institution)return
  setBusy(department.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_departments').update({active:!department.active,updated_at:new Date().toISOString()}).eq('id',department.id).eq('institution_id',institution.id)
  if(error)setError(error.message);else{setMessage(department.active?'Department deactivated.':'Department activated.');await load()}
  setBusy(false)
 }

 async function assignDepartment(person:any,departmentId:string){
  if(!institution)return
  setBusy(person.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_staff_profiles').update({department_id:departmentId||null}).eq('id',person.id).eq('institution_id',institution.id)
  if(error)setError(error.message);else{setMessage('Employee department updated.');await load()}
  setBusy(false)
 }

 async function saveEmployeeProfile(person:any,form:any){
  if(!institution)return
  const salary=Number(form.salary_amount)
  if(!Number.isFinite(salary)||salary<0){setError('Enter a valid non-negative salary amount.');return}
  if(form.contract_start_date&&form.contract_end_date&&form.contract_end_date<form.contract_start_date){setError('Contract end date cannot be before its start date.');return}
  setBusy(person.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_staff_profiles').update({employee_number:form.employee_number.trim()||null,job_title:form.job_title.trim()||null,salary_amount:salary,salary_currency:form.salary_currency,salary_frequency:form.salary_frequency,employment_type:form.employment_type,start_date:form.start_date||null,contract_start_date:form.contract_start_date||null,contract_end_date:form.contract_end_date||null}).eq('id',person.id).eq('institution_id',institution.id)
  if(error)setError(error.message);else{setMessage('Employee employment and salary details saved.');await load()}
  setBusy(false)
 }

 async function markAttendance(person:any,status:string){
  if(!institution)return
  const existing=attendance.find(row=>row.staff_id===person.id&&row.attendance_date===attendanceDate)
  const now=new Date().toISOString()
  setBusy(person.id);setError('');setMessage('')
  const payload={institution_id:institution.id,staff_id:person.id,attendance_date:attendanceDate,status,recorded_by:userId,updated_at:now,...(existing?{check_in_at:existing.check_in_at,check_out_at:existing.check_out_at}:{check_in_at:['present','late','half_day'].includes(status)?now:null,check_out_at:null})}
  const {error}=await supabase.from('lending_staff_attendance').upsert(payload,{onConflict:'institution_id,staff_id,attendance_date'})
  if(error)setError(error.message);else{setMessage('Attendance updated for '+person.full_name+'.');await load()}
  setBusy(false)
 }

 async function checkOutAttendance(record:any){
  if(!institution||record.check_out_at)return
  setBusy(record.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_staff_attendance').update({check_out_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',record.id).eq('institution_id',institution.id)
  if(error)setError(error.message);else{setMessage('Employee check-out recorded.');await load()}
  setBusy(false)
 }

 async function createPayroll(form:any){
  if(!institution)return
  if(!['director','accountant'].includes(userRole)){setError('Only the institution director or accountant can prepare payroll.');return}
  const eligible=staff.filter(person=>person.active&&Number(person.salary_amount)>0&&String(person.salary_currency||'UGX').toUpperCase()===form.currency_code)
  if(!eligible.length){setError('No active employees have a salary recorded in '+form.currency_code+'.');return}
  const periodStart=new Date(form.period_start+'T00:00:00Z')
  const periodEnd=new Date(form.period_end+'T00:00:00Z')
  const periodDays=Math.floor((periodEnd.getTime()-periodStart.getTime())/86400000)+1
  if(!Number.isFinite(periodDays)||periodDays<1){setError('Payroll period dates are invalid.');return}
  const salaryForPeriod=(person:any)=>{
   const amount=Number(person.salary_amount||0);const frequency=person.salary_frequency||'monthly'
   if(frequency==='daily')return Math.round(amount*periodDays*100)/100
   if(frequency==='weekly')return Math.round(amount*periodDays/7*100)/100
   let total=0
   for(let day=new Date(periodStart);day<=periodEnd;day.setUTCDate(day.getUTCDate()+1)){
    const daysInMonth=new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+1,0)).getUTCDate()
    total+=amount/daysInMonth
   }
   return Math.round(total*100)/100
  }
  const salaries=eligible.map(person=>({person,base_salary:salaryForPeriod(person)}))
  const gross=salaries.reduce((sum,row)=>sum+row.base_salary,0)
  if(!window.confirm('Create a draft payroll for '+eligible.length+' employees totalling '+money(gross,form.currency_code)+'?'))return
  setBusy(true);setError('');setMessage('')
  const {data:run,error:runError}=await supabase.from('lending_payroll_runs').insert({institution_id:institution.id,period_start:form.period_start,period_end:form.period_end,pay_date:form.pay_date,currency_code:form.currency_code,status:'draft',gross_total:gross,deductions_total:0,net_total:gross,prepared_by:userId}).select('id').single()
  if(runError){setError(runError.message);setBusy(false);return}
  const items=salaries.map(({person,base_salary})=>({institution_id:institution.id,payroll_run_id:run.id,staff_id:person.id,employee_name:person.full_name,employee_number:person.employee_number||null,role_title:person.job_title||person.role||null,base_salary,allowances:0,deductions:0,net_pay:base_salary}))
  const {error:itemError}=await supabase.from('lending_payroll_items').insert(items)
  if(itemError){await supabase.from('lending_payroll_runs').delete().eq('id',run.id).eq('institution_id',institution.id);setError(itemError.message)}
  else{setMessage('Draft payroll created. Review the employee amounts before approval.');await load()}
  setBusy(false)
 }

 async function updatePayrollItem(item:any,allowances:number,deductions:number){
  if(!institution||!['director','accountant'].includes(userRole))return
  if(!Number.isFinite(allowances)||!Number.isFinite(deductions)||allowances<0||deductions<0){setError('Enter valid non-negative allowances and deductions.');return}
  if(Number(item.base_salary)+allowances-deductions<0){setError('Deductions cannot exceed gross pay.');return}
  setBusy(item.id);setError('');setMessage('')
  const {error}=await supabase.rpc('lending_update_payroll_item',{p_payroll_item_id:item.id,p_allowances:allowances,p_deductions:deductions})
  if(error)setError(error.message);else{setMessage('Payroll item adjusted and run totals recalculated.');await load()}
  setBusy(false)
 }

 async function approvePayroll(run:any){
  if(!institution||!['director','accountant'].includes(userRole))return
  if(!window.confirm('Approve payroll for '+run.period_start+' to '+run.period_end+' totalling '+money(Number(run.net_total),run.currency_code)+'?'))return
  setBusy(run.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_payroll_runs').update({status:'approved',approved_by:userId,approved_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',run.id).eq('institution_id',institution.id).eq('status','draft')
  if(error)setError(error.message);else{setMessage('Payroll approved.');await load()}
  setBusy(false)
 }

 async function payPayroll(run:any,method:string,reference:string){
  if(!institution||!['director','accountant'].includes(userRole))return
  if(!window.confirm('Confirm that payroll of '+money(Number(run.net_total),run.currency_code)+' has been paid?'))return
  setBusy(run.id);setError('');setMessage('')
  const {error}=await supabase.rpc('lending_mark_payroll_paid',{p_payroll_run_id:run.id,p_payment_method:method,p_payment_reference:reference.trim()||null})
  if(error)setError(error.message);else{setMessage('Payroll payment recorded.');await load()}
  setBusy(false)
 }
 return { saveJobApplication, updateJobStatus, hireApplicant, updateStaffStatus, saveDepartment, toggleDepartment, assignDepartment, saveEmployeeProfile, markAttendance, checkOutAttendance, createPayroll, updatePayrollItem, approvePayroll, payPayroll }
}
