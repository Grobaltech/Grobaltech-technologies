import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'
import type { Institution, Borrower, Product } from '../shared/types'
import { input, card, staffRoles, expenseCategories } from '../shared/config'
import { money } from '../shared/utils/format'
import { ArrowLeft, Loader2 } from 'lucide-react'
import BorrowerList from '../borrowers/BorrowerList'
import LoanProductList from '../loan-products/LoanProductList'
import BranchManagement from '../branches/BranchManagement'
import CollectionsManagement from '../collections/CollectionsManagement'
import RepaymentRegister from '../repayments/RepaymentRegister'
import ExpenseManagement from '../expenses/ExpenseManagement'

export default function LendingOperations(){
 const navigate=useNavigate()
 const [institution,setInstitution]=useState<Institution|null>(null)
 const [userId,setUserId]=useState('')
 const [userRole,setUserRole]=useState('')
 const [borrowers,setBorrowers]=useState<Borrower[]>([])
 const [products,setProducts]=useState<Product[]>([])
 const [loans,setLoans]=useState<any[]>([])
 const [repayments,setRepayments]=useState<any[]>([])
 const [monthlyCollected,setMonthlyCollected]=useState<any[]>([])
 const [installments,setInstallments]=useState<any[]>([])
 const [followups,setFollowups]=useState<any[]>([])
 const [expenses,setExpenses]=useState<any[]>([])
 const [branches,setBranches]=useState<any[]>([])
 const [staff,setStaff]=useState<any[]>([])
 const [jobApplications,setJobApplications]=useState<any[]>([])
 const [branchForm,setBranchForm]=useState({name:'',branch_code:'',district:'',address:'',phone:'',email:'',opened_on:'',manager_staff_id:''})
 const [jobForm,setJobForm]=useState({full_name:'',email:'',phone:'',position_applied:'loans_officer',branch_id:'',experience_years:'',education_level:'',district:'',address:'',resume_url:''})
 const [showExpense,setShowExpense]=useState(false)
 const [expenseStatus,setExpenseStatus]=useState('all')
 const [expenseCategory,setExpenseCategory]=useState('all')
 const [expenseForm,setExpenseForm]=useState({expense_date:new Date().toISOString().slice(0,10),branch_id:'',category:'other',description:'',payee:'',amount:'',currency_code:'UGX',payment_method:'cash',payment_reference:'',receipt_url:'',notes:''})
 const [tab,setTab]=useState<'borrowers'|'applications'|'collections'|'products'|'expenses'|'hr'|'branches'>('borrowers')
 const [search,setSearch]=useState('')
 const [showBorrower,setShowBorrower]=useState(false)
 const [showLoan,setShowLoan]=useState(false)
 const [showProduct,setShowProduct]=useState(false)
 const [reviewLoan,setReviewLoan]=useState<any|null>(null)
 const [inspection,setInspection]=useState({visit_location:'',identity_verified:false,residence_verified:false,income_verified:false,guarantor_contacted:false,estimated_income:'',findings:'',recommendation:'approve',recommended_amount:''})
 const [p,setP]=useState({name:'',description:'',min_amount:'',max_amount:'',currency_code:'UGX',term_days:'30',interest_method:'flat',interest_rate:'0',repayment_frequency:'bullet',grace_period_days:'0',late_fee_type:'none',late_fee_value:'0'})
 const [busy,setBusy]=useState<string | boolean>(false)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const [b,setB]=useState({branch_id:'',full_name:'',phone:'',email:'',national_id:'',date_of_birth:'',sex:'',occupation:'',employer:'',monthly_income:'',district:'',address:'',next_name:'',next_phone:'',next_relation:''})
 const [l,setL]=useState({branch_id:'',borrower_id:'',product_id:'',principal:'',purpose:'',applied_on:new Date().toISOString().slice(0,10)})
 async function load(){
  setError('')
  const {data:auth}=await supabase.auth.getUser()
  if(!auth.user){navigate('/features/money-lending/login',{replace:true});return}
  setUserId(auth.user.id)
  const {data:member,error:memberError}=await supabase.from('lending_members').select('institution_id,role').eq('user_id',auth.user.id).eq('active',true).limit(1).maybeSingle()
  if(memberError){setError(memberError.message);return}
  if(!member){setError('This account is not assigned to an active lending institution.');return}
  setUserRole(member.role||'')
  const {data:inst,error:instError}=await supabase.from('lending_institutions').select('id,name,slug,status').eq('id',member.institution_id).maybeSingle()
  if(instError||!inst){setError(instError?.message||'Institution not found');return}
  setInstitution(inst as Institution)
  const [br,pr]=await Promise.all([
   supabase.from('lending_borrowers').select('id,borrower_number,full_name,phone,email,district,branch_id,kyc_status').eq('institution_id',inst.id).order('created_at',{ascending:false}),
   supabase.from('lending_loan_products').select('id,name,min_amount,max_amount,currency_code,term_days,interest_method,interest_rate,repayment_frequency,grace_period_days,late_fee_type,late_fee_value,active').eq('institution_id',inst.id).order('name')
  ])
  if(br.error)setError(br.error.message);else setBorrowers((br.data||[]) as Borrower[])
  if(pr.error)setError(pr.error.message);else setProducts((pr.data||[]) as Product[])
  const {data:loanRows,error:loanError}=await supabase.from('lending_loans').select('id,branch_id,application_number,borrower_id,product_id,principal,currency_code,interest_amount,total_due,amount_paid,outstanding_balance,applied_on,due_date,status,purpose,decision_note,disbursed_at,disbursement_method,disbursement_reference,created_at,borrower:lending_borrowers(full_name,phone,borrower_number),product:lending_loan_products(name)').eq('institution_id',inst.id).order('created_at',{ascending:false})
  if(loanError)setError(loanError.message);else setLoans((loanRows||[]) as any[])
  const {data:repaymentRows,error:repaymentError}=await supabase.from('lending_repayments').select('id,loan_id,amount,method,provider,provider_reference,receipt_number,paid_at,note,loan:lending_loans(application_number,currency_code,borrower:lending_borrowers(full_name,phone,borrower_number))').eq('institution_id',inst.id).order('paid_at',{ascending:false}).limit(1000)
  if(repaymentError)setError(repaymentError.message);else setRepayments((repaymentRows||[]) as any[])
  const now=new Date();const monthStart=new Date(now.getFullYear(),now.getMonth(),1).toISOString();const nextMonth=new Date(now.getFullYear(),now.getMonth()+1,1).toISOString()
  const {data:monthRows,error:monthError}=await supabase.from('lending_repayments').select('amount,loan:lending_loans(currency_code)').eq('institution_id',inst.id).gte('paid_at',monthStart).lt('paid_at',nextMonth)
  if(monthError)setError(monthError.message);else setMonthlyCollected((monthRows||[]) as any[])
  const [scheduleResult,followupResult]=await Promise.all([
   supabase.from('lending_loan_installments').select('id,loan_id,installment_no,due_date,principal_due,interest_due,penalty_amount,amount_paid,status,loan:lending_loans(application_number,currency_code,borrower:lending_borrowers(full_name,phone))').eq('institution_id',inst.id).order('due_date'),
   supabase.from('lending_collection_followups').select('id,loan_id,installment_id,assigned_to,followup_date,channel,outcome,notes,status,created_at,loan:lending_loans(application_number,borrower:lending_borrowers(full_name,phone))').eq('institution_id',inst.id).order('followup_date',{ascending:true}).limit(150)
  ])
  if(scheduleResult.error)setError(scheduleResult.error.message);else setInstallments((scheduleResult.data||[]) as any[])
  if(followupResult.error)setError(followupResult.error.message);else setFollowups((followupResult.data||[]) as any[])
  const [expenseResult,branchResult,staffResult,jobResult]=await Promise.all([
   supabase.from('lending_expenses').select('id,expense_date,branch_id,category,description,payee,amount,currency_code,payment_method,payment_reference,receipt_url,status,notes,created_by,approved_by,approved_at,paid_by,paid_at,created_at').eq('institution_id',inst.id).order('expense_date',{ascending:false}).limit(1000),
   supabase.from('lending_branches').select('id,name,branch_code,district,address,phone,email,active,opened_on,manager_staff_id').eq('institution_id',inst.id).order('name'),
   supabase.from('lending_staff_profiles').select('id,user_id,branch_id,full_name,phone,email,role,employment_status,employment_type,start_date,salary_amount,salary_currency,active').eq('institution_id',inst.id).order('full_name'),
   supabase.from('lending_job_applications').select('id,branch_id,full_name,email,phone,position_applied,experience_years,education_level,district,address,resume_url,application_date,interview_date,status,interview_notes,reviewer_notes,hired_staff_id').eq('institution_id',inst.id).order('application_date',{ascending:false})
  ])
  if(expenseResult.error)setError(expenseResult.error.message);else setExpenses((expenseResult.data||[]) as any[])
  if(branchResult.error)setError(branchResult.error.message);else setBranches(branchResult.data||[])
  if(staffResult.error)setError(staffResult.error.message);else setStaff(staffResult.data||[])
  if(jobResult.error)setError(jobResult.error.message);else setJobApplications(jobResult.data||[])
 }
 useEffect(()=>{void load()},[])
 const visible=useMemo(()=>borrowers.filter(x=>(x.full_name+' '+x.phone+' '+(x.borrower_number||'')).toLowerCase().includes(search.toLowerCase())),[borrowers,search])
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
 async function saveBorrower(e:FormEvent){
  e.preventDefault();if(!institution)return
  setBusy(true);setError('');setMessage('')
  const {error}=await supabase.from('lending_borrowers').insert({institution_id:institution.id,branch_id:b.branch_id||null,full_name:b.full_name.trim(),phone:b.phone.trim(),email:b.email.trim()||null,national_id:b.national_id.trim()||null,date_of_birth:b.date_of_birth||null,sex:b.sex||null,occupation:b.occupation.trim()||null,employer:b.employer.trim()||null,monthly_income:b.monthly_income?Number(b.monthly_income):null,district:b.district.trim()||null,address:b.address.trim()||null,next_of_kin:b.next_name?{name:b.next_name,phone:b.next_phone,relationship:b.next_relation}: {},kyc_status:'pending',created_by:userId})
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
  const {error}=await supabase.from('lending_loans').update({status:decision,decision_note:note?.trim()||null,approved_by:decision==='approved'?userId:null,approved_at:decision==='approved'?new Date().toISOString():null}).eq('id',loan.id).eq('institution_id',institution.id).in('status',['pending','inspected'])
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
  const {error}=await supabase.from('lending_loans').insert({institution_id:institution.id,branch_id:l.branch_id||null,borrower_id:l.borrower_id,product_id:p.id,principal:amount,currency_code:p.currency_code,interest_amount:interest,fees_amount:0,total_due:total,amount_paid:0,outstanding_balance:total,applied_on:l.applied_on,due_date:due.toISOString().slice(0,10),status:'pending',channel:'manual',purpose:l.purpose.trim()||null,application_data:{submitted_from:'institution_workspace'},created_by:userId})
  if(error)setError(error.message);else{setMessage('Loan application recorded and queued for review.');setShowLoan(false);setTab('applications');await load()}
  setBusy(false)
 }
 if(!institution&&!error)return <main className="min-h-screen grid place-items-center text-slate-500"><Loader2 className="animate-spin mr-2"/>Loading lending operations…</main>
 return <main className="min-h-screen bg-slate-50"><header className="border-b bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5"><div><Link to="/features/money-lending/workspace" className="text-xs font-bold text-primary-600">MONEY LENDING</Link><h1 className="mt-1 text-xl font-extrabold">{institution?.name||'Lending workspace'}</h1></div><button onClick={()=>void supabase.auth.signOut().then(()=>navigate('/features/money-lending'))} className="text-sm font-semibold">Sign out</button></div></header>
 <div className="mx-auto max-w-7xl px-4 py-7"><Link to="/features/money-lending/workspace" className="inline-flex items-center gap-2 text-sm text-primary-700"><ArrowLeft size={16}/> Overview</Link>
 {error&&<p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{message&&<p role="status" className="mt-4 rounded-xl bg-primary-50 p-3 text-sm text-primary-700">{message}</p>}
 {institution&&<><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-slate-500">Operations</p><h2 className="text-3xl font-extrabold">Borrowers & loan applications</h2><p className="mt-1 text-sm text-slate-500">Records are restricted to your lending institution.</p></div><div className="flex gap-2"><button onClick={()=>{setShowBorrower(true);setShowLoan(false)}} className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white">+ Register borrower</button><button onClick={()=>{setShowLoan(true);setShowBorrower(false);setShowProduct(false)}} disabled={!borrowers.length||!products.some(x=>x.active)} className="rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-sm font-bold text-primary-700 disabled:opacity-40">+ New loan application</button><button onClick={()=>{setShowProduct(true);setShowBorrower(false);setShowLoan(false);setShowExpense(false)}} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700">+ Loan product</button>{['director','branch_manager','loans_officer','cashier'].includes(userRole)&&<button onClick={()=>{setShowExpense(true);setShowBorrower(false);setShowLoan(false);setShowProduct(false);setTab('expenses')}} className="rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-sm font-bold text-primary-700">+ Record expense</button>}</div></div>
<section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><div className={card}><p className="text-xs font-semibold text-slate-500">Borrowers</p><p className="mt-2 text-2xl font-extrabold">{borrowers.length}</p></div><div className={card}><p className="text-xs font-semibold text-slate-500">Active loans</p><p className="mt-2 text-2xl font-extrabold">{loans.filter(x=>['disbursed','partially_repaid','overdue'].includes(x.status)).length}</p></div><div className={card}><p className="text-xs font-semibold text-slate-500">Overdue instalments</p><p className="mt-2 text-2xl font-extrabold text-rose-600">{installments.filter(x=>x.status!=='paid'&&x.due_date<new Date().toISOString().slice(0,10)).length}</p></div><div className={card}><p className="text-xs font-semibold text-slate-500">Pending follow-ups</p><p className="mt-2 text-2xl font-extrabold">{followups.filter(x=>x.status==='pending').length}</p></div></section><section className={card+' mt-4'}><h3 className="font-bold">Collections performance · {new Date().toLocaleString('en-UG',{month:'long',year:'numeric'})}</h3><p className="text-xs text-slate-500">Scheduled instalments compared with payments received this month</p>{(()=>{const currencies=Array.from(new Set([...installments.map(x=>x.loan?.currency_code||'UGX'),...monthlyCollected.map(x=>x.loan?.currency_code||'UGX')])) as string[];return currencies.map(currency=>{const start=new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString().slice(0,10);const end=new Date(new Date().getFullYear(),new Date().getMonth()+1,1).toISOString().slice(0,10);const expected=installments.filter(x=>x.due_date>=start&&x.due_date<end&&(x.loan?.currency_code||'UGX')===currency).reduce((sum,x)=>sum+Number(x.principal_due)+Number(x.interest_due)+Number(x.penalty_amount),0);const actual=monthlyCollected.filter(x=>(x.loan?.currency_code||'UGX')===currency).reduce((sum,x)=>sum+Number(x.amount),0);return <div key={currency} className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Expected · {currency}</p><p className="mt-1 text-lg font-bold">{money(expected,currency)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Collected · {currency}</p><p className="mt-1 text-lg font-bold">{money(actual,currency)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Collection rate</p><p className="mt-1 text-lg font-bold">{expected>0?Math.round(actual/expected*100)+'%':'—'}</p></div></div>})})()}</section>
 <div className="mt-6 flex gap-2 border-b"><button onClick={()=>setTab('borrowers')} className={'px-4 py-3 text-sm font-bold '+(tab==='borrowers'?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>Borrowers ({borrowers.length})</button><button onClick={()=>setTab('applications')} className={'px-4 py-3 text-sm font-bold '+(tab==='applications'?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>Loan applications</button><button onClick={()=>setTab('collections')} className={'px-4 py-3 text-sm font-bold '+(tab==='collections'?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>Collections & schedules ({installments.length})</button><button onClick={()=>setTab('products')} className={'px-4 py-3 text-sm font-bold '+(tab==='products'?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>Loan products ({products.length})</button><button onClick={()=>setTab('branches')} className={'whitespace-nowrap px-4 py-3 text-sm font-bold '+(tab==='branches'?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>Branches ({branches.length})</button><button onClick={()=>setTab('hr')} className={'whitespace-nowrap px-4 py-3 text-sm font-bold '+(tab==='hr'?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>Human resources ({staff.length})</button><button onClick={()=>setTab('expenses')} className={'whitespace-nowrap px-4 py-3 text-sm font-bold '+(tab==='expenses'?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>Expenses ({expenses.length})</button></div>
 <ExpenseManagement card={card} showExpense={showExpense} tab={tab} input={input} expenseForm={expenseForm} expenses={expenses} branches={branches} busy={busy} expenseStatus={expenseStatus} expenseCategory={expenseCategory} expenseCategories={expenseCategories} userRole={userRole} userId={userId} onExpenseFormChange={setExpenseForm} onClose={() => setShowExpense(false)} onSaveExpense={saveExpense} onExpenseStatusChange={setExpenseStatus} onExpenseCategoryChange={setExpenseCategory} onReviewExpense={(expense, status) => void reviewExpense(expense, status)} onMarkExpensePaid={(expense) => void markExpensePaid(expense)} />{showBorrower&&<form onSubmit={saveBorrower} className={card+' mt-5'}><h3 className="text-lg font-extrabold">Register a loan applicant / borrower</h3><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-xs font-bold">Branch<select className={input} value={b.branch_id} onChange={e=>setB(v=>({...v,branch_id:e.target.value}))}><option value="">Head office / not assigned</option>{branches.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>{[['Full name *','full_name'],['Phone number *','phone'],['Email','email'],['National ID / NIN','national_id'],['Date of birth','date_of_birth'],['Occupation','occupation'],['Employer / business','employer'],['Monthly income (UGX)','monthly_income'],['District','district'],['Residential address','address']].map(([label,key])=><label key={key} className="text-xs font-bold">{label}<input required={key==='full_name'||key==='phone'} type={key==='date_of_birth'?'date':key==='monthly_income'?'number':'text'} min={key==='monthly_income'?'0':undefined} className={input} value={(b as any)[key]} onChange={e=>setB(v=>({...v,[key]:e.target.value}))}/></label>)}<label className="text-xs font-bold">Sex<select className={input} value={b.sex} onChange={e=>setB(v=>({...v,sex:e.target.value}))}><option value="">Select</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></label><label className="text-xs font-bold">Next of kin name<input className={input} value={b.next_name} onChange={e=>setB(v=>({...v,next_name:e.target.value}))}/></label><label className="text-xs font-bold">Next of kin phone<input className={input} value={b.next_phone} onChange={e=>setB(v=>({...v,next_phone:e.target.value}))}/></label><label className="text-xs font-bold">Relationship<input className={input} value={b.next_relation} onChange={e=>setB(v=>({...v,next_relation:e.target.value}))}/></label></div><div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy?'Saving…':'Save borrower'}</button><button type="button" onClick={()=>setShowBorrower(false)} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div></form>}
 {reviewLoan&&<form onSubmit={saveInspection} className={card+' mt-5'}><h3 className="text-lg font-extrabold">Field inspection · {reviewLoan.borrower?.full_name||'Loan applicant'}</h3><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold">Visit location<input className={input} value={inspection.visit_location} onChange={e=>setInspection(v=>({...v,visit_location:e.target.value}))}/></label><label className="text-xs font-bold">Estimated monthly income<input type="number" min="0" className={input} value={inspection.estimated_income} onChange={e=>setInspection(v=>({...v,estimated_income:e.target.value}))}/></label><label className="text-xs font-bold">Recommended amount<input type="number" min="0" className={input} value={inspection.recommended_amount} onChange={e=>setInspection(v=>({...v,recommended_amount:e.target.value}))}/></label><label className="text-xs font-bold">Recommendation<select className={input} value={inspection.recommendation} onChange={e=>setInspection(v=>({...v,recommendation:e.target.value}))}><option value="approve">Recommend approval</option><option value="review">Further review</option><option value="decline">Recommend decline</option></select></label><div className="grid grid-cols-2 gap-2 sm:col-span-2">{([['identity_verified','Identity verified'],['residence_verified','Residence verified'],['income_verified','Income verified'],['guarantor_contacted','Guarantor contacted']] as const).map(([key,label])=><label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={inspection[key]} onChange={e=>setInspection(v=>({...v,[key]:e.target.checked}))}/>{label}</label>)}</div><label className="text-xs font-bold sm:col-span-2">Findings and notes<textarea rows={3} className={input} value={inspection.findings} onChange={e=>setInspection(v=>({...v,findings:e.target.value}))}/></label></div><div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy?'Saving…':'Save inspection'}</button><button type="button" onClick={()=>setReviewLoan(null)} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div></form>}
 {showProduct&&<form onSubmit={saveProduct} className={card+' mt-5'}><h3 className="text-lg font-extrabold">Create loan product</h3><p className="mt-1 text-sm text-slate-500">Configure a product offered by this institution. Database permissions restrict product management to authorised managers.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-xs font-bold">Product name *<input required className={input} value={p.name} onChange={e=>setP(v=>({...v,name:e.target.value}))}/></label><label className="text-xs font-bold">Currency *<select className={input} value={p.currency_code} onChange={e=>setP(v=>({...v,currency_code:e.target.value}))}><option value="UGX">UGX — Uganda Shillings</option><option value="USD">USD — US Dollars</option><option value="KES">KES — Kenya Shillings</option><option value="TZS">TZS — Tanzania Shillings</option></select></label><label className="text-xs font-bold">Minimum amount *<input required type="number" min="1" className={input} value={p.min_amount} onChange={e=>setP(v=>({...v,min_amount:e.target.value}))}/></label><label className="text-xs font-bold">Maximum amount *<input required type="number" min="1" className={input} value={p.max_amount} onChange={e=>setP(v=>({...v,max_amount:e.target.value}))}/></label><label className="text-xs font-bold">Loan term (days) *<input required type="number" min="1" className={input} value={p.term_days} onChange={e=>setP(v=>({...v,term_days:e.target.value}))}/></label><label className="text-xs font-bold">Interest method *<select className={input} value={p.interest_method} onChange={e=>setP(v=>({...v,interest_method:e.target.value}))}><option value="flat">Flat rate</option><option value="reducing_balance">Reducing balance</option><option value="fixed_fee">Fixed fee</option></select></label><label className="text-xs font-bold">Interest rate (%) *<input required type="number" min="0" step="0.01" className={input} value={p.interest_rate} onChange={e=>setP(v=>({...v,interest_rate:e.target.value}))}/></label><label className="text-xs font-bold">Repayment frequency<select className={input} value={p.repayment_frequency} onChange={e=>setP(v=>({...v,repayment_frequency:e.target.value}))}><option value="bullet">One payment at end</option><option value="weekly">Weekly</option><option value="biweekly">Every two weeks</option><option value="monthly">Monthly</option></select></label><label className="text-xs font-bold">Grace period (days)<input type="number" min="0" max="365" className={input} value={p.grace_period_days} onChange={e=>setP(v=>({...v,grace_period_days:e.target.value}))}/></label><label className="text-xs font-bold">Late fee type<select className={input} value={p.late_fee_type} onChange={e=>setP(v=>({...v,late_fee_type:e.target.value}))}><option value="none">No late fee</option><option value="fixed">Fixed amount</option><option value="percentage">Percentage of overdue instalment</option></select></label><label className="text-xs font-bold">Late fee value<input type="number" min="0" step="0.01" className={input} value={p.late_fee_value} onChange={e=>setP(v=>({...v,late_fee_value:e.target.value}))}/></label><label className="text-xs font-bold sm:col-span-2">Description<input className={input} value={p.description} onChange={e=>setP(v=>({...v,description:e.target.value}))}/></label></div><div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy?'Saving…':'Save product'}</button><button type="button" onClick={()=>setShowProduct(false)} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div></form>}
 {showLoan&&<form onSubmit={saveLoan} className={card+' mt-5'}><h3 className="text-lg font-extrabold">Create loan application</h3><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold">Borrower *<select required className={input} value={l.borrower_id} onChange={e=>setL(v=>({...v,borrower_id:e.target.value}))}><option value="">Select borrower</option>{borrowers.map(x=><option key={x.id} value={x.id}>{x.full_name} · {x.phone}</option>)}</select></label><label className="text-xs font-bold">Loan product *<select required className={input} value={l.product_id} onChange={e=>setL(v=>({...v,product_id:e.target.value}))}><option value="">Select product</option>{products.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name} ({money(x.min_amount,x.currency_code)}–{money(x.max_amount,x.currency_code)})</option>)}</select></label><label className="text-xs font-bold">Branch<select className={input} value={l.branch_id} onChange={e=>setL(v=>({...v,branch_id:e.target.value}))}><option value="">Head office / not assigned</option>{branches.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="text-xs font-bold">Amount requested *<input required type="number" min="1" className={input} value={l.principal} onChange={e=>setL(v=>({...v,principal:e.target.value}))}/></label><label className="text-xs font-bold">Application date *<input required type="date" className={input} value={l.applied_on} onChange={e=>setL(v=>({...v,applied_on:e.target.value}))}/></label><label className="text-xs font-bold sm:col-span-2">Loan purpose<textarea className={input} rows={3} value={l.purpose} onChange={e=>setL(v=>({...v,purpose:e.target.value}))}/></label></div><p className="mt-3 text-xs text-slate-500">Applications are saved as pending. Approval and disbursement are separate controlled steps.</p><div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy?'Saving…':'Submit application'}</button><button type="button" onClick={()=>setShowLoan(false)} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div></form>}
 {(tab==='borrowers'||tab==='applications')&&(tab==='borrowers'?<BorrowerList borrowers={borrowers} branches={branches} search={search} onSearchChange={setSearch} cardClass={card} />:<section className={card+' mt-5'}><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Loan application register</h3><span className="text-xs text-slate-500">{loans.length} total · {loans.filter(x=>x.status==='pending').length} awaiting review</span></div>{loans.length?<div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Application</th><th className="p-3">Borrower</th><th className="p-3">Product</th><th className="p-3">Requested</th><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3">Action</th><th className="p-3">Statement</th></tr></thead><tbody>{loans.map(x=><tr key={x.id} className="border-t align-top"><td className="p-3 font-semibold">{x.application_number||x.id.slice(0,8)}</td><td className="p-3">{x.borrower?.full_name||'Borrower'}<div className="text-xs text-slate-500">{x.borrower?.phone}</div></td><td className="p-3">{x.product?.name||'—'}</td><td className="p-3">{money(Number(x.principal),x.currency_code)}</td><td className="p-3">{x.applied_on}</td><td className="p-3 capitalize">{(['disbursed','partially_repaid'].includes(x.status)&&x.due_date<new Date().toISOString().slice(0,10)?'overdue':x.status).replaceAll('_',' ')}<div className="text-xs text-slate-500">{['disbursed','partially_repaid','overdue'].includes(x.status)?'Outstanding: '+money(Number(x.outstanding_balance),x.currency_code):''}</div></td><td className="p-3"><div className="flex flex-wrap gap-1">{(x.status==='pending'||x.status==='inspected')&&<><button disabled={busy===x.id} onClick={()=>void decideLoan(x,'approved')} className="rounded-lg border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-700">Approve</button><button disabled={busy===x.id} onClick={()=>void decideLoan(x,'rejected')} className="rounded-lg border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700">Reject</button><button onClick={()=>{setReviewLoan(x);setInspection({visit_location:'',identity_verified:false,residence_verified:false,income_verified:false,guarantor_contacted:false,estimated_income:'',findings:'',recommendation:'approve',recommended_amount:String(x.principal)})}} className="rounded-lg border px-2 py-1 text-xs font-semibold">Inspect</button></>}{x.status==='approved'&&['director','branch_manager'].includes(userRole)&&<button disabled={busy===x.id} onClick={()=>void disburseLoan(x)} className="rounded-lg border border-primary-200 px-2 py-1 text-xs font-semibold text-primary-700">Disburse</button>}{['disbursed','partially_repaid','overdue'].includes(x.status)&&<button disabled={busy===x.id} onClick={()=>void recordRepayment(x)} className="rounded-lg border border-emerald-200 px-2 py-1 text-xs font-semibold text-emerald-700">Record repayment</button>}</div></td><td className="p-3"><button onClick={()=>printLoanStatement(x)} className="rounded-lg border px-2 py-1 text-xs font-semibold">Print statement</button></td></tr>)}</tbody></table></div>:<div className="py-10 text-center"><p className="font-semibold">No loan applications yet</p><p className="mt-1 text-sm text-slate-500">Register a borrower, create a loan product and submit an application.</p></div>}</section>)}{tab==='applications'&&<RepaymentRegister repayments={repayments} cardClass={card} onPrintReceipt={printReceiptRecord} />}}{tab==='collections'&&<CollectionsManagement cardClass={card} installments={installments} followups={followups} loans={loans} busy={busy} userRole={userRole} onAssessLateFee={(item) => void assessLateFee(item)} onCreateFollowup={(loan) => void createFollowup(loan)} onSendReminder={sendReminder} onCompleteFollowup={(item) => void completeFollowup(item)} />{tab==='products'&&<LoanProductList products={products} busy={busy} cardClass={card} onToggle={(product) => void toggleProduct(product)} />}</>}

 {tab==='branches'&&<BranchManagement branches={branches} staff={staff} branchForm={branchForm} busy={busy} inputClass={input} cardClass={card} onFormChange={setBranchForm} onSubmit={saveBranch} onToggle={(branch) => void toggleBranch(branch)} />}
 {tab==='hr'&&<><section className={card+' mt-5'}><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">Recruitment & job applicants</h3><p className="text-xs text-slate-500">Capture applicants, shortlist candidates, schedule interviews and record hiring decisions.</p></div><span className="text-xs text-slate-500">{jobApplications.filter(x=>!['hired','rejected','withdrawn'].includes(x.status)).length} in pipeline</span></div><form onSubmit={saveJobApplication} className="mt-4 rounded-xl bg-slate-50 p-4"><h4 className="font-semibold">Register a job applicant</h4><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-xs font-bold">Applicant full name *<input required className={input} value={jobForm.full_name} onChange={e=>setJobForm(v=>({...v,full_name:e.target.value}))}/></label><label className="text-xs font-bold">Phone *<input required className={input} value={jobForm.phone} onChange={e=>setJobForm(v=>({...v,phone:e.target.value}))}/></label><label className="text-xs font-bold">Email<input type="email" className={input} value={jobForm.email} onChange={e=>setJobForm(v=>({...v,email:e.target.value}))}/></label><label className="text-xs font-bold">Position applied for *<select className={input} value={jobForm.position_applied} onChange={e=>setJobForm(v=>({...v,position_applied:e.target.value}))}>{staffRoles.map(r=><option key={r} value={r}>{r.replaceAll('_',' ')}</option>)}</select></label><label className="text-xs font-bold">Branch<select className={input} value={jobForm.branch_id} onChange={e=>setJobForm(v=>({...v,branch_id:e.target.value}))}><option value="">Head office / not assigned</option>{branches.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="text-xs font-bold">Experience (years)<input type="number" min="0" step="0.5" className={input} value={jobForm.experience_years} onChange={e=>setJobForm(v=>({...v,experience_years:e.target.value}))}/></label><label className="text-xs font-bold">Education level<input className={input} value={jobForm.education_level} onChange={e=>setJobForm(v=>({...v,education_level:e.target.value}))}/></label><label className="text-xs font-bold">District<input className={input} value={jobForm.district} onChange={e=>setJobForm(v=>({...v,district:e.target.value}))}/></label><label className="text-xs font-bold">CV / résumé URL<input type="url" className={input} value={jobForm.resume_url} onChange={e=>setJobForm(v=>({...v,resume_url:e.target.value}))} placeholder="https://..."/></label></div><button disabled={Boolean(busy)} className="mt-3 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white">Save applicant</button></form>{jobApplications.length?<div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Applicant</th><th className="p-3">Position / branch</th><th className="p-3">Experience</th><th className="p-3">Applied</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>{jobApplications.map(app=><tr key={app.id} className="border-t align-top"><td className="p-3 font-semibold">{app.full_name}<div className="text-xs text-slate-500">{app.phone} · {app.email||'No email'}</div>{app.resume_url&&<a className="text-xs text-primary-700 underline" href={app.resume_url} target="_blank" rel="noreferrer">View CV / résumé</a>}</td><td className="p-3 capitalize">{String(app.position_applied).replaceAll('_',' ')}<div className="text-xs text-slate-500">{branches.find(x=>x.id===app.branch_id)?.name||'Head office'}</div></td><td className="p-3">{app.experience_years??'—'} yrs<div className="text-xs text-slate-500">{app.education_level||''}</div></td><td className="p-3">{app.application_date}</td><td className="p-3 capitalize">{String(app.status).replaceAll('_',' ')}{app.interview_date&&<div className="text-xs text-slate-500">{new Date(app.interview_date).toLocaleString()}</div>}</td><td className="p-3"><div className="flex flex-wrap gap-1">{app.status==='received'&&<button disabled={busy===app.id} onClick={()=>void updateJobStatus(app,'shortlisted')} className="rounded-lg border px-2 py-1 text-xs">Shortlist</button>}{['shortlisted','interview_scheduled'].includes(app.status)&&<button disabled={busy===app.id} onClick={()=>void updateJobStatus(app,'interview_scheduled')} className="rounded-lg border px-2 py-1 text-xs">Schedule interview</button>}{app.status==='interview_scheduled'&&<button disabled={busy===app.id} onClick={()=>void updateJobStatus(app,'interviewed')} className="rounded-lg border px-2 py-1 text-xs">Interviewed</button>}{['shortlisted','interview_scheduled','interviewed','offered'].includes(app.status)&&<><button disabled={busy===app.id} onClick={()=>void updateJobStatus(app,'offered')} className="rounded-lg border px-2 py-1 text-xs">Make offer</button><button disabled={busy===app.id} onClick={()=>void hireApplicant(app)} className="rounded-lg bg-primary-600 px-2 py-1 text-xs font-semibold text-white">Hire</button></>}{!['hired','rejected','withdrawn'].includes(app.status)&&<button disabled={busy===app.id} onClick={()=>void updateJobStatus(app,'rejected')} className="rounded-lg border border-rose-200 px-2 py-1 text-xs text-rose-700">Reject</button>}</div></td></tr>)}</tbody></table></div>:<p className="py-8 text-center text-sm text-slate-500">No recruitment applicants recorded yet.</p>}</section><section className={card+' mt-5'}><div className="flex items-center justify-between"><h3 className="font-bold">Employee register</h3><span className="text-xs text-slate-500">{staff.filter(x=>x.active).length} active profiles</span></div>{staff.length?<div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Employee</th><th className="p-3">Role</th><th className="p-3">Branch</th><th className="p-3">Employment</th><th className="p-3">System access</th><th className="p-3">Action</th></tr></thead><tbody>{staff.map(person=><tr key={person.id} className="border-t"><td className="p-3 font-semibold">{person.full_name}<div className="text-xs text-slate-500">{person.phone||'No phone'} · {person.email||'No email'}</div></td><td className="p-3 capitalize">{String(person.role||'staff').replaceAll('_',' ')}</td><td className="p-3">{branches.find(x=>x.id===person.branch_id)?.name||'Head office'}</td><td className="p-3 capitalize">{String(person.employment_status||'active').replaceAll('_',' ')}</td><td className="p-3">{person.user_id?'Account linked':'Not linked'}</td><td className="p-3">{person.employment_status!=='terminated'&&<select aria-label={'Employment status for '+person.full_name} className="rounded-lg border p-1.5 text-xs" value={person.employment_status||'active'} onChange={e=>void updateStaffStatus(person,e.target.value)}><option value="active">Active</option><option value="probation">Probation</option><option value="on_leave">On leave</option><option value="suspended">Suspended</option><option value="terminated">Terminated</option></select>}</td></tr>)}</tbody></table></div>:<p className="py-8 text-center text-sm text-slate-500">Hired employees will appear here.</p>}<p className="mt-3 text-xs text-slate-500">Employee records are separate from login accounts. A hired employee must be linked to an existing authenticated user and assigned a lending role before accessing the system.</p></section></>}
 </div></main>
}
