import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import md5 from "npm:js-md5@0.7.3";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const md5Upper=(value:string)=>md5(value).toUpperCase();
const equal=(a:string,b:string)=>{if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0};
const statusFromCode=(v:string)=>v==="2"?"success":v==="0"?"pending":v==="-1"?"cancelled":v==="-2"?"failed":v==="-3"?"charged_back":"pending";
const checkoutUrl=(mode:string)=>mode==="live"?"https://www.payhere.lk/pay/checkout":"https://sandbox.payhere.lk/pay/checkout";
function signature(merchantId:string,secret:string,orderId:string,amount:string,currency:string,statusCode:string){
 const secretHash=md5Upper(secret);
 return md5Upper(merchantId+orderId+amount+currency+statusCode+secretHash);
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const admin=createClient(url,service);
 try{
  // PayHere server-to-server notification is form encoded and does not carry a user JWT.
  const contentType=req.headers.get("content-type")||"";
  if(contentType.includes("application/x-www-form-urlencoded")||contentType.includes("multipart/form-data")){
   const form=await req.formData();const p=Object.fromEntries(form.entries()) as Record<string,string>;
   const merchantId=Deno.env.get("PAYHERE_MERCHANT_ID")||"",secret=Deno.env.get("PAYHERE_MERCHANT_SECRET")||"";
   if(!merchantId||!secret)return new Response("PayHere is not configured",{status:503});
   if(p.merchant_id!==merchantId||!p.order_id||!p.payhere_amount||!p.payhere_currency||!p.status_code||!p.md5sig)return new Response("Invalid notification",{status:400});
   const expected=signature(merchantId,secret,p.order_id,p.payhere_amount,p.payhere_currency,p.status_code);
   if(!equal(expected,p.md5sig.toUpperCase()))return new Response("Invalid signature",{status:401});
   const {data:payment,error}=await admin.from("business_suite_payhere_payments").select("id,tenant_id,amount,currency").eq("order_id",p.order_id).maybeSingle();
   if(error||!payment)return new Response("Unknown order",{status:404});
   if(Number(payment.amount).toFixed(2)!==Number(p.payhere_amount).toFixed(2)||payment.currency!==p.payhere_currency)return new Response("Payment amount or currency mismatch",{status:409});
   const next=statusFromCode(p.status_code);
   const {error:updateError}=await admin.from("business_suite_payhere_payments").update({
    status:next,payhere_payment_id:p.payment_id||null,payhere_method:p.method||null,payhere_status_code:p.status_code,
    payhere_status_message:p.status_message||null,payhere_amount:p.payhere_amount,payhere_currency:p.payhere_currency,
    notification_payload:p,notified_at:new Date().toISOString(),updated_at:new Date().toISOString()
   }).eq("id",payment.id);
   if(updateError)return new Response("Could not record payment",{status:500});
   return new Response("OK",{status:200});
  }
  const auth=req.headers.get("Authorization");if(!auth)return json({error:"Authentication required"},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
  const {data:{user},error:userError}=await userClient.auth.getUser();if(userError||!user)return json({error:"Invalid session"},401);
  const body=await req.json();const action=String(body.action||"");const tenantId=String(body.tenantId||"");
  if(!tenantId)return json({error:"tenantId is required"},400);
  const {data:tenant,error:tenantError}=await admin.from("grobaltech_tenants").select("id,owner_user_id,status,feature_key").eq("id",tenantId).maybeSingle();
  if(tenantError||!tenant||tenant.status!=="active"||tenant.feature_key!=="business_suite")return json({error:"Active Business Suite workspace not found"},403);
  let allowed=tenant.owner_user_id===user.id;
  if(!allowed){const {data:member}=await admin.from("business_suite_members").select("role,active").eq("tenant_id",tenantId).eq("user_id",user.id).eq("active",true).maybeSingle();allowed=!!member;}
  if(!allowed)return json({error:"Business Suite workspace access denied"},403);
  const merchantId=Deno.env.get("PAYHERE_MERCHANT_ID")||"",secret=Deno.env.get("PAYHERE_MERCHANT_SECRET")||"";
  const configured=!!(merchantId&&secret);
  if(action==="configuration_status")return json({configured});
  if(action==="checkout_hash"){
   if(!configured)return json({error:"PayHere merchant credentials are not configured"},503);
   const amount=Number(body.amount);if(!body.orderId||!Number.isFinite(amount)||amount<=0)return json({error:"Valid order ID and amount are required"},400);
   const currency=String(body.currency||"LKR"),formatted=amount.toFixed(2);
   return json({hash:md5Upper(merchantId+body.orderId+formatted+currency+md5Upper(secret))});
  }
  if(action==="verify_notification"){
   if(!configured)return json({valid:false});
   const valid=equal(signature(merchantId,secret,String(body.orderId),String(body.payhereAmount),String(body.payhereCurrency),String(body.statusCode)),String(body.md5sig||"").toUpperCase());
   return json({valid});
  }
  if(action==="create_checkout"){
   if(!configured)return json({error:"PayHere merchant credentials are not configured"},503);
   const amount=Number(body.amount),currency=String(body.currency||"LKR"),orderId=String(body.orderId||"");
   if(!orderId||!Number.isFinite(amount)||amount<=0||!body.itemDescription||!body.customerName||!body.customerEmail||!body.returnUrl||!body.cancelUrl)return json({error:"Missing or invalid checkout details"},400);
   for(const target of [body.returnUrl,body.cancelUrl]){try{const parsed=new URL(target);if(parsed.protocol!=="https:")return json({error:"Return and cancel URLs must use HTTPS"},400)}catch{return json({error:"Invalid return or cancel URL"},400)}}
   const notifyUrl=Deno.env.get("PAYHERE_NOTIFY_URL");if(!notifyUrl)return json({error:"PAYHERE_NOTIFY_URL is not configured"},503);
   try{if(new URL(notifyUrl).protocol!=="https:")return json({error:"PayHere notification URL must use HTTPS"},503)}catch{return json({error:"Invalid PayHere notification URL"},503)}
   const formatted=amount.toFixed(2),hash=md5Upper(merchantId+orderId+formatted+currency+md5Upper(secret));
   const name=String(body.customerName).trim().split(/\s+/),first=name[0]||"Customer",last=name.slice(1).join(" ")||"-";
   const {error:insertError}=await admin.from("business_suite_payhere_payments").insert({tenant_id:tenantId,order_id:orderId,amount:formatted,currency,item_description:String(body.itemDescription),customer_name:String(body.customerName),customer_email:String(body.customerEmail),customer_phone:String(body.customerPhone||"0000000000"),created_by:user.id});
   if(insertError)return json({error:insertError.code==="23505"?"Order ID already exists":insertError.message},409);
   return json({params:{merchant_id:merchantId,return_url:body.returnUrl,cancel_url:body.cancelUrl,notify_url:notifyUrl,order_id:orderId,items:String(body.itemDescription),currency,amount:formatted,first_name:first,last_name:last,email:String(body.customerEmail),phone:String(body.customerPhone||"0000000000"),address:String(body.customerAddress||"N/A"),city:String(body.customerCity||"Kampala"),country:String(body.customerCountry||"Uganda"),hash,checkout_url:checkoutUrl(Deno.env.get("PAYHERE_MODE")||"sandbox")}});
  }
  if(action==="payment_status"){
   const orderId=String(body.orderId||"");const {data:payment,error}=await admin.from("business_suite_payhere_payments").select("status,payhere_payment_id,payhere_status_message").eq("tenant_id",tenantId).eq("order_id",orderId).maybeSingle();
   if(error)return json({error:error.message},500);
   return json({payment:payment?{status:payment.status,paymentId:payment.payhere_payment_id||undefined,statusMessage:payment.payhere_status_message||undefined}:null});
  }
  return json({error:"Unsupported action"},400);
 }catch(e){return json({error:e instanceof Error?e.message:"PayHere operation failed"},500)}
});
