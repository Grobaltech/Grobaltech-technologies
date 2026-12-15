/** Work-order workflow and invoice-linkage module: original three checks retained. */
import { AuditSchemaNotReadyError,type AuditModule } from './types'
export const workOrderAuditModule:AuditModule={category:'work-orders',label:'Work Orders',checkCount:3,run:async()=>{throw new AuditSchemaNotReadyError('work-orders','work orders, services and parts are not yet ported')}}