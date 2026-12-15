import { supabase } from '../../../../lib/supabase'

export type SerialNumberStatus = 'available'|'reserved'|'sold'|'returned'|'defective'|'scrapped'|'lost'
export interface ItemSerialNumber {
  id:string; tenant_id:string; item_id:string; warehouse_id:string|null;
  serial_number:string; status:SerialNumberStatus; created_at?:string; updated_at?:string
}
export interface CreateMovementParams {
  tenantId:string; serialNumberId:string; fromStatus:SerialNumberStatus|null; toStatus:SerialNumberStatus;
  fromWarehouseId?:string|null; toWarehouseId?:string|null; referenceType?:string|null;
  referenceId?:string|null; changedBy?:string|null; notes?:string|null
}
export interface SerialSelectionParams {tenantId:string;serialNumberIds:string[];itemId?:string;warehouseId?:string|null;newStatus?:SerialNumberStatus;referenceType?:string;referenceId?:string;changedBy?:string|null;notes?:string|null}
async function invokeSerialAction<T>(action:string,params:Record<string,unknown>):Promise<T>{
  const {data,error}=await supabase.functions.invoke('business-suite-serial-numbers',{body:{action,...params}})
  if(error) throw new Error(error.message||'Serial number operation failed')
  if(data?.error) throw new Error(String(data.error))
  return data as T
}
/** Record a status/warehouse movement through the trusted backend. */
export function createSerialMovement(params:CreateMovementParams){return invokeSerialAction<{movement:unknown}>('create_movement',params)}
/** Read and validate serials server-side to avoid relying on stale browser state. */
export async function validateSerialAvailability(tenantId:string,serialNumberIds:string[],expectedItemId:string,expectedWarehouseId:string|null):Promise<ItemSerialNumber[]>{
  if(!serialNumberIds.length)return []
  const data=await invokeSerialAction<{serials:ItemSerialNumber[]}>('validate_availability',{tenantId,serialNumberIds,expectedItemId,expectedWarehouseId})
  return data.serials??[]
}
/** Atomically allocate selected serials and append movement history. */
export function allocateSerials(params:SerialSelectionParams & {newStatus:SerialNumberStatus;referenceType:string;referenceId:string}){
  if(!params.serialNumberIds.length)return Promise.resolve()
  return invokeSerialAction('allocate',{...params})
}
/** Atomically transfer selected serials and append movement history. */
export function transferSerials(params:SerialSelectionParams & {toWarehouseId:string;referenceType:string;referenceId:string}){
  if(!params.serialNumberIds.length)return Promise.resolve()
  return invokeSerialAction('transfer',{...params})
}
/** Expand line/comma separated serials and numeric ranges (maximum 1,001 values per range). */
export function parseSerialNumberInput(input:string):string[]{
  const lines=input.split(/[\n,]/).map(s=>s.trim()).filter(Boolean),result:string[]=[]
  for(const line of lines){
    const match=line.match(/^([A-Za-z]*)(\d+)\s*-\s*([A-Za-z]*)(\d+)$/)
    if(match){
      const prefix=match[1]||match[3],start=Number.parseInt(match[2],10),end=Number.parseInt(match[4],10)
      if(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&end>=start&&end-start<=1000){
        for(let n=start;n<=end;n++)result.push(prefix+String(n).padStart(match[2].length,'0'))
        continue
      }
    }
    result.push(line)
  }
  return [...new Set(result)]
}
/** Tenant-scoped duplicate check, executed by the backend under membership/RLS checks. */
export async function checkDuplicateSerials(tenantId:string,itemId:string,serialNumbers:string[]):Promise<string[]>{
  if(!serialNumbers.length)return []
  const data=await invokeSerialAction<{duplicates:string[]}>('check_duplicates',{tenantId,itemId,serialNumbers})
  return data.duplicates??[]
}
