/** Supplier balance reconciliation against tenant purchase commitments and payments. */
import { supabase } from '../../../../lib/supabase'
import { readAuditResult } from './audit-data'
import type { AuditModule,AuditFinding } from './types'
export const supplierAuditModule:AuditModule={category:'suppliers',label:'Suppliers',checkCount:1,run:runSupplierAudit}
async function runSupplierAudit(tenantId:string):Promise<AuditFinding[]>{
 const [suppliers,purchases]=await Promise.all([
  readAuditResult(supabase.from('business_suite_suppliers').select('id,name,balance').eq('tenant_id',tenantId).limit(10000), { maxRows: 10000, label: 'business_suite_suppliers' }),
  readAuditResult(supabase.from('business_suite_purchases').select('supplier_id,grand_total,total,paid_amount,status,is_return').eq('tenant_id',tenantId).limit(30000), { maxRows: 30000, label: 'business_suite_purchases' })
 ])
 if(suppliers.error)throw new Error(suppliers.error.message);if(purchases.error)throw new Error(purchases.error.message)
 const expected=new Map<string,number>()
 for(const p of purchases.data??[]){if(!p.supplier_id||p.status==='cancelled'||p.is_return)continue;expected.set(p.supplier_id,(expected.get(p.supplier_id)??0)+Math.max(0,Number(p.grand_total??p.total??0)-Number(p.paid_amount||0)))}
 const findings:AuditFinding[]=[]
 for(const s of suppliers.data??[]){const ledger=expected.get(s.id);if(ledger===undefined)continue;const recorded=Number(s.balance||0);if(Math.abs(recorded-ledger)>.01)findings.push({category:'suppliers',severity:'high',title:`Supplier balance mismatch: ${s.name}`,message:`Supplier balance: ${recorded.toFixed(2)}, unpaid purchase balance: ${ledger.toFixed(2)}. Review credit notes, opening balances and supplier payments before adjustment.`,entityType:'supplier',entityId:s.id})}
 return findings
}
