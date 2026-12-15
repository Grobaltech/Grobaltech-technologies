/** POS closing totals and transaction-count reconciliation. */
import { supabase } from '../../../../lib/supabase'
import { readAuditResult } from './audit-data'
import type { AuditModule,AuditFinding } from './types'
export const posShiftAuditModule:AuditModule={category:'pos-shifts',label:'POS Shifts',checkCount:2,run:runPosShiftAudit}
async function runPosShiftAudit(tenantId:string):Promise<AuditFinding[]>{
 const [closings,sales]=await Promise.all([
  readAuditResult(supabase.from('business_suite_pos_closing_entries').select('id,entry_number,opening_entry_id,total_sales,total_transactions,status').eq('tenant_id',tenantId).eq('status','submitted').limit(10000), { maxRows: 10000, label: 'business_suite_pos_closing_entries' }),
  readAuditResult(supabase.from('business_suite_sales').select('id,pos_opening_entry_id,total,is_return,status').eq('tenant_id',tenantId).neq('status','void').limit(30000), { maxRows: 30000, label: 'business_suite_sales' })
 ])
 if(closings.error)throw new Error(closings.error.message);if(sales.error)throw new Error(sales.error.message)
 const grouped=new Map<string,{total:number;count:number}>()
 for(const s of sales.data??[]){if(!s.pos_opening_entry_id)continue;const x=grouped.get(s.pos_opening_entry_id)??{total:0,count:0};if(!s.is_return)x.total+=Number(s.total||0);x.count++;grouped.set(s.pos_opening_entry_id,x)}
 const findings:AuditFinding[]=[]
 for(const c of closings.data??[]){const actual=grouped.get(c.opening_entry_id)??{total:0,count:0};if(Math.abs(Number(c.total_sales||0)-actual.total)>.01)findings.push({category:'pos-shifts',severity:'high',title:`Closing total mismatch: ${c.entry_number}`,message:`Recorded sales: ${c.total_sales}, actual sales: ${actual.total.toFixed(2)}`,entityType:'pos_closing',entityId:c.id});if(Number(c.total_transactions)!==actual.count)findings.push({category:'pos-shifts',severity:'medium',title:`Transaction count mismatch: ${c.entry_number}`,message:`Recorded: ${c.total_transactions}, actual: ${actual.count}`,entityType:'pos_closing',entityId:c.id})}
 return findings
}
