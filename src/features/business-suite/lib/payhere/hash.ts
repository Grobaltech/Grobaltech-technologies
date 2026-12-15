/** Client-safe PayHere helpers. MD5 signing and verification run server-side only. */
export interface PayhereHashRequest { tenantId:string; orderId:string; amount:number; currency?:string }
export async function generateCheckoutHash(input:PayhereHashRequest):Promise<string>{
 const {supabase}=await import("../../../../lib/supabase");
 const {data,error}=await supabase.functions.invoke("business-suite-payhere",{body:{action:"checkout_hash",...input}});
 if(error)throw error;
 if(typeof data?.hash!=="string")throw new Error(data?.error||"Could not generate PayHere checkout hash");
 return data.hash;
}
export async function verifyNotificationHash(input:{tenantId:string;orderId:string;payhereAmount:string;payhereCurrency:string;statusCode:string;md5sig:string}):Promise<boolean>{
 const {supabase}=await import("../../../../lib/supabase");
 const {data,error}=await supabase.functions.invoke("business-suite-payhere",{body:{action:"verify_notification",...input}});
 if(error)throw error;
 return data?.valid===true;
}
