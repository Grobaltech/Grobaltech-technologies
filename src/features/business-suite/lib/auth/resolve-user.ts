import {supabase} from '../../../../lib/supabase'
export interface BusinessSuiteSessionUser{id:string;accountId?:string|null;email?:string|null;name?:string|null;role?:string|null;tenantId:string}
export async function resolveUserId(session:{user:BusinessSuiteSessionUser},tenantId?:string):Promise<string|null>{
 const target=tenantId||session.user.tenantId;if(!target)return null
 const {data:auth,error}=await supabase.auth.getUser();if(error||!auth.user||auth.user.id!==session.user.id)return null
 const {data:tenant,error:te}=await supabase.from('grobaltech_tenants').select('id,owner_user_id').eq('id',target).eq('feature_key','business_suite').eq('status','active').maybeSingle()
 if(te||!tenant)return null
 if(tenant.owner_user_id===auth.user.id)return auth.user.id
 const {data:member,error:me}=await supabase.from('business_suite_members').select('user_id').eq('tenant_id',target).eq('user_id',auth.user.id).eq('active',true).maybeSingle()
 return !me&&member?auth.user.id:null
}
export async function resolveUserIdRequired(session:{user:BusinessSuiteSessionUser},tenantId?:string):Promise<string>{const id=await resolveUserId(session,tenantId);if(!id)throw new Error('USER_NOT_FOUND');return id}
/** User records are provisioned by tenant membership workflows, never recreated during authentication. */
export async function autoCreateUserFromAccount():Promise<null>{return null}
