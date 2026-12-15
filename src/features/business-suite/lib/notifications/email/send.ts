import { supabase } from '../../../../../lib/supabase'
import type { SendEmailRequest,SendEmailResult } from '../types'
export async function sendEmailWithLogging(request:SendEmailRequest):Promise<SendEmailResult & {logId?:string}>{
 const {data,error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'send_email',...request}})
 if(error)return {success:false,errorMessage:error.message}
 return data as SendEmailResult & {logId?:string}
}
