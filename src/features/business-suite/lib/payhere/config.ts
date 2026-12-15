/** PayHere configuration is resolved by the trusted Edge Function.
 * Never expose merchant secrets in browser bundles.
 */
export const PAYHERE_URLS = {
 sandbox:{checkout:"https://sandbox.payhere.lk/pay/checkout",recurring:"https://sandbox.payhere.lk/pay/preapprove",authorize:"https://sandbox.payhere.lk/pay/authorize"},
 live:{checkout:"https://www.payhere.lk/pay/checkout",recurring:"https://www.payhere.lk/pay/preapprove",authorize:"https://www.payhere.lk/pay/authorize"}
} as const;
export type PayhereMode="sandbox"|"live";
export function getPayhereUrl(type:"checkout"|"recurring"|"authorize"="checkout",mode:PayhereMode="sandbox"):string{return PAYHERE_URLS[mode][type]}
export async function isPayhereConfigured(tenantId:string):Promise<boolean>{
 const {supabase}=await import("../../../../lib/supabase");
 const {data,error}=await supabase.functions.invoke("business-suite-payhere",{body:{action:"configuration_status",tenantId}});
 return !error&&data?.configured===true;
}
