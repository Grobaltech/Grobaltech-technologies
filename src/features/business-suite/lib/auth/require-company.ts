import {supabase} from '../../../../lib/supabase'
import {authWithCompany,type BusinessSuiteAuthContext} from './company-auth'
export type RequireCompanyResult={session:BusinessSuiteAuthContext;error?:never}|{session?:never;error:{status:401|403;message:string}}
export async function requireCompanyAuth(tenantSlug:string):Promise<RequireCompanyResult>{
 const session=await authWithCompany(tenantSlug);if(session)return{session}
 const {data}=await supabase.auth.getUser()
 return data.user?{error:{status:403,message:'Business Suite workspace context required.'}}:{error:{status:401,message:'Unauthorized.'}}
}
export function getTenantId(session:BusinessSuiteAuthContext){if(!session.tenantId)throw new Error('Session does not have Business Suite workspace context');return session.tenantId}
