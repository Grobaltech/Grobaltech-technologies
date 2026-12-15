/** Layaway payment totals and completion-to-sale linkage checks. */
import { supabase } from '../../../../lib/supabase'
import { readAuditResult } from './audit-data'
import type { AuditModule,AuditFinding } from './types'
export const layawayAuditModule:AuditModule={category:'layaways',label:'Layaways',checkCount:2,run:runLayawayAudit}
async function runLayawayAudit(tenantId:string):Promise<AuditFinding[]>{
 const [layaways,payments,sales]=await Promise.all([
  readAuditResult(supabase.from('business_suite_layaways').select('id,layaway_no,paid_amount,status').eq('tenant_id',tenantId).limit(10000), { maxRows: 10000, label: 'business_suite_layaways' }),
  readAuditResult(supabase.from('business_suite_layaway_payments').select('layaway_id,amount').eq('tenant_id',tenantId).limit(30000), { maxRows: 30000, label: 'business_suite_layaway_payments' }),
  readAuditResult(supabase.from('business_suite_sales').select('id,notes,return_against,status').eq('tenant_id',tenantId).neq('status','void').limit(20000), { maxRows: 20000, label: 'business_suite_sales' })
 ])
 for(const r of [layaways,payments,sales])if(r.error)throw new Error(r.error.message)
 const totals=new Map<string,number>();for(const p of payments.data??[])totals.set(p.layaway_id,(totals.get(p.layaway_id)??0)+Number(p.amount||0))
 const findings:AuditFinding[]=[]
 for(const l of layaways.data??[]){
  if(l.status!=='cancelled'&&Math.abs(Number(l.paid_amount||0)-(totals.get(l.id)??0))>.01)findings.push({category:'layaways',severity:'high',title:`Payment mismatch on ${l.layaway_no}`,message:`Recorded paid: ${l.paid_amount}, sum of layaway payments: ${(totals.get(l.id)??0).toFixed(2)}`,entityType:'layaway',entityId:l.id})
  if(l.status==='completed'&&!((sales.data??[]).some(s=>String(s.notes??'').includes(l.layaway_no))))findings.push({category:'layaways',severity:'medium',title:`Completed layaway without sale: ${l.layaway_no}`,message:'Layaway is marked completed but no linked sale or sale note reference was found.',entityType:'layaway',entityId:l.id})
 }
 return findings
}
