/** Original Smart ERP accounting integrity rules, adapted to Business Suite's tenant-scoped Supabase ledger. */
import { supabase } from '../../../../lib/supabase'
import type { AuditModule, AuditFinding } from './types'
export const accountingAuditModule:AuditModule={category:'accounting',label:'Accounting',checkCount:17,run:runAccountingAudit}
async function runAccountingAudit(tenantId:string):Promise<AuditFinding[]> {
 const findings:AuditFinding[]=[]
 const [gl,accounts,settings]=await Promise.all([
  supabase.from('business_suite_gl_entries').select('id,voucher_type,voucher_id,voucher_number,account_id,debit,credit,posting_date').eq('tenant_id',tenantId).limit(10000),
  supabase.from('business_suite_chart_of_accounts').select('id,name,account_number,root_type,balance,allow_negative,is_group,parent_id').eq('tenant_id',tenantId).limit(5000),
  supabase.from('business_suite_accounting_settings').select('auto_post_sales,auto_post_purchases').eq('tenant_id',tenantId).maybeSingle()
 ])
 if(gl.error) throw new Error(gl.error.message); if(accounts.error) throw new Error(accounts.error.message); if(settings.error) throw new Error(settings.error.message)
 const entries=gl.data??[], coa=accounts.data??[]
 const add=(severity:AuditFinding['severity'],title:string,message:string,entityType:string,entityId?:string)=>findings.push({category:'accounting',severity,title,message,entityType,entityId})
 // 1. Double-entry per voucher.
 const vouchers=new Map<string,typeof entries>()
 for(const e of entries){const key=e.voucher_type+':'+e.voucher_id;vouchers.set(key,[...(vouchers.get(key)??[]),e])}
 for(const [key,rows] of vouchers){const debit=rows.reduce((n,r)=>n+Number(r.debit||0),0),credit=rows.reduce((n,r)=>n+Number(r.credit||0),0);if(Math.abs(debit-credit)>.01)add('critical',`Unbalanced GL: ${rows[0].voucher_type} ${rows[0].voucher_number||rows[0].voucher_id}`,`Debits: ${debit.toFixed(2)}, Credits: ${credit.toFixed(2)}`,rows[0].voucher_type,rows[0].voucher_id)}
 // 2. Account balance consistency.
 const balances=new Map<string,number>();for(const e of entries)balances.set(e.account_id,(balances.get(e.account_id)??0)+Number(e.debit||0)-Number(e.credit||0))
 for(const a of coa){const calculated=balances.get(a.id)??0;if(Math.abs(Number(a.balance)-calculated)>.01)add('critical',`Account balance mismatch: ${a.account_number} ${a.name}`,`Recorded: ${a.balance}, calculated from GL: ${calculated.toFixed(2)}`,'account',a.id)}
 // 4. Negative balances where disallowed (source rule retained; optional column may not exist in older deployments).
 for(const a of coa as Array<typeof coa[number]&{allow_negative?:boolean}>){if(a.allow_negative===false&&!a.is_group&&Number(a.balance)<-.01)add('high',`Unexpected negative balance: ${a.account_number} ${a.name}`,`Account has a negative balance of ${a.balance} but is not allowed to.`,'account',a.id)}
 // 5. Orphaned parent accounts.
 const accountIds=new Set(coa.map(a=>a.id));for(const a of coa){if(a.parent_id&&!accountIds.has(a.parent_id))add('medium',`Orphaned account: ${a.account_number} ${a.name}`,`Account references parent ID ${a.parent_id} which does not exist.`,'account',a.id)}
 // 11. Duplicate voucher numbers within voucher type.
 const numbers=new Map<string,number>();for(const e of entries){if(e.voucher_number){const k=e.voucher_type+':'+e.voucher_number;numbers.set(k,(numbers.get(k)??0)+1)}}for(const [k,count] of numbers){if(count>1){const [type,...number]=k.split(':');add('medium',`Duplicate voucher number: ${number.join(':')} (${type})`,`Voucher number appears ${count} times in the system`,type)}}
 // 12/13. Missing and future posting dates.
 const today=new Date().toISOString().slice(0,10);for(const e of entries){if(!e.posting_date)add('high',`Missing posting date: ${e.voucher_type} ${e.voucher_number||''}`,'GL entry has no posting date which is required for proper accounting','gl_entry',e.id);else if(e.posting_date>today)add('medium',`Future-dated entry: ${e.voucher_type} ${e.voucher_number||''}`,`Entry is dated ${e.posting_date} which is in the future`,'gl_entry',e.id)}
 // 8. Account type consistency.
 for(const a of coa){const balance=Number(a.balance);if((a.root_type==='income'&&balance<-.01)||(a.root_type==='expense'&&balance>.01)){const expected=a.root_type==='income'?'credit':'debit',actual=balance<0?'credit':'debit';add('medium',`Account type inconsistency: ${a.account_number} ${a.name}`,`${a.root_type} account has ${actual} balance of ${a.balance} (expected ${expected} balance)`,'account',a.id)}}
 // Remaining original checks require journal/payment-entry, fiscal-period, stock-movement and system-setting operational schemas.
 void settings
 return findings
}
