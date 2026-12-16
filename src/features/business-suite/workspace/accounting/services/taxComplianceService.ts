import {supabase,isSupabaseConfigured} from '../../../../../lib/supabase'
import type {BusinessSuiteTenantContext} from '../../../shared/types/businessSuite'
export type TaxType='vat'|'income_tax'|'paye'|'withholding_tax'|'nssf'|'local_service_tax'|'other'
export interface TaxObligation {id:string;tax_type:TaxType;period_label:string;period_start:string;period_end:string;due_date:string;estimated_amount:number;filed_amount:number|null;paid_amount:number;currency_code:string;filing_status:string;payment_status:string;filing_reference:string|null;payment_reference:string|null;notes:string|null}
export interface TaxReserveEntry {id:string;reserve_date:string;tax_type:TaxType;amount:number;currency_code:string;reference:string|null;notes:string|null}
function ensure(){if(!isSupabaseConfigured)throw new Error('Business Suite database connection is not configured.')}
export async function getTaxComplianceData(workspace:BusinessSuiteTenantContext){
 ensure()
 const [obligations,reserves]=await Promise.all([
  supabase.from('business_suite_tax_obligations').select('id,tax_type,period_label,period_start,period_end,due_date,estimated_amount,filed_amount,paid_amount,currency_code,filing_status,payment_status,filing_reference,payment_reference,notes').eq('tenant_id',workspace.tenantId).order('due_date',{ascending:true}).limit(100),
  supabase.from('business_suite_tax_reserve_entries').select('id,reserve_date,tax_type,amount,currency_code,reference,notes').eq('tenant_id',workspace.tenantId).order('reserve_date',{ascending:false}).limit(100),
 ])
 if(obligations.error)throw new Error(obligations.error.message);if(reserves.error)throw new Error(reserves.error.message)
 return {obligations:(obligations.data??[]).map(r=>({...r,estimated_amount:Number(r.estimated_amount),filed_amount:r.filed_amount===null?null:Number(r.filed_amount),paid_amount:Number(r.paid_amount)})) as TaxObligation[],reserves:(reserves.data??[]).map(r=>({...r,amount:Number(r.amount)})) as TaxReserveEntry[]}
}
export async function createTaxObligation(workspace:BusinessSuiteTenantContext,input:{taxType:TaxType;periodLabel:string;periodStart:string;periodEnd:string;dueDate:string;estimatedAmount:number;currencyCode:string;notes:string}){
 ensure()
 const {data,error}=await supabase.from('business_suite_tax_obligations').insert({tenant_id:workspace.tenantId,tax_type:input.taxType,period_label:input.periodLabel.trim(),period_start:input.periodStart,period_end:input.periodEnd,due_date:input.dueDate,estimated_amount:input.estimatedAmount,currency_code:input.currencyCode.trim().toUpperCase()||'UGX',notes:input.notes.trim()||null,updated_at:new Date().toISOString()}).select('id').single()
 if(error)throw new Error(error.message);return data
}
export async function recordTaxReserve(workspace:BusinessSuiteTenantContext,input:{date:string;taxType:TaxType;amount:number;currencyCode:string;reference:string;notes:string}){
 ensure()
 if(!Number.isFinite(input.amount)||input.amount<=0)throw new Error('Reserve amount must be greater than zero.')
 const {data,error}=await supabase.from('business_suite_tax_reserve_entries').insert({tenant_id:workspace.tenantId,reserve_date:input.date,tax_type:input.taxType,amount:input.amount,currency_code:input.currencyCode.trim().toUpperCase()||'UGX',reference:input.reference.trim()||null,notes:input.notes.trim()||null}).select('id').single()
 if(error)throw new Error(error.message);return data
}
