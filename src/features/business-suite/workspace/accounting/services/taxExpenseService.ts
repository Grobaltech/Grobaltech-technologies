import { supabase,isSupabaseConfigured } from '../../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
export type TaxExpenseCategory='stock_purchases'|'rent'|'electricity'|'water'|'internet'|'payroll'|'transport'|'packaging'|'repairs'|'security'|'licenses'|'equipment'|'bank_charges'|'mobile_money_charges'|'bad_debts'|'stock_loss'|'other'
export interface TaxExpenseRow {id:string;expense_date:string;category_code:TaxExpenseCategory;description:string;supplier_name:string|null;supplier_tin:string|null;currency_code:string;gross_amount:number;vat_amount:number;paye_amount:number;nssf_amount:number;withholding_tax_amount:number;income_tax_treatment:string;deductible_amount:number|null;input_vat_status:string;supporting_document_reference:string|null;payment_status:string}
export interface NewTaxExpense {expenseDate:string;category:TaxExpenseCategory;description:string;supplierName:string;supplierTin:string;currencyCode:string;grossAmount:number;vatAmount:number;payeAmount:number;nssfAmount:number;withholdingTaxAmount:number;documentReference:string}
function ensureConfigured(){if(!isSupabaseConfigured)throw new Error('Business Suite database connection is not configured.')}
export async function getTaxExpenses(workspace:BusinessSuiteTenantContext):Promise<TaxExpenseRow[]>{
 ensureConfigured()
 const {data,error}=await supabase.from('business_suite_tax_expenses').select('id,expense_date,category_code,description,supplier_name,supplier_tin,currency_code,gross_amount,vat_amount,paye_amount,nssf_amount,withholding_tax_amount,income_tax_treatment,deductible_amount,input_vat_status,supporting_document_reference,payment_status').eq('tenant_id',workspace.tenantId).order('expense_date',{ascending:false}).limit(100)
 if(error)throw new Error(error.message)
 return (data??[]).map(row=>({...row,gross_amount:Number(row.gross_amount),vat_amount:Number(row.vat_amount),paye_amount:Number(row.paye_amount),nssf_amount:Number(row.nssf_amount),withholding_tax_amount:Number(row.withholding_tax_amount),deductible_amount:row.deductible_amount===null?null:Number(row.deductible_amount)})) as TaxExpenseRow[]
}
export async function createTaxExpense(workspace:BusinessSuiteTenantContext,input:NewTaxExpense){
 ensureConfigured()
 if(!input.description.trim())throw new Error('Enter an expense description.')
 if(!Number.isFinite(input.grossAmount)||input.grossAmount<=0)throw new Error('Expense amount must be greater than zero.')
 if(input.vatAmount<0||input.vatAmount>input.grossAmount)throw new Error('VAT amount must be between zero and the gross amount.')
 const {data,error}=await supabase.from('business_suite_tax_expenses').insert({
  tenant_id:workspace.tenantId,expense_date:input.expenseDate,category_code:input.category,description:input.description.trim(),
  supplier_name:input.supplierName.trim()||null,supplier_tin:input.supplierTin.trim()||null,currency_code:input.currencyCode.trim().toUpperCase()||'UGX',
  gross_amount:input.grossAmount,vat_amount:input.vatAmount,paye_amount:input.payeAmount,nssf_amount:input.nssfAmount,
  withholding_tax_amount:input.withholdingTaxAmount,income_tax_treatment:'pending_review',deductible_amount:null,
  input_vat_status:input.vatAmount>0?'pending_review':'not_applicable',supporting_document_reference:input.documentReference.trim()||null,
  payment_status:'unpaid',updated_at:new Date().toISOString(),
 }).select('id').single()
 if(error)throw new Error(error.message)
 return data
}
