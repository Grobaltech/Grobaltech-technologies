/** Supabase-backed audit orchestrator, replacing Smart ERP's Drizzle/server runner and websocket broadcaster. */
import { supabase } from '../../../../lib/supabase'
import type { AuditModule,AuditProgress,AuditFinding } from './types'
import { saleAuditModule } from './sale-audit'
import { purchaseAuditModule } from './purchase-audit'
import { stockAuditModule } from './stock-audit'
import { accountingAuditModule } from './accounting-audit'
import { customerAuditModule } from './customer-audit'
import { supplierAuditModule } from './supplier-audit'
import { workOrderAuditModule } from './work-order-audit'
import { layawayAuditModule } from './layaway-audit'
import { giftCardAuditModule } from './gift-card-audit'
import { posShiftAuditModule } from './pos-shift-audit'
export const ALL_AUDIT_MODULES:AuditModule[]=[saleAuditModule,purchaseAuditModule,stockAuditModule,accountingAuditModule,customerAuditModule,supplierAuditModule,workOrderAuditModule,layawayAuditModule,giftCardAuditModule,posShiftAuditModule]
const progressMap=new Map<string,AuditProgress>()
const idle=():AuditProgress=>({status:'idle',currentCategory:null,completedCategories:0,totalCategories:ALL_AUDIT_MODULES.length,totalFindings:0,startedAt:null,completedAt:null})
export function getAuditProgress(tenantId:string):AuditProgress{return progressMap.get(tenantId)??idle()}
export function isAuditRunning(tenantId:string):boolean{return progressMap.get(tenantId)?.status==='running'}
async function storeFinding(tenantId:string,finding:AuditFinding,auditId:string,type='anomaly'){const {error}=await supabase.from('business_suite_ai_alerts').insert({tenant_id:tenantId,type,severity:finding.severity,title:finding.title,message:finding.message,entity_type:finding.entityType??'audit',entity_id:finding.entityId??null,metadata:{auditId,auditCategory:finding.category}});if(error)throw new Error(error.message)}
/** Runs modules sequentially and stores results in the tenant's AI alerts. */
export async function runFullAudit(tenantId:string):Promise<AuditProgress>{
 if(isAuditRunning(tenantId))return getAuditProgress(tenantId)
 const auditId=`audit-${Date.now()}`,p:AuditProgress={...idle(),status:'running',startedAt:new Date().toISOString()};progressMap.set(tenantId,p)
 try{
  const {error:cleanupError}=await supabase.from('business_suite_ai_alerts').delete().eq('tenant_id',tenantId).not('metadata->>auditId','is',null)
  if(cleanupError)throw new Error(cleanupError.message)
  for(const mod of ALL_AUDIT_MODULES){p.currentCategory=mod.label
   try{const findings=await mod.run(tenantId);for(const finding of findings){try{await storeFinding(tenantId,finding,auditId)}catch(e){console.error('[Business Suite Audit] Could not store finding',e)}}p.totalFindings+=findings.length}
   catch(error){const message=error instanceof Error?error.message:'Unknown audit error';await storeFinding(tenantId,{category:mod.category,severity:'high',title:`Audit module "${mod.label}" could not complete`,message,entityType:'audit'},auditId,'error').catch(e=>console.error('[Business Suite Audit] Could not store module error',e));p.totalFindings++}
   p.completedCategories++
  }
  p.status='completed';p.currentCategory=null;p.completedAt=new Date().toISOString();return {...p}
 }catch(error){p.status='error';p.error=error instanceof Error?error.message:'Unknown audit error';p.completedAt=new Date().toISOString();throw error}
}
export function startFullAudit(tenantId:string):void{void runFullAudit(tenantId).catch(error=>console.error('[Business Suite Audit] Full audit failed',error))}
