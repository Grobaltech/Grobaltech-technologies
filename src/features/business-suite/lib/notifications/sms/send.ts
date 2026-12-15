import { supabase } from '../../../../../lib/supabase'
import type { SendSmsRequest,SendSmsResult } from '../types'
export async function sendSmsWithLogging(request:SendSmsRequest):Promise<SendSmsResult & {logId?:string}>{
 const {data,error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'send_sms',...request}})
 if(error)return {success:false,errorMessage:error.message}
 return data as SendSmsResult & {logId?:string}
}
export async function getSmsUsage(tenantId:string){
 const {data,error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'usage',tenantId,channel:'sms'}})
 if(error)throw error
 return data
}
