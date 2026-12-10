import { supabase } from '../../../../lib/supabase'

export type SchoolFeeItem = { id:string; name:string; amount:number; currency_code:string; due_date:string|null; active:boolean; academic_year_id:string|null; class_id:string|null; student_category:'all'|'boarder'|'day' }
export type SchoolFeePayment = { id:string; student_id:string; fee_item_id:string; assessment_id:string; receipt_no:string; amount:number; currency_code:string; paid_on:string; payment_method:string; reference:string|null }
export type SchoolFeeAssessment = { id:string; student_id:string; fee_item_id:string; term_id:string; amount:number; currency_code:string; status:string; due_date:string|null }
export type SchoolExpense = { id:string; expense_date:string; category:string; description:string; amount:number; currency_code:string; payee:string|null; payment_method:string; reference:string|null; is_recurring:boolean; period_label:string|null; notes:string|null; is_demo_data:boolean }
export type FeeTerm = { id:string; academic_year_id:string; number:number; starts_on:string; ends_on:string; status:string }
export type FeeAcademicYear = { id:string; name:string; starts_on:string; ends_on:string }
export type FeeClass = { id:string; name:string; level_code:string }

export async function fetchRecentSchoolFeePayments(schoolId:string,limit=20):Promise<SchoolFeePayment[]> {
 const {data,error}=await supabase.from('school_fee_payments')
  .select('id,student_id,fee_item_id,assessment_id,receipt_no,amount,currency_code,paid_on,payment_method,reference')
  .eq('school_id',schoolId).order('paid_on',{ascending:false}).order('id',{ascending:false}).limit(limit)
 if(error)throw error
 return (data||[]) as SchoolFeePayment[]
}

export async function loadSchoolFeeTermData(schoolId:string,termId:string){
 if(!termId)return {assessments:[] as SchoolFeeAssessment[],termPayments:[] as SchoolFeePayment[]}
 const {data:assessmentRows,error:assessmentError}=await supabase.from('school_fee_assessments')
  .select('id,student_id,fee_item_id,term_id,amount,currency_code,status,due_date')
  .eq('school_id',schoolId).eq('term_id',termId).order('student_id').limit(500)
 if(assessmentError)throw assessmentError
 const ids=(assessmentRows||[]).map(row=>row.id)
 if(!ids.length)return {assessments:[] as SchoolFeeAssessment[],termPayments:[] as SchoolFeePayment[]}
 const {data:paymentRows,error:paymentError}=await supabase.from('school_fee_payments')
  .select('id,student_id,fee_item_id,assessment_id,receipt_no,amount,currency_code,paid_on,payment_method,reference')
  .eq('school_id',schoolId).in('assessment_id',ids).order('paid_on',{ascending:false}).limit(1000)
 if(paymentError)throw paymentError
 return {assessments:(assessmentRows||[]) as SchoolFeeAssessment[],termPayments:(paymentRows||[]) as SchoolFeePayment[]}
}

export async function loadSchoolFinanceData(schoolId:string){
 const termsResult=await supabase.from('terms').select('id,academic_year_id,number,starts_on,ends_on,status')
  .eq('school_id',schoolId).order('starts_on',{ascending:false})
 if(termsResult.error)throw termsResult.error
 const terms=(termsResult.data||[]) as FeeTerm[]
 const defaultTermId=terms[0]?.id||''
 const [items,expenses,years,classes,termData,payments]=await Promise.all([
  supabase.from('school_fee_items').select('id,name,amount,currency_code,due_date,active,academic_year_id,class_id,student_category').eq('school_id',schoolId).order('created_at',{ascending:false}),
  supabase.from('school_expenses').select('id,expense_date,category,description,amount,currency_code,payee,payment_method,reference,is_recurring,period_label,notes,is_demo_data').eq('school_id',schoolId).order('expense_date',{ascending:false}).order('id',{ascending:false}).limit(50),
  supabase.from('academic_years').select('id,name,starts_on,ends_on').eq('school_id',schoolId).order('starts_on',{ascending:false}),
  supabase.from('classes').select('id,name,level_code').eq('school_id',schoolId).order('level_code'),
  loadSchoolFeeTermData(schoolId,defaultTermId),
  fetchRecentSchoolFeePayments(schoolId,20)
 ])
 for(const result of [items,expenses,years,classes])if(result.error)throw result.error
 return {
  feeItems:(items.data||[]) as SchoolFeeItem[],
  expenses:(expenses.data||[]) as SchoolExpense[],
  years:(years.data||[]) as FeeAcademicYear[],
  classes:(classes.data||[]) as FeeClass[],
  terms,
  assessments:termData.assessments,
  termPayments:termData.termPayments,
  payments
 }
}

