import type { FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import type { Product } from '../shared/types'

/** loan-products domain actions extracted from the lending workspace. */
export function useLoanProductActions(context: any) {
 const { institution, setShowProduct, editingProduct, setEditingProduct, p, setP, setBusy, setError, setMessage, load } = context
 
 async function saveProduct(e:FormEvent){
  e.preventDefault();if(!institution)return
  const min=Number(p.min_amount),max=Number(p.max_amount),days=Number(p.term_days),rate=Number(p.interest_rate)
  if(!p.name.trim()||min<=0||max<min||days<=0||p.interest_rate.trim()===''||!Number.isFinite(rate)||rate<0){setError('Enter a product name, valid amount range, positive loan term and an explicit interest rate. Enter 0 only for an intentionally interest-free product.');return}
  setBusy(true);setError('');setMessage('')
  const values={name:p.name.trim(),description:p.description.trim()||null,min_amount:min,max_amount:max,currency_code:p.currency_code.toUpperCase(),term_days:days,interest_method:p.interest_method,interest_rate:rate,repayment_frequency:p.repayment_frequency,grace_period_days:Number(p.grace_period_days),late_fee_type:p.late_fee_type,late_fee_value:Number(p.late_fee_value)}
  const query=editingProduct
    ? supabase.from('lending_loan_products').update(values).eq('id',editingProduct.id).eq('institution_id',institution.id)
    : supabase.from('lending_loan_products').insert({...values,institution_id:institution.id,fees:{},active:true})
  const {error}=await query
  if(error)setError(error.message);else{setMessage(editingProduct?'Loan product updated successfully.':'Loan product created successfully.');setShowProduct(false);setEditingProduct(null);setP({name:'',description:'',min_amount:'',max_amount:'',currency_code:'UGX',term_days:'30',interest_method:'flat',interest_rate:'',repayment_frequency:'bullet',grace_period_days:'0',late_fee_type:'none',late_fee_value:'0'});await load()}
  setBusy(false)
 }

 async function toggleProduct(product:Product){
  setBusy(product.id);setError('');setMessage('')
  const {error}=await supabase.from('lending_loan_products').update({active:!product.active}).eq('id',product.id).eq('institution_id',institution?.id)
  if(error)setError(error.message);else{setMessage(product.active?'Loan product deactivated.':'Loan product activated.');await load()}
  setBusy('')
 }
 function editProduct(product:Product){const productDescription=(product as Product & {description?:string|null}).description??'';setEditingProduct(product);setP({name:product.name,description:productDescription,min_amount:String(product.min_amount),max_amount:String(product.max_amount),currency_code:product.currency_code,term_days:String(product.term_days),interest_method:product.interest_method,interest_rate:String(product.interest_rate),repayment_frequency:product.repayment_frequency,grace_period_days:String(product.grace_period_days??0),late_fee_type:product.late_fee_type,late_fee_value:String(product.late_fee_value??0)});setShowProduct(true);setError('');setMessage('')}
 return { saveProduct, toggleProduct, editProduct }
}
