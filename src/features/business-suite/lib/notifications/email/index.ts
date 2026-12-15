import { supabase } from '../../../../../lib/supabase'
import type { SendEmailResult } from '../types'
export async function sendEmail(tenantId:string,to:string|string[],subject:string,htmlBody:string,textBody?:string):Promise<SendEmailResult>{
 const {data,error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'send_email',tenantId,to,subject,body:htmlBody,textBody}})
 if(error)return {success:false,errorMessage:error.message}
 return data as SendEmailResult
}
