import { supabase } from '../../../../../lib/supabase'

export type Addon = { id:string; appointment_id:string; name:string; amount:number; frequency:'daily'|'weekly'|'monthly'|'per_appearance'; currency_code:string; starts_on:string; ends_on:string|null; active:boolean }
export type Appointment = { id:string; staff_user_id:string; job_title:string; employment_type:string; start_date:string; end_date:string|null; base_salary:number; currency_code:string; base_frequency:string; status:string; addons:Addon[] }
export type PayrollRun = { id:string; period_start:string; period_end:string; status:string; created_at:string }
export type PayrollItem = { id:string; payroll_run_id:string; appointment_id:string; staff_user_id:string; currency_code:string; base_amount:number; addon_breakdown:any[]; gross_due:number }
export type PayrollPayment = { id:string; payroll_item_id:string; amount:number; paid_on:string; payment_method:string; reference:string|null }

type AppointmentInput = { schoolId:string; staffUserId:string; jobTitle:string; employmentType:string; startDate:string; baseSalary:number; currencyCode:string; baseFrequency:string; notes:string; addons:{name:string;amount:string|number;frequency:string;starts_on:string;ends_on:string}[] }
type PayrollEntry = { school_id:string; payroll_run_id:string; appointment_id:string; staff_user_id:string; currency_code:string; base_amount:number; addon_breakdown:any[]; gross_due:number }

async function currentUserId(){const {data,error}=await supabase.auth.getUser();if(error)throw error;return data.user?.id||null}

export async function loadStaffCompensation(schoolId:string,beforePeriodStart?:string){
 const [a,runResult]=await Promise.all([
  supabase.from('school_staff_appointments').select('id,staff_user_id,job_title,employment_type,start_date,end_date,base_salary,currency_code,base_frequency,status').eq('school_id',schoolId).order('created_at',{ascending:false}),
  (()=>{
   let query=supabase.from('school_payroll_runs').select('id,period_start,period_end,status,created_at')
    .eq('school_id',schoolId).order('period_start',{ascending:false}).order('id',{ascending:false})
   if(beforePeriodStart)query=query.lt('period_start',beforePeriodStart)
   return query.limit(13)
  })()
 ])
 if(a.error)throw a.error
 if(runResult.error)throw runResult.error
 const appointmentRows=(a.data||[]) as Omit<Appointment,'addons'>[]
 const ids=appointmentRows.map(x=>x.id)
 const ad=ids.length?await supabase.from('school_salary_addons').select('id,appointment_id,name,amount,frequency,currency_code,starts_on,ends_on,active').eq('school_id',schoolId).in('appointment_id',ids).order('created_at'): {data:[],error:null}
 if(ad.error)throw ad.error
 const fetchedRuns=(runResult.data||[]) as PayrollRun[]
 const hasMore=fetchedRuns.length>12
 const runRows=fetchedRuns.slice(0,12)
 const runIds=runRows.map(x=>x.id)
 let payrollItems:PayrollItem[]=[]
 let payrollPayments:PayrollPayment[]=[]
 if(runIds.length){
  const items=await supabase.from('school_payroll_items')
   .select('id,payroll_run_id,appointment_id,staff_user_id,currency_code,base_amount,addon_breakdown,gross_due')
   .eq('school_id',schoolId).in('payroll_run_id',runIds).order('payroll_run_id').order('id')
  if(items.error)throw items.error
  payrollItems=(items.data||[]) as PayrollItem[]
  const itemIds=payrollItems.map(x=>x.id)
  if(itemIds.length){
   for(let offset=0;;offset+=500){
    const payments=await supabase.from('school_payroll_payments')
     .select('id,payroll_item_id,amount,paid_on,payment_method,reference')
     .eq('school_id',schoolId).in('payroll_item_id',itemIds)
     .order('paid_on',{ascending:false}).order('id',{ascending:false})
     .range(offset,offset+499)
    if(payments.error)throw payments.error
    const page=(payments.data||[]) as PayrollPayment[]
    payrollPayments.push(...page)
    if(page.length<500)break
   }
  }
 }
 const addonRows=(ad.data||[]) as Addon[]
 return {appointments:appointmentRows.map(row=>({...row,addons:addonRows.filter(x=>x.appointment_id===row.id)})),runs:runRows,items:payrollItems,payments:payrollPayments,hasMore}
}

export async function createStaffAppointment(input:AppointmentInput){
 const userId=await currentUserId()
 const result=await supabase.from('school_staff_appointments').insert({school_id:input.schoolId,staff_user_id:input.staffUserId,job_title:input.jobTitle.trim(),employment_type:input.employmentType,start_date:input.startDate,base_salary:input.baseSalary,currency_code:input.currencyCode,base_frequency:input.baseFrequency,notes:input.notes.trim()||null,created_by:userId}).select('id').single()
 if(result.error)throw result.error
 const rows=input.addons.filter(x=>x.name.trim()&&Number(x.amount)>0).map(x=>({school_id:input.schoolId,appointment_id:result.data.id,name:x.name.trim(),amount:Number(x.amount),frequency:x.frequency,currency_code:input.currencyCode,starts_on:x.starts_on,ends_on:x.ends_on||null}))
 if(rows.length){const added=await supabase.from('school_salary_addons').insert(rows);if(added.error)throw new Error('Appointment saved, but salary add-ons could not be saved: '+added.error.message)}
}

export async function addSalaryAddon(input:{schoolId:string;appointmentId:string;name:string;amount:number;frequency:string;currencyCode:string;startsOn:string;endsOn:string|null}){
 const {error}=await supabase.from('school_salary_addons').insert({school_id:input.schoolId,appointment_id:input.appointmentId,name:input.name.trim(),amount:input.amount,frequency:input.frequency,currency_code:input.currencyCode,starts_on:input.startsOn,ends_on:input.endsOn})
 if(error)throw error
}
export async function endStaffAppointment(schoolId:string,appointmentId:string,date:string){
 const {error}=await supabase.from('school_staff_appointments').update({status:'ended',end_date:date,updated_at:new Date().toISOString()}).eq('id',appointmentId).eq('school_id',schoolId)
 if(error)throw error
}
export async function setSalaryAddonActive(schoolId:string,addonId:string,active:boolean){
 const {error}=await supabase.from('school_salary_addons').update({active}).eq('id',addonId).eq('school_id',schoolId)
 if(error)throw error
}
export async function createPayrollRun(schoolId:string,periodStart:string,periodEnd:string,entries:Omit<PayrollEntry,'payroll_run_id'>[]){
 const userId=await currentUserId()
 const run=await supabase.from('school_payroll_runs').insert({school_id:schoolId,period_start:periodStart,period_end:periodEnd,prepared_by:userId}).select('id').single()
 if(run.error)throw run.error
 const rows=entries.map(entry=>({...entry,payroll_run_id:run.data.id}))
 const inserted=await supabase.from('school_payroll_items').insert(rows)
 if(inserted.error)throw new Error('Payroll batch was created, but its items could not be saved: '+inserted.error.message)
}
export async function recordStaffPayrollPayment(input:{schoolId:string;payrollItemId:string;amount:number;paidOn:string;paymentMethod:string;reference:string}){
 const userId=await currentUserId()
 const {error}=await supabase.from('school_payroll_payments').insert({school_id:input.schoolId,payroll_item_id:input.payrollItemId,amount:input.amount,paid_on:input.paidOn,payment_method:input.paymentMethod,reference:input.reference.trim()||null,recorded_by:userId})
 if(error)throw error
}
