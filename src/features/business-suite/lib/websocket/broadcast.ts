import type { SupabaseClient } from '@supabase/supabase-js';
import type { EntityType, ActionType, DataChangeEvent } from './events';
import { getTenantChannel, getAccountChannel } from './channels';
let client:SupabaseClient|undefined;
export function configureRealtimeBroadcast(supabase:SupabaseClient):void{client=supabase;}
export interface BroadcastMessage{tenantId:string;entityType:EntityType;action:ActionType;id:string;data?:Record<string,unknown>;}
export interface AccountBroadcastMessage{userId:string;entityType:EntityType;action:ActionType;id:string;data?:Record<string,unknown>;}
export function broadcastChange(tenantId:string,entityType:EntityType,action:ActionType,id:string,data?:Record<string,unknown>):void {
 if(!client){console.warn('[Business Suite realtime] Configure Supabase broadcast client before publishing.');return;}
 const event:DataChangeEvent={type:entityType,action,tenantId,id,data,timestamp:Date.now()};
 void client.channel(getTenantChannel(tenantId,entityType),{config:{private:true}}).send({type:'broadcast',event:'data-change',payload:event}).then(({error})=>{if(error)console.warn('[Business Suite realtime] Broadcast failed:',error.message);});
}
export function broadcastAccountChange(userId:string,entityType:EntityType,action:ActionType,id:string,data?:Record<string,unknown>):void {
 if(!client){console.warn('[Business Suite realtime] Configure Supabase broadcast client before publishing.');return;}
 const event:DataChangeEvent={type:entityType,action,userId,id,data,timestamp:Date.now()};
 void client.channel(getAccountChannel(userId),{config:{private:true}}).send({type:'broadcast',event:'data-change',payload:event}).then(({error})=>{if(error)console.warn('[Business Suite realtime] Account broadcast failed:',error.message);});
}
export interface LogAndBroadcastOptions{userId?:string|null;entityName?:string;activityAction?:'create'|'update'|'delete';metadata?:Record<string,unknown>;description?:string;}
export function logAndBroadcast(tenantId:string,entityType:EntityType,action:ActionType,id:string,options?:LogAndBroadcastOptions,data?:Record<string,unknown>):void{
 broadcastChange(tenantId,entityType,action,id,data);
 void import('../utils/activity-log').then(({logActivity})=>logActivity({tenantId,userId:options?.userId||undefined,action:options?.activityAction||({created:'create',updated:'update',deleted:'delete'} as const)[action],entityType:entityType.replace(/-/g,'_'),entityId:id==='bulk'?undefined:id,entityName:options?.entityName,description:options?.description,metadata:options?.metadata})).catch(error=>console.warn('[Business Suite realtime] Activity log failed:',error));
}
