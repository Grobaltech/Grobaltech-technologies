/**
 * Import execution adapter.
 * Parsing and validation run in the browser; writes are delegated to a trusted Edge Function.
 * The legacy Drizzle transaction runner is intentionally not run in the browser.
 */
import { supabase } from '../../../../lib/supabase'
import type { EntityConfig } from './entity-config'
import type { ParsedRow } from './import-utils'
import { getJob, updateJob } from './import-job-store'
export interface ImportJobParams {
  jobId:string;tenantId:string;userId:string;entityName:string;entityConfig:EntityConfig;
  businessType:string|undefined;validRows:ParsedRow[];mode:'insert'|'update';skipErrors:boolean
}
export async function runImportJob(params:ImportJobParams):Promise<void>{
  const job=getJob(params.jobId)
  if(!job) throw new Error('Import job was not registered')
  updateJob(params.jobId,{status:'processing'})
  const {data,error}=await supabase.functions.invoke('business-suite-import-job',{body:{
    jobId:params.jobId,tenantId:params.tenantId,entityName:params.entityName,
    mode:params.mode,skipErrors:params.skipErrors,rows:params.validRows.map(r=>({rowIndex:r.rowIndex,data:r.data}))
  }})
  if(error){
    const message=error.message||'The secure import service is unavailable'
    updateJob(params.jobId,{status:'error',errorMessage:message,completedAt:Date.now()})
    throw new Error(message)
  }
  updateJob(params.jobId,{status:'done',processed:params.validRows.length,imported:data?.imported??0,skipped:data?.skipped??0,autoCreated:data?.autoCreated??0,errors:data?.errors??[],completedAt:Date.now()})
}
