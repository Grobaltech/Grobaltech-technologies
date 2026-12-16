import {supabase,isSupabaseConfigured} from '../../../../../lib/supabase'
import type {BusinessSuiteTenantContext} from '../../../shared/types/businessSuite'
import type {EfrisConnection,EfrisConnectionInput,EfrisDocument} from '../types/efris'
function ensureConfigured(){if(!isSupabaseConfigured)throw new Error('Business Suite database connection is not configured.')}
export async function getEfrisConnections(workspace:BusinessSuiteTenantContext):Promise<EfrisConnection[]>{
 ensureConfigured()
 const {data,error}=await supabase.from('business_suite_efris_connections').select('id,tenant_id,branch_id,provider_key,provider_name,environment,tin,device_number,status,provider_base_url,last_tested_at,last_error,credentials_configured_at,updated_at').eq('tenant_id',workspace.tenantId).order('created_at',{ascending:true})
 if(error)throw new Error(error.message)
 return (data??[]) as EfrisConnection[]
}
export async function saveEfrisConnection(workspace:BusinessSuiteTenantContext,input:EfrisConnectionInput,connectionId?:string){
 ensureConfigured()
 const endpoint=input.providerBaseUrl.trim()
 if(endpoint&&(!endpoint.startsWith('https://')||endpoint.length>500))throw new Error('Provider endpoint must be a valid HTTPS URL.')
 const tin=input.tin.trim()
 if(!/^\d{10}$/.test(tin))throw new Error('Enter the 10-digit business TIN registered with URA.')
 const values={branch_id:input.branchId||null,provider_key:input.providerKey,provider_name:input.providerKey==='ura_direct'?'Uganda Revenue Authority':input.providerName.trim()||null,environment:input.environment,tin,device_number:input.deviceNumber.trim()||null,provider_base_url:endpoint||null,status:'pending_authorisation',last_error:null,updated_at:new Date().toISOString()}
 if(connectionId){
  const {data,error}=await supabase.from('business_suite_efris_connections').update(values).eq('tenant_id',workspace.tenantId).eq('id',connectionId).select('id').single()
  if(error)throw new Error(error.message);return data
 }
 let query=supabase.from('business_suite_efris_connections').select('id').eq('tenant_id',workspace.tenantId)
 query=input.branchId?query.eq('branch_id',input.branchId):query.is('branch_id',null)
 const {data:existing,error:lookupError}=await query.maybeSingle()
 if(lookupError)throw new Error(lookupError.message)
 if(existing){
  const {data,error}=await supabase.from('business_suite_efris_connections').update(values).eq('tenant_id',workspace.tenantId).eq('id',existing.id).select('id').single()
  if(error)throw new Error(error.message);return data
 }
 const {data,error}=await supabase.from('business_suite_efris_connections').insert({...values,tenant_id:workspace.tenantId}).select('id').single()
 if(error)throw new Error(error.message);return data
}
export async function saveEfrisCredentials(workspace:BusinessSuiteTenantContext,connectionId:string,credentials:Record<string,string>){
 ensureConfigured()
 const {data,error}=await supabase.functions.invoke('business-suite-efris-credentials',{body:{tenantId:workspace.tenantId,connectionId,credentials}})
 if(error)throw new Error(error.message)
 if(data?.error)throw new Error(String(data.error))
 if(!data?.stored)throw new Error('Credential vault did not confirm storage.')
 return data as {stored:boolean;message:string}
}
export async function getEfrisDocuments(workspace:BusinessSuiteTenantContext,branchId?:string):Promise<EfrisDocument[]>{
 ensureConfigured()
 let query=supabase.from('business_suite_efris_documents').select('id,document_type,status,fiscal_document_number,verification_code,verification_qr,attempt_count,last_error,submitted_at,accepted_at,created_at').eq('tenant_id',workspace.tenantId).order('created_at',{ascending:false}).limit(30)
 if(branchId)query=query.eq('branch_id',branchId)
 const {data,error}=await query
 if(error)throw new Error(error.message)
 return (data??[]) as EfrisDocument[]
}
