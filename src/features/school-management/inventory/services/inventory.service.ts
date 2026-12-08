import { supabase } from '../../../../lib/supabase'

export type InventoryCategory={id:string;name:string;description:string|null;active:boolean}
export type InventoryStore={id:string;name:string;store_code:string|null;location:string|null;active:boolean;custodian_user_id:string|null}
export type InventoryItem={id:string;category_id:string|null;sku:string|null;name:string;description:string|null;unit:string;reorder_level:number;active:boolean;is_consumable:boolean}
export type InventorySupplier={id:string;name:string;contact_person:string|null;phone:string|null;email:string|null;address:string|null;active:boolean}
export type InventoryMovement={id:string;item_id:string;store_id:string;movement_type:string;quantity:number;unit_cost:number;movement_date:string;reference_number:string|null;purchase_request_id:string|null;recipient:string|null;purpose:string|null;notes:string|null}
export type InventoryRequest={id:string;request_code:string;purpose:string;supplier_id:string|null;needed_by:string|null;status:string;requested_by:string|null;approved_by:string|null;decision_notes:string|null;created_at:string;items:InventoryRequestItem[]}
export type InventoryRequestItem={id:string;request_id:string;item_id:string;quantity:number;quantity_received:number;estimated_unit_cost:number;notes:string|null}
export type InventoryAsset={id:string;asset_code:string;name:string;category_id:string|null;serial_number:string|null;description:string|null;location:string|null;purchase_date:string|null;purchase_cost:number;current_value:number|null;useful_life_months:number|null;condition:string;status:string;supplier_id:string|null;assigned_to:string|null;notes:string|null}
export type InventoryMaintenance={id:string;asset_id:string;maintenance_date:string;maintenance_type:string;description:string;provider:string|null;cost:number;next_due_on:string|null;status:string}
async function allMovements(schoolId:string){const rows:InventoryMovement[]=[];for(let from=0;;from+=1000){const {data,error}=await supabase.from('school_inventory_movements').select('*').eq('school_id',schoolId).order('movement_date',{ascending:false}).range(from,from+999);if(error)throw error;rows.push(...(data||[]) as InventoryMovement[]);if(!data||data.length<1000)break}return rows}
export async function loadInventoryData(schoolId:string){
 const [categories,stores,items,suppliers,requests,requestItems,assets,maintenance,movements]=await Promise.all([
  supabase.from('school_inventory_categories').select('*').eq('school_id',schoolId).order('name'),
  supabase.from('school_inventory_stores').select('*').eq('school_id',schoolId).order('name'),
  supabase.from('school_inventory_items').select('*').eq('school_id',schoolId).order('name'),
  supabase.from('school_inventory_suppliers').select('*').eq('school_id',schoolId).order('name'),
  supabase.from('school_inventory_purchase_requests').select('*').eq('school_id',schoolId).order('created_at',{ascending:false}).limit(300),
  supabase.from('school_inventory_purchase_request_items').select('*').eq('school_id',schoolId),
  supabase.from('school_inventory_assets').select('*').eq('school_id',schoolId).order('asset_code'),
  supabase.from('school_inventory_asset_maintenance').select('*').eq('school_id',schoolId).order('maintenance_date',{ascending:false}).limit(300),
  allMovements(schoolId)
 ])
 for(const x of [categories,stores,items,suppliers,requests,requestItems,assets,maintenance])if(x.error)throw x.error
 const lines=(requestItems.data||[]) as InventoryRequestItem[]
 return {categories:categories.data as InventoryCategory[],stores:stores.data as InventoryStore[],items:items.data as InventoryItem[],suppliers:suppliers.data as InventorySupplier[],requests:((requests.data||[]) as Omit<InventoryRequest,'items'>[]).map(r=>({...r,items:lines.filter(line=>line.request_id===r.id)})),assets:assets.data as InventoryAsset[],maintenance:maintenance.data as InventoryMaintenance[],movements}
}
export async function createInventoryCategory(schoolId:string,x:{name:string;description:string}){const {error}=await supabase.from('school_inventory_categories').insert({school_id:schoolId,name:x.name.trim(),description:x.description.trim()||null});if(error)throw error}
export async function createInventoryStore(schoolId:string,x:{name:string;store_code:string;location:string}){const {error}=await supabase.from('school_inventory_stores').insert({school_id:schoolId,name:x.name.trim(),store_code:x.store_code.trim()||null,location:x.location.trim()||null});if(error)throw error}
export async function createInventoryItem(schoolId:string,x:{category_id:string;sku:string;name:string;description:string;unit:string;reorder_level:number;is_consumable:boolean}){const {error}=await supabase.from('school_inventory_items').insert({...x,school_id:schoolId,category_id:x.category_id||null,sku:x.sku.trim()||null,description:x.description.trim()||null});if(error)throw error}
export async function createInventorySupplier(schoolId:string,x:{name:string;contact_person:string;phone:string;email:string;address:string}){const {error}=await supabase.from('school_inventory_suppliers').insert({...x,school_id:schoolId,contact_person:x.contact_person.trim()||null,phone:x.phone.trim()||null,email:x.email.trim()||null,address:x.address.trim()||null}) ;if(error)throw error}
export async function recordInventoryMovement(schoolId:string,x:{item_id:string;store_id:string;movement_type:'opening'|'receipt'|'issue'|'adjustment_in'|'adjustment_out'|'return';quantity:number;unit_cost:number;movement_date:string;reference_number:string;purchase_request_id?:string;recipient:string;purpose:string;notes:string}){const {data:user}=await supabase.auth.getUser();const {error}=await supabase.from('school_inventory_movements').insert({...x,school_id:schoolId,purchase_request_id:x.purchase_request_id||null,reference_number:x.reference_number.trim()||null,recipient:x.recipient.trim()||null,purpose:x.purpose.trim()||null,notes:x.notes.trim()||null,recorded_by:user.user?.id||null});if(error)throw error}
export async function createInventoryPurchaseRequest(schoolId:string,x:{supplier_id:string;purpose:string;needed_by:string;items:{item_id:string;quantity:number;estimated_unit_cost:number;notes:string}[]}){const {data:user}=await supabase.auth.getUser();const code='PR-'+new Date().toISOString().replace(/[-:TZ.]/g,'').slice(0,14);const {data,error}=await supabase.from('school_inventory_purchase_requests').insert({school_id:schoolId,request_code:code,supplier_id:x.supplier_id||null,purpose:x.purpose.trim(),needed_by:x.needed_by||null,requested_by:user.user?.id||null,status:'draft'}).select('id').single();if(error)throw error;const {error:lineError}=await supabase.from('school_inventory_purchase_request_items').insert(x.items.map(line=>({...line,school_id:schoolId,request_id:data.id,notes:line.notes.trim()||null})));if(lineError)throw lineError;return data.id as string}
export async function submitInventoryPurchaseRequest(schoolId:string,id:string){const {error}=await supabase.from('school_inventory_purchase_requests').update({status:'submitted',updated_at:new Date().toISOString()}).eq('school_id',schoolId).eq('id',id).eq('status','draft');if(error)throw error}
export async function decideInventoryPurchaseRequest(schoolId:string,id:string,decision:'approved'|'rejected',notes:string){const {data:user}=await supabase.auth.getUser();const {error}=await supabase.from('school_inventory_purchase_requests').update({status:decision,approved_by:user.user?.id||null,approved_at:new Date().toISOString(),decision_notes:notes.trim()||null,updated_at:new Date().toISOString()}).eq('school_id',schoolId).eq('id',id).eq('status','submitted');if(error)throw error}
export async function createInventoryAsset(schoolId:string,x:{asset_code:string;name:string;category_id:string;serial_number:string;description:string;location:string;purchase_date:string;purchase_cost:number;current_value:number;useful_life_months:number;condition:string;supplier_id:string;notes:string}){const {error}=await supabase.from('school_inventory_assets').insert({...x,school_id:schoolId,category_id:x.category_id||null,serial_number:x.serial_number.trim()||null,description:x.description.trim()||null,location:x.location.trim()||null,purchase_date:x.purchase_date||null,current_value:Number.isFinite(x.current_value)?x.current_value:null,useful_life_months:x.useful_life_months||null,supplier_id:x.supplier_id||null,notes:x.notes.trim()||null});if(error)throw error}
export async function createInventoryMaintenance(schoolId:string,x:{asset_id:string;maintenance_date:string;maintenance_type:string;description:string;provider:string;cost:number;next_due_on:string;status:string}){const {data:user}=await supabase.auth.getUser();const {error}=await supabase.from('school_inventory_asset_maintenance').insert({...x,school_id:schoolId,provider:x.provider.trim()||null,next_due_on:x.next_due_on||null,recorded_by:user.user?.id||null});if(error)throw error}

