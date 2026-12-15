import { supabase } from '../../../../lib/supabase'
import type { TriggerEvent } from './types'
import type { RenderContext } from './templates/renderer'
export type { TriggerEvent }
export interface TriggerContext extends RenderContext { recipientPhone?:string; recipientEmail?:string }
export async function triggerNotification(tenantId:string,event:TriggerEvent,context:TriggerContext):Promise<void>{
 const {error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'trigger',tenantId,event,context}})
 if(error) console.error('Business Suite notification trigger failed:',error.message)
}
