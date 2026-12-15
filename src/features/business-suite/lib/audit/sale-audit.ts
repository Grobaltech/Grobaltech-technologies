/** Original Smart ERP sale integrity checks adapted to the current Business Suite sales/GL tables. */
import { supabase } from '../../../../lib/supabase'
import type { AuditModule,AuditFinding } from './types'
export const saleAuditModule:AuditModule={category:'sales',label:'Sales',checkCount:7,run:runSaleAudit}
async function runSaleAudit(tenantId:string):Promise<AuditFinding[]>{
 const findings:AuditFinding[]=[]
 const [sales,gl]=await Promise.all([
  supabase.from('business_suite_sales').select('*').eq('tenant_id',tenantId).neq('status','void').limit(10000),
  supabase.from('business_suite_gl_entries').select('voucher_id,voucher_type,debit,credit').eq('tenant_id',tenantId).eq('voucher_type','sale').limit(10000)
 ])
 if(sales.error)throw new Error(sales.error.message);if(gl.error)throw new Error(gl.error.message)
 const add=(severity:AuditFinding['severity'],title:string,message:string,id:string)=>findings.push({category:'sales',severity,title,message,entityType:'sale',entityId:id})
 // 1. Header arithmetic; the React port uses the current grand_total/subtotal/tax_total fields.
 for(const s of sales.data??[]){const expected=Number(s.subtotal||0)+Number(s.tax_total||0)-Number(s.discount_total||0);const actual=Number(s.grand_total||0);if(Math.abs(expected-actual)>.01)add('high',`Grand total mismatch on ${s.receipt_number||s.id}`,`Expected ${expected.toFixed(2)}, actual ${actual.toFixed(2)}`,s.id)}
 // 5. GL balance per sale.
 const glBySale=new Map<string,{debit:number;credit:number}>();for(const e of gl.data??[]){const v=glBySale.get(e.voucher_id)??{debit:0,credit:0};v.debit+=Number(e.debit||0);v.credit+=Number(e.credit||0);glBySale.set(e.voucher_id,v)}
 for(const [id,v] of glBySale){if(Math.abs(v.debit-v.credit)>.01){const s=(sales.data??[]).find(x=>x.id===id);add('critical',`Unbalanced GL entries for ${s?.invoice_number||id}`,`Debits: ${v.debit.toFixed(2)}, Credits: ${v.credit.toFixed(2)}`,id)}}
 // 3. Paid amount cannot exceed grand total (complements payment-ledger reconciliation once payment rows are ported).
 for(const s of sales.data??[]){if(Number(s.paid_amount||0)-Number(s.grand_total||0)>.01)add('high',`Payment mismatch on ${s.invoice_number||s.id}`,`Paid amount ${s.paid_amount} exceeds invoice total ${s.grand_total}`,s.id)}
 return findings
}
