/** Business Suite integrity audit contracts (React + Supabase edition of Smart ERP audit/types.ts). */
export type AuditCategory = 'sales'|'purchases'|'stock'|'accounting'|'customers'|'suppliers'|'work-orders'|'layaways'|'gift-cards'|'pos-shifts'
export type AuditSeverity = 'low'|'medium'|'high'|'critical'
export interface AuditFinding { category: AuditCategory; severity: AuditSeverity; title: string; message: string; entityType?: string; entityId?: string }
export interface AuditModuleResult { category: AuditCategory; label: string; findings: AuditFinding[]; checkedCount: number }
export interface AuditProgress { status:'idle'|'running'|'completed'|'error'; currentCategory:string|null; completedCategories:number; totalCategories:number; totalFindings:number; startedAt:string|null; completedAt:string|null; error?:string }
export interface AuditModule { category:AuditCategory; label:string; checkCount:number; run:(tenantId:string)=>Promise<AuditFinding[]> }
export class AuditSchemaNotReadyError extends Error { constructor(category:AuditCategory, detail:string) { super(`The ${category} audit is waiting for its Business Suite data tables: ${detail}`); this.name='AuditSchemaNotReadyError' } }
