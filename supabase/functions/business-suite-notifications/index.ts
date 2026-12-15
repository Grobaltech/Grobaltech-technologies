import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const stripHtml=(html:string)=>html.replace(/<br\s*\/?\s*>/gi,"\n").replace(/<\/p>/gi,"\n\n").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim();
const render=(template:string,vars:Record<string,string>)=>template.replace(/\{\{(\w+)\}\}/g,(m,k)=>vars[k]??m);
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL")!, anon=Deno.env.get("SUPABASE_ANON_KEY")!, service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const auth=req.headers.get("Authorization"); if(!auth)return json({error:"Authentication required"},401);
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
  const {data:{user},error:userError}=await userClient.auth.getUser(); if(userError||!user)return json({error:"Invalid session"},401);
  const admin=createClient(url,service);
  const body=await req.json(); const tenantId=String(body.tenantId||""); if(!tenantId)return json({error:"tenantId is required"},400);
  const {data:tenant,error:tenantError}=await admin.from("grobaltech_tenants").select("id,owner_user_id,status,feature_key").eq("id",tenantId).maybeSingle();
  if(tenantError||!tenant||tenant.status!=="active"||tenant.feature_key!=="business_suite")return json({error:"Active Business Suite workspace not found"},403);
  let allowed=tenant.owner_user_id===user.id;
  if(!allowed){const {data:member}=await admin.from("business_suite_members").select("role,active").eq("tenant_id",tenantId).eq("user_id",user.id).eq("active",true).maybeSingle();allowed=!!member;}
  if(!allowed)return json({error:"Business Suite workspace access denied"},403);
  const action=String(body.action||"");
  if(action==="render_template"){
   const vars={...(body.context?.variables||{}),current_date:new Date().toLocaleDateString("en-GB",{year:"numeric",month:"short",day:"numeric"}),current_time:new Date().toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}),current_year:String(new Date().getFullYear())};
   return json({rendered:render(String(body.template||""),vars)});
  }
  if(action==="usage"){
   const channel=body.channel==="email"?"email":"sms";const {data,error}=await admin.from("business_suite_notification_logs").select("created_at,status").eq("tenant_id",tenantId).eq("channel",channel).gte("created_at",new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString());
   if(error)return json({error:error.message},500);return json({sentThisMonth:(data||[]).filter(x=>x.status==="sent").length,failedThisMonth:(data||[]).filter(x=>x.status==="failed").length});
  }
  if(action==="trigger"){
   const {data:templates,error}=await admin.from("business_suite_notification_templates").select("*").eq("tenant_id",tenantId).eq("is_active",true).eq("is_auto_trigger",true).eq("trigger_event",body.event);
   if(error)return json({error:error.message},500);
   for(const t of templates||[]){
    const ctx=body.context||{};const vars={...(ctx.variables||{})};const recipient=t.channel==="email"?ctx.recipientEmail:ctx.recipientPhone;if(!recipient)continue;
    const {data:recent}=await admin.from("business_suite_notification_logs").select("id").eq("tenant_id",tenantId).eq("template_id",t.id).eq("recipient_contact",recipient).gte("sent_at",new Date(Date.now()-300000).toISOString()).limit(1);
    if(recent?.length)continue;
    const base={tenantId,to:recipient,templateId:t.id,recipientName:undefined,recipientType:"customer",entityType:ctx.entityType,entityId:ctx.entityId};
    if((t.channel==="sms"||t.channel==="both")&&ctx.recipientPhone&&t.sms_content)await deliverSms(admin,{...base,to:ctx.recipientPhone,message:render(t.sms_content,vars),userId:user.id});
    if((t.channel==="email"||t.channel==="both")&&ctx.recipientEmail&&t.email_body)await deliverEmail(admin,{...base,to:ctx.recipientEmail,subject:render(t.email_subject||"",vars),body:render(t.email_body,vars),userId:user.id});
   }
   return json({success:true});
  }
  if(action==="send_sms")return json(await deliverSms(admin,{...body,userId:user.id}));
  if(action==="send_email")return json(await deliverEmail(admin,{...body,userId:user.id}));
  if(action==="get_sms_settings"){
   const {data:s}=await admin.from("business_suite_sms_settings").select("is_enabled,provider,daily_limit,monthly_limit").eq("tenant_id",tenantId).maybeSingle();
   return json({settings:s||{is_enabled:false,provider:"none",daily_limit:null,monthly_limit:null}});
  }
  if(action==="save_sms_settings"){
   const {data:member}=await admin.from("business_suite_members").select("role,active").eq("tenant_id",tenantId).eq("user_id",user.id).eq("active",true).maybeSingle();
   if(tenant.owner_user_id!==user.id && !["owner","admin"].includes(member?.role||""))return json({error:"Only workspace owners and admins can change SMS settings"},403);
   const allowedProviders=["none","websms_lk","twilio","generic_http"];
   if(!allowedProviders.includes(body.provider))return json({error:"Invalid SMS provider"},400);
   const {error:saveError}=await admin.from("business_suite_sms_settings").upsert({tenant_id:tenantId,provider:body.provider,is_enabled:!!body.isEnabled,credentials:body.credentials||{},daily_limit:body.dailyLimit??null,monthly_limit:body.monthlyLimit??null,updated_at:new Date().toISOString()},{onConflict:"tenant_id"});
   if(saveError)return json({error:saveError.message},400);
   return json({success:true});
  }
  if(action==="test_sms"){
   const {data:s}=await admin.from("business_suite_sms_settings").select("is_enabled,provider").eq("tenant_id",tenantId).maybeSingle();
   return json({success:!!s?.is_enabled,message:s?.is_enabled?("SMS provider configured: "+s.provider):"SMS is disabled or not configured"});
  }
  return json({error:"Unsupported action"},400);
 }catch(e){return json({error:e instanceof Error?e.message:"Notification request failed"},500);}
});
async function deliverEmail(db:any,b:any){
 const key=Deno.env.get("RESEND_API_KEY"),from=Deno.env.get("BUSINESS_SUITE_EMAIL_FROM");
 if(!key||!from)return {success:false,errorMessage:"Business Suite email provider is not configured"};
 const recipients=Array.isArray(b.to)?b.to:[b.to];if(!recipients.length||recipients.some((x:string)=>typeof x!=="string"||!x.includes("@")))return {success:false,errorMessage:"Invalid email recipient"};
 const payload={from,to:recipients,subject:String(b.subject||""),html:String(b.body||""),text:b.textBody||stripHtml(String(b.body||""))};
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(payload)});
 const result=await response.json().catch(()=>({}));
 return await logResult(db,b,"email",response.ok&&!!result.id,result.id,result,response.ok?undefined:(result.message||"Email delivery failed"));
}
async function deliverSms(db:any,b:any){
 const {data:s,error}=await db.from("business_suite_sms_settings").select("*").eq("tenant_id",b.tenantId).maybeSingle();
 if(error||!s?.is_enabled)return {success:false,errorMessage:"SMS is disabled or not configured"};
 const c=s.credentials||{};let response:Response;let providerResponse:any={};
 try{
  const to=String(b.to||"").replace(/[\s()-]/g,"");const message=String(b.message||"");if(!to||!message)return {success:false,errorMessage:"Phone number and message are required"};
  if(s.provider==="twilio"){
   const sid=c.accountSid,token=c.authToken,from=c.phoneNumber;if(!sid||!token||!from)return {success:false,errorMessage:"Twilio credentials are incomplete"};
   const form=new URLSearchParams({To:to,From:from,Body:message});
   response=await fetch("https://api.twilio.com/2010-04-01/Accounts/"+encodeURIComponent(sid)+"/Messages.json",{method:"POST",headers:{Authorization:"Basic "+btoa(sid+":"+token),"Content-Type":"application/x-www-form-urlencoded"},body:form});
  }else if(s.provider==="websms_lk"){
   if(!c.apiUrl||!c.apiKey||!c.apiToken)return {success:false,errorMessage:"WebSMS credentials are incomplete"};
   const form=new URLSearchParams({api_key:c.apiKey,api_token:c.apiToken,sender_id:c.senderId||"",to,text:message});
   response=await fetch(c.apiUrl,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:form});
  }else if(s.provider==="generic_http"){
   if(!c.apiUrl||!c.apiUrl.startsWith("https://"))return {success:false,errorMessage:"Generic SMS gateway must use HTTPS"};
   const method=["GET","POST","PUT"].includes(c.method)?c.method:"POST";const params=new URLSearchParams();
   for(const p of c.staticParams||[])if(p.key)params.set(p.key,p.value||"");
   params.set(c.recipientParam||"to",to);params.set(c.messageParam||"text",message);
   const headers={...(c.headers||{})} as Record<string,string>;let target=c.apiUrl;const init:RequestInit={method,headers};
   if(method==="GET")target+=(target.includes("?")?"&":"?")+params.toString();else{headers["Content-Type"]="application/x-www-form-urlencoded";init.body=params.toString();}
   if(c.authType==="bearer")headers.Authorization="Bearer "+c.authValue;else if(c.authType==="api_key")headers[c.apiKeyHeader||"X-API-Key"]=c.authValue;
   response=await fetch(target,init);
  }else return {success:false,errorMessage:"Unsupported SMS provider"};
  const text=await response.text();try{providerResponse=JSON.parse(text)}catch{providerResponse={raw:text}};
  const ok=response.ok&&(s.provider==="websms_lk"?text.startsWith("1701")||text.toLowerCase().includes("success"):true);
  const messageId=providerResponse.sid||providerResponse.id||providerResponse.messageId||providerResponse.group_id;
  return await logResult(db,b,"sms",ok,messageId,providerResponse,ok?undefined:(providerResponse.message||text||"SMS delivery failed"));
 }catch(e){return {success:false,errorMessage:e instanceof Error?e.message:"SMS provider request failed"}}
}
async function logResult(db:any,b:any,channel:string,success:boolean,messageId:any,providerResponse:any,errorMessage?:string){
 const recipients=Array.isArray(b.to)?b.to:[b.to];let logId:string|undefined;
 for(const recipient of recipients){
  const {data:log}=await db.from("business_suite_notification_logs").insert({tenant_id:b.tenantId,channel,status:success?"sent":"failed",recipient_type:b.recipientType||"manual",recipient_id:b.recipientId||null,recipient_name:b.recipientName||null,recipient_contact:recipient,template_id:b.templateId||null,subject:b.subject||null,content:channel==="sms"?String(b.message||""):String(b.body||""),entity_type:b.entityType||null,entity_id:b.entityId||null,entity_reference:b.entityReference||null,provider:channel==="email"?"resend":"configured_sms",provider_message_id:messageId||null,provider_response:providerResponse||null,error_message:errorMessage||null,sent_by:b.userId||null,sent_at:success?new Date().toISOString():null}).select("id").maybeSingle();
  if(log&&!logId)logId=log.id;
  await db.rpc("business_suite_record_notification_usage",{p_tenant_id:b.tenantId,p_channel:channel,p_success:success});
 }
 return {success,...(messageId?{messageId:String(messageId)}:{}),...(errorMessage?{errorMessage}:{}),...(logId?{logId}:{})};
}
