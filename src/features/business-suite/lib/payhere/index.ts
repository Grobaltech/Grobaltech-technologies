import { supabase } from "../../../../lib/supabase";
import { getPayhereUrl, PAYHERE_URLS, isPayhereConfigured } from "./config";
export { PAYHERE_URLS,getPayhereUrl,isPayhereConfigured } from "./config";
export { generateCheckoutHash,verifyNotificationHash } from "./hash";
export type { PayhereMode } from "./config";
export interface PayhereCheckoutParams {
 merchant_id:string;return_url:string;cancel_url:string;notify_url:string;order_id:string;items:string;currency:string;amount:string;
 first_name:string;last_name:string;email:string;phone:string;address:string;city:string;country:string;hash:string;checkout_url:string;
}
export interface CreatePayhereCheckoutOptions {
 tenantId:string;orderId?:string;amount:number;currency?:string;itemDescription:string;customerName:string;customerEmail:string;
 customerPhone:string;customerAddress?:string;customerCity?:string;customerCountry?:string;returnUrl:string;cancelUrl:string;
}
export function generateOrderId():string {
 const timestamp=Date.now().toString(36),random=Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(36).padStart(2,"0")).join("").slice(0,12);
 return `GTBS-${timestamp}-${random}`.toUpperCase();
}
export async function generateCheckoutParams(options:CreatePayhereCheckoutOptions):Promise<PayhereCheckoutParams>{
 const orderId=options.orderId||generateOrderId();
 const {data,error}=await supabase.functions.invoke("business-suite-payhere",{body:{action:"create_checkout",...options,orderId}});
 if(error)throw error;
 if(!data?.params)throw new Error(data?.error||"PayHere checkout could not be prepared");
 return data.params as PayhereCheckoutParams;
}
export type PayherePaymentStatus="success"|"pending"|"cancelled"|"failed"|"charged_back";
export function getPayhereStatusFromCode(statusCode:string):PayherePaymentStatus{
 switch(statusCode){case "2":return "success";case "0":return "pending";case "-1":return "cancelled";case "-2":return "failed";case "-3":return "charged_back";default:return "pending"}
}
export async function getPayherePaymentStatus(tenantId:string,orderId:string):Promise<{status:PayherePaymentStatus;paymentId?:string;statusMessage?:string}|null>{
 const {data,error}=await supabase.functions.invoke("business-suite-payhere",{body:{action:"payment_status",tenantId,orderId}});
 if(error)throw error;return data?.payment||null;
}
