/** Purchase arithmetic, item-total, payment-allocation and stock-receipt checks. */
import { supabase } from '../../../../lib/supabase'
import { readAuditResult } from './audit-data'
import type { AuditModule,AuditFinding } from './types'
export const purchaseAuditModule:AuditModule={category:'purchases',label:'Purchases',checkCount:4,run:runPurchaseAudit}
async function runPurchaseAudit(tenantId:string):Promise<AuditFinding[]>{
 const [purchases,items,allocations,receipts]=await Promise.all([
  readAuditResult(supabase.from('business_suite_purchases').select('id,purchase_number,purchase_no,status,subtotal,tax_total,tax_amount,grand_total,total,paid_amount').eq('tenant_id',tenantId).limit(15000), { maxRows: 15000, label: 'business_suite_purchases' }),
  readAuditResult(supabase.from('business_suite_purchase_items').select('purchase_id,total').eq('tenant_id',tenantId).limit(40000), { maxRows: 40000, label: 'business_suite_purchase_items' }),
  readAuditResult(supabase.from('business_suite_payment_entry_allocations').select('reference_id,allocated_amount,reference_type').eq('tenant_id',tenantId).eq('reference_type','purchase').limit(40000), { maxRows: 40000, label: 'business_suite_payment_entry_allocations' }),
  readAuditResult(supabase.from('business_suite_stock_movements').select('reference_id,reference_type,quantity').eq('tenant_id',tenantId).eq('reference_type','purchase').limit(40000), { maxRows: 40000, label: 'business_suite_stock_movements' })
 ])
 for(const r of [purchases,items,allocations,receipts])if(r.error)throw new Error(r.error.message)
 const itemTotals=new Map<string,number>();for(const r of items.data??[])itemTotals.set(r.purchase_id,(itemTotals.get(r.purchase_id)??0)+Number(r.total||0))
 const paidTotals=new Map<string,number>();for(const r of allocations.data??[])paidTotals.set(r.reference_id,(paidTotals.get(r.reference_id)??0)+Number(r.allocated_amount||0))
 const receiptCounts=new Map<string,number>();for(const r of receipts.data??[])receiptCounts.set(r.reference_id,(receiptCounts.get(r.reference_id)??0)+1)
 const findings:AuditFinding[]=[]
 for(const p of purchases.data??[]){const no=p.purchase_number||p.purchase_no||p.id,grand=Number(p.grand_total??p.total??0),tax=Number(p.tax_total??p.tax_amount??0),subtotal=Number(p.subtotal||0),itemsSum=itemTotals.get(p.id)
  if(Math.abs(subtotal+tax-grand)>.01)findings.push({category:'purchases',severity:'high',title:`Purchase total mismatch: ${no}`,message:`Subtotal + tax: ${(subtotal+tax).toFixed(2)}, grand total: ${grand.toFixed(2)}`,entityType:'purchase',entityId:p.id})
  if(itemsSum!==undefined&&Math.abs(itemsSum-subtotal)>.01)findings.push({category:'purchases',severity:'high',title:`Purchase item total mismatch: ${no}`,message:`Purchase item total: ${itemsSum.toFixed(2)}, subtotal: ${subtotal.toFixed(2)}`,entityType:'purchase',entityId:p.id})
  const paid=paidTotals.get(p.id);if(paid!==undefined&&Math.abs(paid-Number(p.paid_amount||0))>.01)findings.push({category:'purchases',severity:'medium',title:`Purchase payment mismatch: ${no}`,message:`Payment allocations: ${paid.toFixed(2)}, recorded paid amount: ${Number(p.paid_amount||0).toFixed(2)}`,entityType:'purchase',entityId:p.id})
  if(p.status==='paid'&&grand>0&&(receiptCounts.get(p.id)??0)===0)findings.push({category:'purchases',severity:'medium',title:`Paid purchase without stock receipt: ${no}`,message:'No stock movement references this purchase.',entityType:'purchase',entityId:p.id})
 }
 return findings
}
