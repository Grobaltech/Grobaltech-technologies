/** Work-order arithmetic and invoice-linkage integrity checks. */
import { supabase } from '../../../../lib/supabase'
import { readAuditResult } from './audit-data'
import type { AuditModule,AuditFinding } from './types'
export const workOrderAuditModule:AuditModule={category:'work-orders',label:'Work Orders',checkCount:3,run:runWorkOrderAudit}
async function runWorkOrderAudit(tenantId:string):Promise<AuditFinding[]>{
 const [orders,services,parts,sales]=await Promise.all([
  readAuditResult(supabase.from('business_suite_work_orders').select('id,order_no,status,subtotal,tax_amount,total,sale_id').eq('tenant_id',tenantId).limit(15000), { maxRows: 15000, label: 'business_suite_work_orders' }),
  readAuditResult(supabase.from('business_suite_work_order_services').select('work_order_id,amount').eq('tenant_id',tenantId).limit(30000), { maxRows: 30000, label: 'business_suite_work_order_services' }),
  readAuditResult(supabase.from('business_suite_work_order_parts').select('work_order_id,total').eq('tenant_id',tenantId).limit(30000), { maxRows: 30000, label: 'business_suite_work_order_parts' }),
  readAuditResult(supabase.from('business_suite_sales').select('id,status,total,grand_total').eq('tenant_id',tenantId).limit(30000), { maxRows: 30000, label: 'business_suite_sales' })
 ])
 for(const r of [orders,services,parts,sales])if(r.error)throw new Error(r.error.message)
 const serviceTotals=new Map<string,number>();for(const r of services.data??[])serviceTotals.set(r.work_order_id,(serviceTotals.get(r.work_order_id)??0)+Number(r.amount||0))
 const partTotals=new Map<string,number>();for(const r of parts.data??[])partTotals.set(r.work_order_id,(partTotals.get(r.work_order_id)??0)+Number(r.total||0))
 const saleMap=new Map((sales.data??[]).map(s=>[s.id,s])),findings:AuditFinding[]=[]
 for(const w of orders.data??[]){if(w.status==='cancelled')continue;const svc=serviceTotals.get(w.id)??0,prt=partTotals.get(w.id)??0,subtotal=Number(w.subtotal||0);if((svc+prt)>0&&Math.abs(svc+prt-subtotal)>.01)findings.push({category:'work-orders',severity:'high',title:`Total mismatch on ${w.order_no}`,message:`Services: ${svc.toFixed(2)} + parts: ${prt.toFixed(2)} = ${(svc+prt).toFixed(2)}, recorded subtotal: ${subtotal.toFixed(2)}`,entityType:'work_order',entityId:w.id})
  const sale=w.sale_id?saleMap.get(w.sale_id):undefined
  if(w.status==='invoiced'&&(!sale||sale.status==='void'))findings.push({category:'work-orders',severity:'critical',title:`Invoiced work order without valid sale: ${w.order_no}`,message:'Work order is invoiced but its linked sale is missing or void.',entityType:'work_order',entityId:w.id})
  if(w.status==='invoiced'&&sale&&Math.abs(Number(w.total||0)-Number(sale.grand_total??sale.total??0))>.01)findings.push({category:'work-orders',severity:'high',title:`Work order/sale total mismatch: ${w.order_no}`,message:`Work order total: ${w.total}, linked sale total: ${sale.grand_total??sale.total}`,entityType:'work_order',entityId:w.id})
 }
 return findings
}
