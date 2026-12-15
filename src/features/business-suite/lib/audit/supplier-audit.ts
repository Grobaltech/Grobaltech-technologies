/** Supplier reconciliation module: original balance audit-trail check retained. */
import { AuditSchemaNotReadyError,type AuditModule } from './types'
export const supplierAuditModule:AuditModule={category:'suppliers',label:'Suppliers',checkCount:1,run:async()=>{throw new AuditSchemaNotReadyError('suppliers','supplier balance audit history is not yet ported')}}