export async function receiveInventoryPurchaseRequest(schoolId:string,requestId:string,storeId:string){
 const {data:request,error:requestError}=await supabase.from('school_inventory_purchase_requests').select('request_code,status').eq('school_id',schoolId).eq('id',requestId).single()
 if(requestError)throw requestError
 if(!['approved','partially_received'].includes(request.status))throw new Error('Only approved purchase requests can be received.')
 const {data:lines,error:linesError}=await supabase.from('school_inventory_purchase_request_items').select('id,item_id,quantity,quantity_received,estimated_unit_cost').eq('school_id',schoolId).eq('request_id',requestId)
 if(linesError)throw linesError
 const {data:user}=await supabase.auth.getUser()
 for(const line of lines||[]){
  const remaining=Number(line.quantity)-Number(line.quantity_received||0)
  if(remaining<=0)continue
  const {error:movementError}=await supabase.from('school_inventory_movements').insert({school_id:schoolId,item_id:line.item_id,store_id:storeId,movement_type:'receipt',quantity:remaining,unit_cost:line.estimated_unit_cost||0,movement_date:new Date().toISOString().slice(0,10),reference_number:request.request_code,purchase_request_id:requestId,notes:'Received against approved purchase request',recorded_by:user.user?.id||null})
  if(movementError)throw movementError
  const {error:updateLineError}=await supabase.from('school_inventory_purchase_request_items').update({quantity_received:Number(line.quantity)}).eq('school_id',schoolId).eq('id',line.id)
  if(updateLineError)throw updateLineError
 }
 const {error:finishError}=await supabase.from('school_inventory_purchase_requests').update({status:'received',received_by:user.user?.id||null,received_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('school_id',schoolId).eq('id',requestId)
 if(finishError)throw finishError
}
