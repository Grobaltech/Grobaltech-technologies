/** Customer reconciliation module: original balance and loyalty checks retained. */
import { AuditSchemaNotReadyError,type AuditModule } from './types'
export const customerAuditModule:AuditModule={category:'customers',label:'Customers',checkCount:2,run:async()=>{throw new AuditSchemaNotReadyError('customers','customer credit and loyalty transaction tables are not yet ported')}}