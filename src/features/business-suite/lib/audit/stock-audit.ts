/** Stock consistency module: original three checks retained; awaits inventory movement/warehouse schema conversion. */
import { AuditSchemaNotReadyError,type AuditModule } from './types'
export const stockAuditModule:AuditModule={category:'stock',label:'Stock',checkCount:3,run:async()=>{throw new AuditSchemaNotReadyError('stock','warehouse balances and stock movement tables are not yet ported')}}