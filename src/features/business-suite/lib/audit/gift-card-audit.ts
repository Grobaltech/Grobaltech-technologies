/** Gift-card balance module: original transaction reconciliation check retained. */
import { AuditSchemaNotReadyError,type AuditModule } from './types'
export const giftCardAuditModule:AuditModule={category:'gift-cards',label:'Gift Cards',checkCount:1,run:async()=>{throw new AuditSchemaNotReadyError('gift-cards','gift card and gift card transaction tables are not yet ported')}}