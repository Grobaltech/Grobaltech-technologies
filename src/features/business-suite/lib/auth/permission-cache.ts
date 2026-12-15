import { supabase } from '../../../../lib/supabase'
const CACHE_TTL_MS=5*60*1000
interface Entry {loadedAt:number;builtinOverrides:Map<string,boolean>;customRolePerms:Map<string,boolean>;customRoleMap:Map<string,{baseRole:string;name:string}>}
const cache=new Map<string,Entry>()
export async function warmPermissionCache(tenantId:string):Promise<void>{
 const old=cache.get(tenantId);if(old&&Date.now()-old.loadedAt<CACHE_TTL_MS)return
 const entry:Entry={loadedAt:Date.now(),builtinOverrides:new Map(),customRolePerms:new Map(),customRoleMap:new Map()}
 const [overrides,roles]=await Promise.all([
  supabase.from('business_suite_role_permission_overrides').select('role,custom_role_id,permission_key,is_granted').eq('tenant_id',tenantId),
  supabase.from('business_suite_custom_roles').select('id,base_role,name').eq('tenant_id',tenantId),
 ])
 if(overrides.error&&!/does not exist|schema cache/i.test(overrides.error.message))throw new Error(overrides.error.message)
 if(roles.error&&!/does not exist|schema cache/i.test(roles.error.message))throw new Error(roles.error.message)
 for(const row of overrides.data??[]){if(row.role)entry.builtinOverrides.set(`${row.role}:${row.permission_key}`,!!row.is_granted);else if(row.custom_role_id)entry.customRolePerms.set(`${row.custom_role_id}:${row.permission_key}`,!!row.is_granted)}
 for(const row of roles.data??[])entry.customRoleMap.set(row.id,{baseRole:row.base_role,name:row.name})
 cache.set(tenantId,entry)
}
export function getPermissionOverride(t:string,r:string,p:string){return cache.get(t)?.builtinOverrides.get(`${r}:${p}`)}
export function getCustomRolePermission(t:string,r:string,p:string){return cache.get(t)?.customRolePerms.get(`${r}:${p}`)}
export function getCustomRoleBaseRole(t:string,r:string){return cache.get(t)?.customRoleMap.get(r)?.baseRole}
export function getCustomRoleName(t:string,r:string){return cache.get(t)?.customRoleMap.get(r)?.name}
export function getCachedCustomRoles(t:string){return [...(cache.get(t)?.customRoleMap.entries()??[])].map(([id,v])=>({id,...v}))}
export function invalidatePermissionCache(t:string){cache.delete(t)}
