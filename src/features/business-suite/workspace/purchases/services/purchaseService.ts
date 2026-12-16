import { supabase, isSupabaseConfigured } from '../../../../../lib/supabase'
import type { BusinessSuiteTenantContext } from '../../../shared/types/businessSuite'
export interface PurchaseRegisterRow { id:string; purchase_number:string; supplier_id:string|null; supplier_name:string; status:string; grand_total:number; created_at:string; is_return:boolean; supplier_invoice_no:string|null; supplier_bill_date:string|null; payment_term:string|null; paid_amount:number; warehouse_id:string|null; receiving_status:string; supplier_tin:string|null; efris_fdn:string|null; efris_verification_code:string|null; efris_invoice_status:string; input_vat_status:string }
export interface PurchaseOption { id:string; name:string }
export interface PurchaseProductOption { id:string; name:string; cost_price:number; unit:string|null }
export async function getPurchaseRegister(workspace:BusinessSuiteTenantContext){
 if(!isSupabaseConfigured)throw new Error('Business Suite database connection is not configured.')
 const {data,error}=await supabase.from('business_suite_purchases').select('id,purchase_number,supplier_id,status,grand_total,created_at,is_return,supplier_invoice_no,supplier_bill_date,payment_term,paid_amount,warehouse_id,receiving_status,supplier_tin,efris_fdn,efris_verification_code,efris_invoice_status,input_vat_status').eq('tenant_id',workspace.tenantId).order('created_at',{ascending:false}).limit(100)
 if(error)throw new Error(error.message)
 const ids=[...new Set((data??[]).map(r=>r.supplier_id).filter((v):v is string=>!!v))]
 let names=new Map<string,string>()
 if(ids.length){const res=await supabase.from('business_suite_suppliers').select('id,name').eq('tenant_id',workspace.tenantId).in('id',ids);if(res.error)throw new Error(res.error.message);names=new Map((res.data??[]).map(s=>[s.id,s.name]))}
 return (data??[]).map(r=>({...r,supplier_name:r.supplier_id?names.get(r.supplier_id)??'Supplier unavailable':'—',grand_total:Number(r.grand_total),paid_amount:Number(r.paid_amount)})) as PurchaseRegisterRow[]
}
export async function getPurchaseOptions(workspace:BusinessSuiteTenantContext){
 const [suppliers,warehouses,items]=await Promise.all([
  supabase.from('business_suite_suppliers').select('id,name').eq('tenant_id',workspace.tenantId).eq('is_active',true).order('name'),
  supabase.from('business_suite_warehouses').select('id,name').eq('tenant_id',workspace.tenantId).eq('is_active',true).order('name'),
  supabase.from('business_suite_items').select('id,name,cost_price,unit').eq('tenant_id',workspace.tenantId).eq('is_active',true).eq('track_stock',true).order('name')
 ])
 for(const r of [suppliers,warehouses,items])if(r.error)throw new Error(r.error.message)
 return {suppliers:suppliers.data??[],warehouses:warehouses.data??[],items:(items.data??[]).map(i=>({...i,cost_price:Number(i.cost_price)})) as PurchaseProductOption[]}
}
export async function createPurchaseOrder(workspace:BusinessSuiteTenantContext,input:{supplierId:string;warehouseId:string;itemId:string;quantity:number;unitPrice:number;notes:string}){
 const {data,error}=await supabase.rpc('business_suite_create_purchase_order',{p_tenant_id:workspace.tenantId,p_supplier_id:input.supplierId,p_warehouse_id:input.warehouseId,p_lines:[{item_id:input.itemId,quantity:input.quantity,unit_price:input.unitPrice}],p_notes:input.notes})
 if(error)throw new Error(error.message)
 return data as string
}
export async function receivePurchaseOrder(workspace:BusinessSuiteTenantContext,purchaseId:string){
 const {data,error}=await supabase.rpc('business_suite_receive_purchase_order',{p_tenant_id:workspace.tenantId,p_purchase_id:purchaseId,p_notes:null})
 if(error)throw new Error(error.message)
 return data
}
export async function updateSupplierInvoice(workspace:BusinessSuiteTenantContext,input:{purchaseId:string;invoiceNo:string;billDate:string;paymentTerm:string;supplierTin?:string;efrisFdn?:string;verificationCode?:string}){
 const {error}=await supabase.rpc('business_suite_update_supplier_invoice',{p_tenant_id:workspace.tenantId,p_purchase_id:input.purchaseId,p_invoice_no:input.invoiceNo,p_bill_date:input.billDate,p_payment_term:input.paymentTerm})
 if(error)throw new Error(error.message)
 const tin=input.supplierTin?.trim()||null,fdn=input.efrisFdn?.trim()||null,verification=input.verificationCode?.trim()||null
 if(tin||fdn||verification){
  if((tin&&!fdn)||(!tin&&fdn))throw new Error('Enter both the supplier TIN and EFRIS FDN to register fiscal invoice evidence.')
  const update:Record<string,unknown>={supplier_tin:tin,efris_fdn:fdn,efris_verification_code:verification,efris_invoice_status:'manual_review',input_vat_status:'pending_review'}
  const result=await supabase.from('business_suite_purchases').update(update).eq('tenant_id',workspace.tenantId).eq('id',input.purchaseId)
  if(result.error)throw new Error(result.error.message)
 }
}
export async function recordSupplierPayment(workspace:BusinessSuiteTenantContext,input:{purchaseId:string;amount:number;method:string;reference:string;notes:string}){
 const {data,error}=await supabase.rpc('business_suite_record_supplier_payment',{p_tenant_id:workspace.tenantId,p_purchase_id:input.purchaseId,p_amount:input.amount,p_payment_method:input.method,p_payment_reference:input.reference,p_notes:input.notes})
 if(error)throw new Error(error.message)
 return data as string
}
