/** POS shift closing totals module: original two closing reconciliation checks retained. */
import { AuditSchemaNotReadyError,type AuditModule } from './types'
export const posShiftAuditModule:AuditModule={category:'pos-shifts',label:'POS Shifts',checkCount:2,run:async()=>{throw new AuditSchemaNotReadyError('pos-shifts','POS opening and closing shift tables are not yet ported')}}