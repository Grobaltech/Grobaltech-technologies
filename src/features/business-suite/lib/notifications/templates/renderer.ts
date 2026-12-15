import { supabase } from '../../../../../lib/supabase'
export interface RenderContext { tenantId:string; customerId?:string|null; vehicleId?:string|null; workOrderId?:string|null; appointmentId?:string|null; saleId?:string|null; estimateId?:string|null; variables?:Record<string,string> }
export async function renderTemplate(template:string,context:RenderContext):Promise<string>{
 const {data,error}=await supabase.functions.invoke('business-suite-notifications',{body:{action:'render_template',tenantId:context.tenantId,template,context}})
 if(error) throw error
 if(typeof data?.rendered!=='string') throw new Error(data?.error||'Template rendering failed')
 return data.rendered
}
