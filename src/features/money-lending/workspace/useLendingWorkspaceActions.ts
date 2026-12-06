import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { money } from '../shared/utils/format'
import { staffRoles } from '../shared/config'

/** Domain action orchestration for the lending workspace; UI rendering stays in the workspace. */
export function useLendingWorkspaceActions(context: any) {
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

 async function saveBranch(e:FormEvent){
  e.preventDefault();if(!institution)return
  if(!branchForm.name.trim()){setError('Enter a branch name.');return}
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_branches').insert({institution_id:institution.id,name:branchForm.name.trim(),branch_code:branchForm.branch_code.trim()||null,district:branchForm.district.trim()||null,address:branchForm.address.trim()||null,phone:branchForm.phone.trim()||null,email:branchForm.email.trim()||null,opened_on:branchForm.opened_on||null,manager_staff_id:branchForm.manager_staff_id||null,active:true})
  if(error)setError(error.message);else{setMessage('Branch created successfully.');setBranchForm({name:'',branch_code:'',district:'',address:'',phone:'',email:'',opened_on:'',manager_staff_id:''});await load()}
  setBusy(false)
 }
 async function toggleBranch(branch:any){
  setBusy(branch.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_branches').update({active:!branch.active}).eq('id',branch.id).eq('institution_id',institution?.id)
  if(error)setError(error.message);else{setMessage(branch.active?'Branch deactivated.':'Branch activated.');await load()}
  setBusy(false)
 }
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

 async function saveBorrower(e:FormEvent){
  e.preventDefault();if(!institution)return
  setBusy(true);setError('');setMessage('')
  const {error}=await createBorrower({institutionId:institution.id,userId,branchId:b.branch_id,fullName:b.full_name,phone:b.phone,email:b.email,nationalId:b.national_id,dateOfBirth:b.date_of_birth,sex:b.sex,occupation:b.occupation,employer:b.employer,monthlyIncome:b.monthly_income,district:b.district,address:b.address,nextOfKinName:b.next_name,nextOfKinPhone:b.next_phone,nextOfKinRelation:b.next_relation})
  if(error)setError(error.message);else{setMessage('Borrower registered successfully.');setShowBorrower(false);setB({branch_id:'',full_name:'',phone:'',email:'',national_id:'',date_of_birth:'',sex:'',occupation:'',employer:'',monthly_income:'',district:'',address:'',next_name:'',next_phone:'',next_relation:''});await load()}
  setBusy(false)
 }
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
 async function decideLoan(loan:any,decision:'approved'|'rejected'){
  if(!institution)return
  const note=window.prompt(decision==='approved'?'Approval note (optional):':'Reason for rejection:')
  if(decision==='rejected'&&!note?.trim()){setError('A rejection reason is required.');return}
  setBusy(loan.id);setError('');setMessage('')
  const {error}=await decideLoanApplication(institution.id,userId,loan.id,decision,note?.trim()||null)
  if(error)setError(error.message);else{setMessage(decision==='approved'?'Loan application approved.':'Loan application rejected.');await load()}
  setBusy(false)
 }
 async function disburseLoan(loan:any){
  if(!institution)return
  const method=window.prompt('Disbursement method: cash, mobile_money, bank, or other','mobile_money')?.trim().toLowerCase()
  if(!method)return
  if(!['cash','mobile_money','bank','other'].includes(method)){setError('Choose cash, mobile_money, bank or other.');return}
  const reference=window.prompt('Transaction / disbursement reference (optional):')||''
  if(method!=='cash'&&!reference.trim()){setError('Enter the bank or mobile money transaction reference.');return}
  if(!window.confirm('Confirm that '+money(Number(loan.principal),loan.currency_code)+' has been disbursed to this borrower?'))return
  setBusy(loan.id);setError('');setMessage('')
  const {data,error}=await supabase.rpc('lending_disburse_loan',{p_institution_id:institution.id,p_loan_id:loan.id,p_method:method,p_reference:reference.trim()||null})
  if(error)setError(error.message);else{setMessage('Loan disbursed and '+Number(data||0)+' repayment instalment(s) scheduled.');await load()}
  setBusy(false)
 }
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
 function escapePrint(value:any){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]||ch))}
 function printDocument(title:string,body:string){
  const popup=window.open('','_blank','width=900,height=700')
  if(!popup){setError('Allow pop-ups to print this document.');return}
  popup.document.write('<!doctype html><html><head><title>'+escapePrint(title)+'</title><style>body{font:14px Arial;margin:32px;color:#172033}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{padding:9px;border-bottom:1px solid #ddd;text-align:left}.muted{color:#667085;font-size:12px}.box{border:1px solid #ddd;padding:14px;margin:16px 0}</style></head><body>'+body+'</body></html>')
  popup.document.close();popup.focus();popup.print()
 }
 function printReceiptRecord(r:any){
  const body='<h1>'+escapePrint(institution?.name)+'</h1><p class="muted">PAYMENT RECEIPT</p><div class="box"><p><b>Receipt:</b> '+escapePrint(r.receipt_number||'—')+'</p><p><b>Borrower:</b> '+escapePrint(r.loan?.borrower?.full_name||'Borrower')+'</p><p><b>Loan:</b> '+escapePrint(r.loan?.application_number||'—')+'</p><p><b>Paid on:</b> '+escapePrint(new Date(r.paid_at).toLocaleString())+'</p><p><b>Method:</b> '+escapePrint(String(r.method||'').replaceAll('_',' '))+'</p><p><b>Reference:</b> '+escapePrint(r.provider_reference||'—')+'</p></div><h2>Amount received: '+escapePrint(money(Number(r.amount),r.loan?.currency_code||'UGX'))+'</h2><p style="margin-top:45px">Received by: ________________________</p>'
  printDocument('Payment receipt',body)
 }
 function printLoanStatement(loan:any){
  const payments=repayments.filter(r=>r.loan_id===loan.id).sort((a,b)=>new Date(a.paid_at).getTime()-new Date(b.paid_at).getTime())
  const rows=payments.map(r=>'<tr><td>'+escapePrint(new Date(r.paid_at).toLocaleDateString())+'</td><td>'+escapePrint(r.receipt_number||'—')+'</td><td>'+escapePrint(String(r.method||'').replaceAll('_',' '))+'</td><td>'+escapePrint(money(Number(r.amount),loan.currency_code))+'</td></tr>').join('')
  const body='<h1>'+escapePrint(institution?.name)+'</h1><p class="muted">BORROWER LOAN STATEMENT</p><div class="box"><p><b>Borrower:</b> '+escapePrint(loan.borrower?.full_name||'Borrower')+'</p><p><b>Phone:</b> '+escapePrint(loan.borrower?.phone||'—')+'</p><p><b>Loan application:</b> '+escapePrint(loan.application_number||'—')+'</p><p><b>Status:</b> '+escapePrint(loan.status)+'</p><p><b>Final due date:</b> '+escapePrint(loan.due_date)+'</p></div><table><tr><th>Principal</th><th>Total due</th><th>Paid</th><th>Outstanding</th></tr><tr><td>'+escapePrint(money(Number(loan.principal),loan.currency_code))+'</td><td>'+escapePrint(money(Number(loan.total_due),loan.currency_code))+'</td><td>'+escapePrint(money(Number(loan.amount_paid),loan.currency_code))+'</td><td>'+escapePrint(money(Number(loan.outstanding_balance),loan.currency_code))+'</td></tr></table><h2>Repayment history</h2><table><tr><th>Date</th><th>Receipt</th><th>Method</th><th>Amount</th></tr>'+(rows||'<tr><td colspan="4">No repayments recorded</td></tr>')+'</table>'
  printDocument('Loan statement',body)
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
 async function saveInspection(e:FormEvent){
  e.preventDefault();if(!institution||!reviewLoan)return
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_inspections').insert({institution_id:institution.id,loan_id:reviewLoan.id,officer_id:userId,visited_at:new Date().toISOString(),visit_location:inspection.visit_location||null,identity_verified:inspection.identity_verified,residence_verified:inspection.residence_verified,income_verified:inspection.income_verified,guarantor_contacted:inspection.guarantor_contacted,estimated_income:inspection.estimated_income?Number(inspection.estimated_income):null,findings:inspection.findings||null,recommendation:inspection.recommendation,recommended_amount:inspection.recommended_amount?Number(inspection.recommended_amount):null})
  if(error)setError(error.message);else{const {error:updateError}=await supabase.from('lending_loans').update({status:'inspected'}).eq('id',reviewLoan.id).eq('institution_id',institution.id).eq('status','pending');if(updateError)setError(updateError.message);else setMessage('Inspection saved and application marked as inspected.');setReviewLoan(null);await load()}
  setBusy(false)
 }
 async function saveLoan(e:FormEvent){
  e.preventDefault();if(!institution)return
  const p=products.find(x=>x.id===l.product_id)
  const amount=Number(l.principal)
  if(!p||amount<p.min_amount||amount>p.max_amount){setError('Choose a loan product and enter an amount within its approved range.');return}
  const interest=p.interest_method==='flat'?amount*Number(p.interest_rate)/100:amount*Number(p.interest_rate)/100
  const total=amount+interest
  const due=new Date(l.applied_on+'T12:00:00');due.setDate(due.getDate()+p.term_days)
  setBusy(true);setError('');setMessage('')
  const {error}=await createLoanApplication({institutionId:institution.id,userId,branchId:l.branch_id,borrowerId:l.borrower_id,productId:p.id,principal:amount,currencyCode:p.currency_code,interestAmount:interest,totalDue:total,appliedOn:l.applied_on,dueDate:due.toISOString().slice(0,10),purpose:l.purpose})
  if(error)setError(error.message);else{setMessage('Loan application recorded and queued for review.');setShowLoan(false);setTab('applications');await load()}
  setBusy(false)
 }

 return { saveExpense, reviewExpense, markExpensePaid, saveBranch, toggleBranch, saveJobApplication, updateJobStatus, hireApplicant, updateStaffStatus, saveDepartment, toggleDepartment, assignDepartment, saveEmployeeProfile, markAttendance, checkOutAttendance, createPayroll, updatePayrollItem, approvePayroll, payPayroll, saveBorrower, saveProduct, toggleProduct, decideLoan, disburseLoan, recordRepayment, createFollowup, completeFollowup, assessLateFee, escapePrint, printDocument, printReceiptRecord, printLoanStatement, reminderText, sendReminder, saveInspection, saveLoan }
}
