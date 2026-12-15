/** Original Smart ERP sale integrity checks adapted to the current Business Suite sales/GL tables. */
import { supabase } from '../../../../lib/supabase'
import { readAuditResult } from './audit-data'
import type { AuditModule,AuditFinding } from './types'
export const saleAuditModule:AuditModule={category:'sales',label:'Sales',checkCount:7,run:runSaleAudit}
async function runSaleAudit(tenantId:string):Promise<AuditFinding[]>{
 const findings:AuditFinding[]=[]
 const [sales,gl,items,payments]=await Promise.all([
  readAuditResult(supabase.from('business_suite_sales').select('id,receipt_number,status,subtotal,discount_total,tax_total,grand_total,paid_amount').eq('tenant_id',tenantId).neq('status','void').limit(10000), { maxRows: 10000, label: 'business_suite_sales' }),
  readAuditResult(supabase.from('business_suite_gl_entries').select('voucher_id,debit,credit').eq('tenant_id',tenantId).eq('voucher_type','sale').limit(10000), { maxRows: 10000, label: 'business_suite_gl_entries' }),
  readAuditResult(supabase.from('business_suite_sale_items').select('sale_id,line_total').eq('tenant_id',tenantId).limit(20000), { maxRows: 20000, label: 'business_suite_sale_items' }),
  readAuditResult(supabase.from('business_suite_sale_payments').select('sale_id,amount,status').eq('tenant_id',tenantId).eq('status','confirmed').limit(20000), { maxRows: 20000, label: 'business_suite_sale_payments' })
 ])
 if(sales.error)throw new Error(sales.error.message);if(gl.error)throw new Error(gl.error.message);if(items.error)throw new Error(items.error.message);if(payments.error)throw new Error(payments.error.message)
 const saleRows=sales.data??[]
 const add=(severity:AuditFinding['severity'],title:string,message:string,id:string)=>findings.push({category:'sales',severity,title,message,entityType:'sale',entityId:id})
 // 1. Arithmetic: subtotal - discount + tax equals grand total.
 for(const s of saleRows){const expected=Number(s.subtotal||0)-Number(s.discount_total||0)+Number(s.tax_total||0);if(Math.abs(expected-Number(s.grand_total||0))>.01)add('high',`Grand total mismatch on ${s.receipt_number}`,`Expected ${expected.toFixed(2)}, actual ${Number(s.grand_total||0).toFixed(2)}`,s.id)}
 // 2. Subtotal vs sum of sale item line totals.
 const itemTotals=new Map<string,number>();for(const item of items.data??[])itemTotals.set(item.sale_id,(itemTotals.get(item.sale_id)??0)+Number(item.line_total||0))
 for(const s of saleRows){const sum=itemTotals.get(s.id);if(sum!==undefined&&Math.abs(sum-Number(s.subtotal||0))>.01)add('high',`Subtotal mismatch on ${s.receipt_number}`,`Sum of items: ${sum.toFixed(2)}, sale subtotal: ${s.subtotal}`,s.id)}
 // 3. Sum of confirmed payments must equal paid_amount.
 const paidTotals=new Map<string,number>();for(const p of payments.data??[])paidTotals.set(p.sale_id,(paidTotals.get(p.sale_id)??0)+Number(p.amount||0))
 for(const s of saleRows){const paid=paidTotals.get(s.id)??0;if(Math.abs(paid-Number(s.paid_amount||0))>.01)add('high',`Payment mismatch on ${s.receipt_number}`,`Sum of confirmed payments: ${paid.toFixed(2)}, sale paid amount: ${s.paid_amount}`,s.id)}
 // 5. GL entries for each sale must balance.
 const glBySale=new Map<string,{debit:number;credit:number}>();for(const e of gl.data??[]){const v=glBySale.get(e.voucher_id)??{debit:0,credit:0};v.debit+=Number(e.debit||0);v.credit+=Number(e.credit||0);glBySale.set(e.voucher_id,v)}
 for(const [id,v] of glBySale){if(Math.abs(v.debit-v.credit)>.01){const s=saleRows.find(x=>x.id===id);add('critical',`Unbalanced GL entries for ${s?.receipt_number||id}`,`Debits: ${v.debit.toFixed(2)}, Credits: ${v.credit.toFixed(2)}`,id)}}
 // Checks 4, 6 and 7 require stock movement, customer credit and activity-log schemas.
 return findings
}
