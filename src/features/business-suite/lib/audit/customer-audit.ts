/** Customer balance and loyalty reconciliation against tenant-scoped ledgers. */
import { supabase } from '../../../../lib/supabase'
import { readAuditResult } from './audit-data'
import type { AuditModule,AuditFinding } from './types'
export const customerAuditModule:AuditModule={category:'customers',label:'Customers',checkCount:2,run:runCustomerAudit}
async function runCustomerAudit(tenantId:string):Promise<AuditFinding[]>{
 const [customers,credit,loyalty]=await Promise.all([
  readAuditResult(supabase.from('business_suite_customers').select('id,name,balance,loyalty_points').eq('tenant_id',tenantId).limit(10000), { maxRows: 10000, label: 'business_suite_customers' }),
  readAuditResult(supabase.from('business_suite_customer_credit_transactions').select('customer_id,balance_after,created_at').eq('tenant_id',tenantId).order('created_at',{ascending:false}).limit(30000), { maxRows: 30000, label: 'business_suite_customer_credit_transactions' }),
  readAuditResult(supabase.from('business_suite_loyalty_transactions').select('customer_id,balance_after,created_at').eq('tenant_id',tenantId).order('created_at',{ascending:false}).limit(30000), { maxRows: 30000, label: 'business_suite_loyalty_transactions' })
 ])
 for(const r of [customers,credit,loyalty])if(r.error)throw new Error(r.error.message)
 const latest=(rows:any[])=>{const m=new Map<string,number>();for(const r of rows){if(!m.has(r.customer_id))m.set(r.customer_id,Number(r.balance_after||0))}return m}
 const credits=latest(credit.data??[]),points=latest(loyalty.data??[]),findings:AuditFinding[]=[]
 for(const c of customers.data??[]){
  const b=credits.get(c.id);if(b!==undefined&&Math.abs(Number(c.balance||0)-b)>.01)findings.push({category:'customers',severity:'high',title:`Balance mismatch: ${c.name}`,message:`Customer balance: ${c.balance}, last credit transaction balance: ${b.toFixed(2)}`,entityType:'customer',entityId:c.id})
  const p=points.get(c.id);if(p!==undefined&&Math.abs(Number(c.loyalty_points||0)-p)>.0001)findings.push({category:'customers',severity:'high',title:`Loyalty points mismatch: ${c.name}`,message:`Customer points: ${c.loyalty_points}, last loyalty transaction balance: ${p}`,entityType:'customer',entityId:c.id})
 }
 return findings
}
