import { supabase } from '../../../../../lib/supabase'
import type { SmsProvider } from '../types'
export interface SmsSettingsSummary { is_enabled:boolean; provider:SmsProvider; daily_limit:number|null; monthly_limit:number|null }
export async function getSmsSettings(tenantId:string):Promise<SmsSettingsSummary>{
 const {data,error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'get_sms_settings',tenantId}})
 if(error)throw error
 return data.settings as SmsSettingsSummary
}
export async function saveSmsSettings(input:{tenantId:string;provider:SmsProvider;isEnabled:boolean;credentials:Record<string,unknown>;dailyLimit?:number|null;monthlyLimit?:number|null}):Promise<void>{
 const {error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'save_sms_settings',...input}})
 if(error)throw error
}
