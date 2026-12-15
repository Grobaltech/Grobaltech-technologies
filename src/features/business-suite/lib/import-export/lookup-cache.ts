import { supabase } from '../../../../lib/supabase'
export interface LookupCacheOptions { ttl?:number; batchSize?:number }
export interface LookupConfig { entity:string; table:string; matchField:string; valueField:string }
const ALLOWED_LOOKUP_TABLES = new Set(['business_suite_categories','business_suite_suppliers','business_suite_customers','business_suite_service_type_groups'])
export class LookupCache {
  private cache=new Map<string,{data:Map<string,string>;expires:number}>()
  private options:Required<LookupCacheOptions>
  constructor(_tableResolver?:(tableName:string)=>unknown,options:LookupCacheOptions={}) {
    this.options={ttl:options.ttl??5*60_000,batchSize:options.batchSize??500}
  }
  async get(config:LookupConfig,value:string,tenantId:string):Promise<string|null>{
    const map=await this.getBatch(config,[value],tenantId)
    return map.get(value.toLowerCase().trim())??null
  }
  async getBatch(config:LookupConfig,values:string[],tenantId:string):Promise<Map<string,string>>{
    const table=config.table.startsWith('business_suite_')?config.table:`business_suite_${config.table}`
    if(!ALLOWED_LOOKUP_TABLES.has(table)) throw new Error(`Lookup table is not enabled for import: ${table}`)
    if(!/^[a-z_]+$/.test(config.matchField)||!['id'].includes(config.valueField)) throw new Error('Unsupported lookup field configuration')
    const key=`${tenantId}:${table}:${config.matchField}:${config.valueField}`
    let entry=this.cache.get(key)
    if(!entry||Date.now()>=entry.expires){entry={data:new Map(),expires:Date.now()+this.options.ttl};this.cache.set(key,entry)}
    const result=new Map<string,string>(), missing:string[]=[]
    for(const raw of values){const value=raw.trim().toLowerCase();const cached=entry.data.get(value);if(cached)result.set(value,cached);else if(value&&!missing.includes(value))missing.push(value)}
    for(let i=0;i<missing.length;i+=this.options.batchSize){
      const batch=missing.slice(i,i+this.options.batchSize)
      const {data,error}=await supabase.from(table).select(`id,${config.matchField}`).eq('tenant_id',tenantId).in(config.matchField,batch)
      if(error) throw new Error(`Lookup resolution failed for ${table}: ${error.message}`)
      for(const row of (data??[]) as unknown as Array<Record<string,unknown>>){const match=String(row[config.matchField]??'').trim().toLowerCase();const id=String(row.id);entry.data.set(match,id);result.set(match,id)}
    }
    return result
  }
  set(config:LookupConfig,value:string,id:string,tenantId=''){const table=config.table.startsWith('business_suite_')?config.table:`business_suite_${config.table}`;const key=`${tenantId}:${table}:${config.matchField}:${config.valueField}`;let entry=this.cache.get(key);if(!entry||Date.now()>=entry.expires){entry={data:new Map(),expires:Date.now()+this.options.ttl};this.cache.set(key,entry)}entry.data.set(value.trim().toLowerCase(),id)}
  invalidate(config:LookupConfig,tenantId?:string){const prefix=tenantId?`${tenantId}:${config.table}:`:'';for(const key of this.cache.keys())if(tenantId?key.startsWith(prefix):key.includes(`:${config.table}:`))this.cache.delete(key)}
  clear(){this.cache.clear()}
}
export const importLookupCache=new LookupCache(undefined,{ttl:10*60_000,batchSize:500})
