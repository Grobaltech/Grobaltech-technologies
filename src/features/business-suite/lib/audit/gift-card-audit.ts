/** Gift-card current balances reconciled against the latest tenant transaction. */
import { supabase } from '../../../../lib/supabase'
import { readAuditResult } from './audit-data'
import type { AuditModule,AuditFinding } from './types'
export const giftCardAuditModule:AuditModule={category:'gift-cards',label:'Gift Cards',checkCount:1,run:runGiftCardAudit}
async function runGiftCardAudit(tenantId:string):Promise<AuditFinding[]>{
 const [cards,tx]=await Promise.all([
  readAuditResult(supabase.from('business_suite_gift_cards').select('id,card_number,current_balance').eq('tenant_id',tenantId).limit(10000), { maxRows: 10000, label: 'business_suite_gift_cards' }),
  readAuditResult(supabase.from('business_suite_gift_card_transactions').select('gift_card_id,balance_after,created_at').eq('tenant_id',tenantId).order('created_at',{ascending:false}).limit(30000), { maxRows: 30000, label: 'business_suite_gift_card_transactions' })
 ])
 if(cards.error)throw new Error(cards.error.message);if(tx.error)throw new Error(tx.error.message)
 const latest=new Map<string,number>();for(const r of tx.data??[])if(!latest.has(r.gift_card_id))latest.set(r.gift_card_id,Number(r.balance_after||0))
 const findings:AuditFinding[]=[]
 for(const c of cards.data??[]){const b=latest.get(c.id);if(b!==undefined&&Math.abs(Number(c.current_balance||0)-b)>.01)findings.push({category:'gift-cards',severity:'high',title:`Balance mismatch: Card ${c.card_number}`,message:`Current balance: ${c.current_balance}, last transaction balance: ${b.toFixed(2)}`,entityType:'gift_card',entityId:c.id})}
 return findings
}
