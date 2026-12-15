/** Tenant-scoped tax-template repository contract; implement with Supabase, not Drizzle. */
import type{ResolvedTaxTemplate}from'./tax-template';
export interface TaxTemplateRepository{
findItemsByIds(tenantId:string,ids:string[]):Promise<Array<{id:string;taxTemplateId:string|null}>>;
findTaxTemplatesByIds(tenantId:string,ids:string[]):Promise<Array<{id:string;name:string;isActive:boolean;items:Array<{taxName:string;rate:string|number;accountId:string|null;includedInPrice:boolean}>}>>;
findTaxTemplateById(tenantId:string,id:string):Promise<{id:string;name:string;isActive:boolean;items:Array<{taxName:string;rate:string|number;accountId:string|null;includedInPrice:boolean}>}|null>;
findAccountingSettings(tenantId:string):Promise<{defaultTaxTemplateId:string|null;defaultPurchaseTaxTemplateId:string|null}|null>;
}
function toResolved(t:{id:string;name:string;items:Array<{taxName:string;rate:string|number;accountId:string|null;includedInPrice:boolean}>}):ResolvedTaxTemplate{return{id:t.id,name:t.name,items:t.items.map(i=>({taxName:i.taxName,rate:Number(i.rate),accountId:i.accountId,includedInPrice:i.includedInPrice}))};}
export async function resolveTaxTemplatesForItems(repo:TaxTemplateRepository,tenantId:string,ids:string[]){const out=new Map<string,ResolvedTaxTemplate|null>();if(!ids.length)return out;const rows=await repo.findItemsByIds(tenantId,[...new Set(ids)]);const tids=[...new Set(rows.flatMap(r=>r.taxTemplateId?[r.taxTemplateId]:[]))];const templates=tids.length?await repo.findTaxTemplatesByIds(tenantId,tids):[];const map=new Map(templates.filter(t=>t.isActive).map(t=>[t.id,toResolved(t)]));for(const r of rows)out.set(r.id,r.taxTemplateId?map.get(r.taxTemplateId)??null:null);return out;}
async function getDefault(repo:TaxTemplateRepository,tenantId:string,type:'sales'|'purchase'){const s=await repo.findAccountingSettings(tenantId);const id=type==='purchase'?s?.defaultPurchaseTaxTemplateId:s?.defaultTaxTemplateId;if(!id)return null;const t=await repo.findTaxTemplateById(tenantId,id);return t?.isActive?toResolved(t):null;}
export const getDefaultTaxTemplate=(r:TaxTemplateRepository,t:string)=>getDefault(r,t,'sales');
export const getDefaultPurchaseTaxTemplate=(r:TaxTemplateRepository,t:string)=>getDefault(r,t,'purchase');
export async function resolveTransactionTaxTemplate(repo:TaxTemplateRepository,tenantId:string,id:string|null|undefined){if(!id)return null;const t=await repo.findTaxTemplateById(tenantId,id);return t?.isActive?toResolved(t):null;}
export function getEffectiveTaxTemplate(map:Map<string,ResolvedTaxTemplate|null>,itemId:string|null,fallback:ResolvedTaxTemplate|null){if(itemId){const found=map.get(itemId);if(found)return found;}return fallback;}
