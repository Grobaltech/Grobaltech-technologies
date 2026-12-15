import type { EntityType } from './events';
export function getTenantChannel(tenantId: string, entityType: EntityType): string { return `tenant:${tenantId}:${entityType}s`; }
export function getTenantNotificationsChannel(tenantId: string): string { return `tenant:${tenantId}:notifications`; }
export function getWorkOrderChannel(id: string): string { return `work-order:${id}`; }
export function getEstimateChannel(id: string): string { return `estimate:${id}`; }
export function getStaffChatChannel(id: string): string { return `staff-chat:${id}`; }
export function getAccountChannel(userId: string): string { return `account:${userId}`; }
export function parseChannel(channel: string): { type:'tenant'|'account'|'work-order'|'estimate'|'staff-chat'|'unknown'; tenantId?:string; userId?:string; entityType?:string; resourceId?:string } {
 const p=channel.split(':');
 if(p[0]==='tenant'&&p.length>=3)return {type:'tenant',tenantId:p[1],entityType:p[2]};
 if(p[0]==='account'&&p.length===2)return {type:'account',userId:p[1]};
 if(p[0]==='work-order'&&p.length===2)return {type:'work-order',resourceId:p[1]};
 if(p[0]==='estimate'&&p.length===2)return {type:'estimate',resourceId:p[1]};
 if(p[0]==='staff-chat'&&p.length===2)return {type:'staff-chat',resourceId:p[1]};
 return {type:'unknown'};
}
export function canSubscribe(channel:string,userTenantId:string,userId?:string,resourceTenantId?:string):boolean {
 const p=parseChannel(channel);
 if(p.type==='tenant')return p.tenantId===userTenantId;
 if(p.type==='account')return !!userId&&p.userId===userId;
 if(p.type==='work-order'||p.type==='estimate'||p.type==='staff-chat')return !!resourceTenantId&&resourceTenantId===userTenantId;
 return false;
}
export function getDefaultTenantChannels(id:string):string[] {
 return ['item','service','service-type','service-type-group','category','customer','vehicle','vehicle-type','sale','held-sale','work-order','appointment','estimate','insurance-company','insurance-assessor','estimate-template','inspection-template','supplier','purchase','warehouse','warehouse-stock','stock-transfer','pos-profile','table','reservation','user','settings','staff-chat'].map(e=>getTenantChannel(id,e as EntityType)).concat(getTenantNotificationsChannel(id));
}