export async function createSchoolFeeItem(input:{schoolId:string;name:string;amount:number;currencyCode:string;academicYearId:string|null;classId:string|null;dueDate:string|null;studentCategory:'all'|'boarder'|'day'}){
 const {error}=await supabase.from('school_fee_items').insert({school_id:input.schoolId,name:input.name.trim(),amount:input.amount,currency_code:input.currencyCode.toUpperCase(),academic_year_id:input.academicYearId,class_id:input.classId,due_date:input.dueDate,student_category:input.studentCategory})
 if(error)throw error
}

export async function generateSchoolFeeAssessments(input:{schoolId:string;term:FeeTerm;feeItems:SchoolFeeItem[]}){
 const {data:enrolments,error:enrolError}=await supabase.from('school_student_enrolments').select('student_id,class_id').eq('school_id',input.schoolId).eq('academic_year_id',input.term.academic_year_id).eq('term_id',input.term.id).eq('status','active')
 if(enrolError)throw enrolError
 const eligible=enrolments||[]
 const studentIds=[...new Set(eligible.map(row=>row.student_id))]
 if(!studentIds.length)return {studentCount:0,assessmentCount:0}
 const {data:studentRows,error:studentError}=await supabase.from('students').select('id,boarding').eq('school_id',input.schoolId).in('id',studentIds)
 if(studentError)throw studentError
 const byStudent=new Map((studentRows||[]).map(row=>[row.id,row]))
 const classByStudent=new Map(eligible.map(row=>[row.student_id,row.class_id]))
 const matching=input.feeItems.filter(item=>item.active&&(!item.academic_year_id||item.academic_year_id===input.term.academic_year_id))
 const rows=studentIds.flatMap(studentId=>{
  const student=byStudent.get(studentId)
  if(!student)return []
  return matching.filter(item=>(!item.class_id||item.class_id===classByStudent.get(studentId))&&(item.student_category==='all'||item.student_category===(student.boarding?'boarder':'day'))).map(item=>({school_id:input.schoolId,student_id:studentId,fee_item_id:item.id,academic_year_id:input.term.academic_year_id,term_id:input.term.id,amount:Number(item.amount),currency_code:item.currency_code,due_date:item.due_date}))
 })
 if(!rows.length)return {studentCount:studentIds.length,assessmentCount:0}
 const {error}=await supabase.from('school_fee_assessments').upsert(rows,{onConflict:'student_id,fee_item_id,term_id',ignoreDuplicates:true})
 if(error)throw error
 return {studentCount:studentIds.length,assessmentCount:rows.length}
}

export async function recordSchoolExpense(input:{schoolId:string;expenseDate:string;category:string;description:string;amount:number;currencyCode:string;payee:string;paymentMethod:string;reference:string;isRecurring:boolean;periodLabel:string;notes:string}){
 const {data:auth}=await supabase.auth.getUser()
 const {error}=await supabase.from('school_expenses').insert({
  school_id:input.schoolId,expense_date:input.expenseDate,category:input.category,
  description:input.description.trim(),amount:input.amount,currency_code:input.currencyCode.toUpperCase(),
  payee:input.payee.trim()||null,payment_method:input.paymentMethod,reference:input.reference.trim()||null,
  is_recurring:input.isRecurring,period_label:input.periodLabel.trim()||null,notes:input.notes.trim()||null,
  created_by:auth.user?.id||null,is_demo_data:false
 })
 if(error)throw error
}

export async function recordSchoolFeePayment(input:{schoolId:string;assessment:SchoolFeeAssessment;amount:number;paidOn:string;paymentMethod:string;reference:string}){
 const {data:auth}=await supabase.auth.getUser()
 const {error}=await supabase.from('school_fee_payments').insert({
  school_id:input.schoolId,student_id:input.assessment.student_id,fee_item_id:input.assessment.fee_item_id,
  assessment_id:input.assessment.id,amount:input.amount,currency_code:input.assessment.currency_code,
  paid_on:input.paidOn,payment_method:input.paymentMethod,reference:input.reference.trim()||null,
  received_by:auth.user?.id||null
 })
 if(error)throw error
}
