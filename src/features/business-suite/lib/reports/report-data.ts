import { supabase } from '../../../../lib/supabase'
export interface DateRange { fromDate:string; toDate:string }
export const round=(n:number,places=2)=>Number((Number.isFinite(n)?n:0).toFixed(places))
export const num=(v:unknown)=>{const n=Number(v??0);return Number.isFinite(n)?n:0}
export function inDateRange(value:string|null|undefined,range:DateRange):boolean{if(!value)return false;const d=new Date(value).getTime(),from=new Date(range.fromDate).getTime(),to=new Date(range.toDate+'T23:59:59.999').getTime();return Number.isFinite(d)&&d>=from&&d<=to}
/** Fetches tenant rows in stable 1,000-row pages instead of silently trusting the PostgREST max_rows setting. */
export async function tenantRows<T=Record<string,any>>(table:string,tenantId:string,options:{columns?:string;fromDate?:string;toDate?:string;dateColumn?:string;limit?:number;orderColumn?:string;ascending?:boolean}={}):Promise<T[]>{
 const max=Math.max(1,Math.min(options.limit??10000,100000)),pageSize=1000,rows:T[]=[]
 for(let offset=0;offset<max;offset+=pageSize){
  let q=(supabase.from(table as any) as any).select(options.columns??'*').eq('tenant_id',tenantId)
  if(options.fromDate)q=q.gte(options.dateColumn??'created_at',options.fromDate)
  if(options.toDate)q=q.lte(options.dateColumn??'created_at',options.toDate+'T23:59:59.999')
  const order=options.orderColumn??'id';q=q.order(order,{ascending:options.ascending??true})
  if(order!=='id')q=q.order('id',{ascending:true})
  const end=Math.min(offset+pageSize,max)-1
  const {data,error}=await q.range(offset,end)
  if(error)throw new Error(`Business Suite report query failed (${table}): ${error.message}`)
  const page=(data??[]) as T[];rows.push(...page)
  if(page.length<end-offset+1)break
 }
 return rows
}
export async function tenantMaybeOne<T=Record<string,any>>(table:string,tenantId:string,columns:string):Promise<T|null>{
 const {data,error}=await (supabase.from(table as any) as any).select(columns).eq('tenant_id',tenantId).maybeSingle()
 if(error)throw new Error(`Business Suite report query failed (${table}): ${error.message}`)
 return (data??null) as T|null
}
export function groupSum<T>(rows:T[],key:(r:T)=>string,value:(r:T)=>number):Map<string,number>{const map=new Map<string,number>();for(const r of rows){const k=key(r);map.set(k,(map.get(k)??0)+value(r))}return map}
