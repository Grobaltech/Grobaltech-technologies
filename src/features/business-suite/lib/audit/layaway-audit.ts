/** Layaway payment module: original two payment/sale-linkage checks retained. */
import { AuditSchemaNotReadyError,type AuditModule } from './types'
export const layawayAuditModule:AuditModule={category:'layaways',label:'Layaways',checkCount:2,run:async()=>{throw new AuditSchemaNotReadyError('layaways','layaway and layaway payment tables are not yet ported')}}