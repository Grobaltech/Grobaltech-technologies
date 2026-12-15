import { supabase } from '../../../../lib/supabase'
import { getMyBusinessSuiteTenant } from '../../shared/services/businessSuiteTenantService'
import { broadcastAuthEvent } from './events'
import { checkRateLimit,clearRateLimit,recordRateLimitAttempt,LOGIN_RATE_LIMIT } from './rate-limit'
import { warmPermissionCache } from './permission-cache'
import { registerPermissionOverrides } from './roles'
import { getPermissionOverride,getCustomRolePermission,getCustomRoleBaseRole } from './permission-cache'
registerPermissionOverrides({getPermissionOverride,getCustomRolePermission,getCustomRoleBaseRole})
export interface BusinessSuiteAuthContext { userId:string;accountId:string;email:string;tenantId:string;tenantSlug:string;tenantName:string;role:string;isOwner:boolean;mode:'company' }
async function resolveWorkspace(userId:string,tenantSlug:string):Promise<BusinessSuiteAuthContext|null> {
 const tenant=await getMyBusinessSuiteTenant(tenantSlug); if(!tenant) return null
 const [{data:membership,error:memberError},{data:owner,error:ownerError}]=await Promise.all([
  supabase.from('business_suite_members').select('role,active').eq('tenant_id',tenant.tenantId).eq('user_id',userId).eq('active',true).maybeSingle(),
  supabase.from('grobaltech_tenants').select('owner_user_id').eq('id',tenant.tenantId).eq('owner_user_id',userId).eq('feature_key','business_suite').eq('status','active').maybeSingle(),
 ])
 if(memberError||ownerError) throw new Error('Unable to verify your Business Suite workspace access.')
 const isOwner=Boolean(owner)
 if(!membership?.active&&!isOwner) return null
 await warmPermissionCache(tenant.tenantId)
 return {userId,accountId:userId,email:(await supabase.auth.getUser()).data.user?.email??'',tenantId:tenant.tenantId,tenantSlug:tenant.tenantSlug,tenantName:tenant.companyName,role:isOwner?'owner':membership.role,isOwner,mode:'company'}
}
export async function companySignIn(email:string,password:string,tenantSlug:string):Promise<BusinessSuiteAuthContext> {
 const normalized=email.trim().toLowerCase()
 if(checkRateLimit(normalized,LOGIN_RATE_LIMIT).limited) throw new Error('Too many sign-in attempts. Please try again later.')
 const {data,error}=await supabase.auth.signInWithPassword({email:normalized,password})
 if(error||!data.user){recordRateLimitAttempt(normalized,LOGIN_RATE_LIMIT);throw new Error('Invalid email or password.')}
 try {
  const context=await resolveWorkspace(data.user.id,tenantSlug)
  if(!context) throw new Error('You do not have access to this active Business Suite workspace.')
  clearRateLimit(normalized,LOGIN_RATE_LIMIT.category);broadcastAuthEvent('login','company');return context
 } catch(e) { throw e }
}
export async function authWithCompany(tenantSlug:string):Promise<BusinessSuiteAuthContext|null> {
 const {data,error}=await supabase.auth.getUser();if(error) throw new Error(error.message);if(!data.user)return null
 return resolveWorkspace(data.user.id,tenantSlug)
}
export async function companySignOut(){broadcastAuthEvent('logout','company')}
export const handlers=null
export const auth=authWithCompany
export const signIn=companySignIn
export const signOut=companySignOut
