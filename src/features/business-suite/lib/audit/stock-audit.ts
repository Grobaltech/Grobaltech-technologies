/** Warehouse stock reconciliation, negative balances and invalid reference checks. */
import { supabase } from '../../../../lib/supabase'
import { readAuditResult } from './audit-data'
import type { AuditModule,AuditFinding } from './types'
export const stockAuditModule:AuditModule={category:'stock',label:'Stock',checkCount:3,run:runStockAudit}
async function runStockAudit(tenantId:string):Promise<AuditFinding[]>{
 const [balances,movements,items,warehouses,sales,purchases]=await Promise.all([
  readAuditResult(supabase.from('business_suite_warehouse_stock').select('item_id,warehouse_id,current_stock').eq('tenant_id',tenantId).limit(30000), { maxRows: 30000, label: 'business_suite_warehouse_stock' }),
  readAuditResult(supabase.from('business_suite_stock_movements').select('id,item_id,warehouse_id,type,quantity,reference_type,reference_id').eq('tenant_id',tenantId).limit(50000), { maxRows: 50000, label: 'business_suite_stock_movements' }),
  readAuditResult(supabase.from('business_suite_items').select('id,name').eq('tenant_id',tenantId).limit(20000), { maxRows: 20000, label: 'business_suite_items' }),
  readAuditResult(supabase.from('business_suite_warehouses').select('id,name').eq('tenant_id',tenantId).limit(10000), { maxRows: 10000, label: 'business_suite_warehouses' }),
  readAuditResult(supabase.from('business_suite_sales').select('id,status').eq('tenant_id',tenantId).limit(30000), { maxRows: 30000, label: 'business_suite_sales' }),
  readAuditResult(supabase.from('business_suite_purchases').select('id,status').eq('tenant_id',tenantId).limit(30000), { maxRows: 30000, label: 'business_suite_purchases' })
 ])
 for(const r of [balances,movements,items,warehouses,sales,purchases])if(r.error)throw new Error(r.error.message)
 const itemMap=new Map((items.data??[]).map(x=>[x.id,x.name])),whMap=new Map((warehouses.data??[]).map(x=>[x.id,x.name]))
 const salesMap=new Map((sales.data??[]).map(x=>[x.id,x.status])),purchaseMap=new Map((purchases.data??[]).map(x=>[x.id,x.status]))
 const findings:AuditFinding[]=[]
 for(const b of balances.data??[]){const qty=Number(b.current_stock||0);if(qty<-.001)findings.push({category:'stock',severity:'high',title:`Negative stock: ${itemMap.get(b.item_id)||b.item_id} @ ${whMap.get(b.warehouse_id)||b.warehouse_id}`,message:`Current stock is ${qty}`,entityType:'item',entityId:b.item_id})}
 for(const m of movements.data??[]){if(!itemMap.has(m.item_id))findings.push({category:'stock',severity:'high',title:'Stock movement references missing item',message:`Movement ${m.id} references item ${m.item_id} outside this tenant.`,entityType:'stock_movement',entityId:m.id});if(m.warehouse_id&&!whMap.has(m.warehouse_id))findings.push({category:'stock',severity:'high',title:'Stock movement references missing warehouse',message:`Movement ${m.id} references warehouse ${m.warehouse_id} outside this tenant.`,entityType:'stock_movement',entityId:m.id});const state=m.reference_type==='sale'?salesMap.get(m.reference_id):m.reference_type==='purchase'?purchaseMap.get(m.reference_id):undefined;if(m.reference_id&&m.reference_type==='sale'&&(!state||state==='void'))findings.push({category:'stock',severity:'high',title:'Orphaned stock movement',message:`Movement references missing or void sale ${m.reference_id}`,entityType:'stock_movement',entityId:m.id});if(m.reference_id&&m.reference_type==='purchase'&&(!state||state==='cancelled'))findings.push({category:'stock',severity:'high',title:'Orphaned stock movement',message:`Movement references missing or cancelled purchase ${m.reference_id}`,entityType:'stock_movement',entityId:m.id})}
 return findings
}
