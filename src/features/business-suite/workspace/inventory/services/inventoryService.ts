import { supabase, isSupabaseConfigured } from '../../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
import type { EfrisTaxCategory } from '../../efris/types/efris'
export interface InventoryCatalogueRow {id:string;name:string;sku:string|null;barcode:string|null;category_id:string|null;cost_price:number;selling_price:number;unit:string|null;track_stock:boolean;is_active:boolean;tax_category:EfrisTaxCategory;efris_product_code:string|null;quantity_available:number}
export interface InventoryCategoryOption {id:string;name:string}
export interface NewInventoryItem {name:string;sku:string|null;barcode:string|null;categoryId:string|null;unit:string;costPrice:number;sellingPrice:number;taxCategory:EfrisTaxCategory;efrisProductCode:string|null}
function ensureConfigured(){if(!isSupabaseConfigured)throw new Error('Business Suite database connection is not configured.')}
export async function getInventoryCatalogue(workspace:BusinessSuiteTenantContext){
 ensureConfigured()
 const [itemsResult,categoriesResult,stockResult]=await Promise.all([
  supabase.from('business_suite_items').select('id,name,sku,barcode,category_id,cost_price,selling_price,unit,track_stock,is_active,tax_category,efris_product_code').eq('tenant_id',workspace.tenantId).order('name'),
  supabase.from('business_suite_categories').select('id,name').eq('tenant_id',workspace.tenantId).eq('is_active',true).order('name'),
  supabase.from('business_suite_warehouse_stock').select('item_id,current_stock,reserved_stock').eq('tenant_id',workspace.tenantId),
 ])
 if(itemsResult.error)throw new Error(itemsResult.error.message);if(categoriesResult.error)throw new Error(categoriesResult.error.message);if(stockResult.error)throw new Error(stockResult.error.message)
 const quantities=new Map<string,number>()
 for(const row of stockResult.data??[])quantities.set(row.item_id,(quantities.get(row.item_id)??0)+Number(row.current_stock)-Number(row.reserved_stock))
 const items:InventoryCatalogueRow[]=(itemsResult.data??[]).map(row=>({...row,cost_price:Number(row.cost_price),selling_price:Number(row.selling_price),tax_category:(row.tax_category??'unclassified') as EfrisTaxCategory,quantity_available:quantities.get(row.id)??0}))
 return {items,categories:(categoriesResult.data??[]) as InventoryCategoryOption[]}
}
export async function createInventoryItem(workspace:BusinessSuiteTenantContext,input:NewInventoryItem){
 ensureConfigured()
 const {data,error}=await supabase.from('business_suite_items').insert({tenant_id:workspace.tenantId,name:input.name.trim(),sku:input.sku?.trim()||null,barcode:input.barcode?.trim()||null,category_id:input.categoryId||null,unit:input.unit.trim()||'pcs',cost_price:input.costPrice,selling_price:input.sellingPrice,valuation_rate:input.costPrice,track_stock:true,is_active:true,tax_category:input.taxCategory,efris_product_code:input.efrisProductCode?.trim()||null,tax_classification_source:input.taxCategory==='unclassified'?'unclassified':'manual'}).select('id').single()
 if(error)throw new Error(error.message);return data
}
export async function updateInventoryTaxClassification(workspace:BusinessSuiteTenantContext,itemId:string,input:{taxCategory:EfrisTaxCategory;efrisProductCode:string}){
 ensureConfigured()
 const {error}=await supabase.from('business_suite_items').update({tax_category:input.taxCategory,efris_product_code:input.efrisProductCode.trim()||null,tax_classification_source:input.taxCategory==='unclassified'?'unclassified':'manual',tax_classification_reviewed_at:input.taxCategory==='unclassified'?null:new Date().toISOString()}).eq('tenant_id',workspace.tenantId).eq('id',itemId)
 if(error)throw new Error(error.message)
}
export interface InventoryWarehouseOption{id:string;name:string;code:string}
export interface InventoryMovementRow{id:string;type:'in'|'out'|'adjustment';quantity:number;notes:string|null;created_at:string;item_id:string;warehouse_id:string;reason_code:string|null;efris_sync_status:string;evidence_reference:string|null}
export async function getInventoryMovementData(workspace:BusinessSuiteTenantContext){
 ensureConfigured()
 const [items,warehouses,movements]=await Promise.all([
  supabase.from('business_suite_items').select('id,name,unit').eq('tenant_id',workspace.tenantId).eq('is_active',true).eq('track_stock',true).order('name'),
  supabase.from('business_suite_warehouses').select('id,name,code').eq('tenant_id',workspace.tenantId).eq('is_active',true).order('name'),
  supabase.from('business_suite_stock_movements').select('id,type,quantity,notes,created_at,item_id,warehouse_id,reason_code,efris_sync_status,evidence_reference').eq('tenant_id',workspace.tenantId).order('created_at',{ascending:false}).limit(50),
 ])
 if(items.error)throw new Error(items.error.message);if(warehouses.error)throw new Error(warehouses.error.message);if(movements.error)throw new Error(movements.error.message)
 return {items:items.data??[],warehouses:warehouses.data??[],movements:(movements.data??[]).map(row=>({...row,quantity:Number(row.quantity)})) as InventoryMovementRow[]}
}
export async function postInventoryMovement(workspace:BusinessSuiteTenantContext,input:{warehouseId:string;itemId:string;type:'in'|'out'|'adjustment';quantity:number;notes:string}){
 ensureConfigured()
 const {data,error}=await supabase.rpc('business_suite_post_stock_movement',{p_tenant_id:workspace.tenantId,p_warehouse_id:input.warehouseId,p_item_id:input.itemId,p_type:input.type,p_quantity:input.quantity,p_notes:input.notes.trim()||null})
 if(error)throw new Error(error.message);return data
}
export async function postInventoryStockLoss(workspace:BusinessSuiteTenantContext,input:{warehouseId:string;itemId:string;quantity:number;reason:'spoilage'|'expiry'|'theft'|'damage'|'other';notes:string;evidenceReference:string}){
 ensureConfigured()
 const {data,error}=await supabase.rpc('business_suite_record_stock_loss',{p_tenant_id:workspace.tenantId,p_warehouse_id:input.warehouseId,p_item_id:input.itemId,p_quantity:input.quantity,p_reason:input.reason,p_notes:input.notes.trim(),p_evidence_reference:input.evidenceReference.trim()||null})
 if(error)throw new Error(error.message);return data
}
export async function getInventorySummary(workspace:BusinessSuiteTenantContext){
 ensureConfigured()
 const [items,stock]=await Promise.all([supabase.from('business_suite_items').select('id,track_stock').eq('tenant_id',workspace.tenantId).eq('is_active',true),supabase.from('business_suite_warehouse_stock').select('item_id,current_stock,min_stock').eq('tenant_id',workspace.tenantId)])
 if(items.error)throw new Error(items.error.message);if(stock.error)throw new Error(stock.error.message)
 const balances=new Map<string,{quantity:number;minimum:number}>()
 for(const row of stock.data??[]){const current=balances.get(row.item_id)??{quantity:0,minimum:0};current.quantity+=Number(row.current_stock);current.minimum+=Number(row.min_stock);balances.set(row.item_id,current)}
 const tracked=(items.data??[]).filter(item=>item.track_stock)
 return {catalogueCount:(items.data??[]).length,inStock:tracked.filter(item=>(balances.get(item.id)?.quantity??0)>0).length,lowStock:tracked.filter(item=>{const b=balances.get(item.id);return !!b&&b.minimum>0&&b.quantity>0&&b.quantity<=b.minimum}).length,outOfStock:tracked.filter(item=>(balances.get(item.id)?.quantity??0)<=0).length}
}
