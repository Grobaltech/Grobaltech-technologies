import { supabase } from '../../../../../lib/supabase'
import type { SendSmsResult } from '../types'
export async function sendSms(tenantId:string,to:string,message:string):Promise<SendSmsResult>{
 const {data,error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'send_sms',tenantId,to,message}})
 if(error)return {success:false,errorMessage:error.message}
 return data as SendSmsResult
}
export async function testSmsConnection(tenantId:string):Promise<{success:boolean;message:string}>{
 const {data,error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'test_sms',tenantId}})
 return error?{success:false,message:error.message}:data
}
