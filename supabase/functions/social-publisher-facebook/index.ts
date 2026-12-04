import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const APP_ORIGIN = Deno.env.get("APP_ORIGIN") || "https://grobaltech-technologies.grobaltechtechnologies.workers.dev";
const GRAPH_VERSION = Deno.env.get("META_GRAPH_VERSION") || "v27.0";
const PERMISSIONS = ["pages_show_list","pages_read_engagement","pages_manage_posts"].join(",");
const headers = {"Access-Control-Allow-Origin":APP_ORIGIN,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...headers,"Content-Type":"application/json","Cache-Control":"no-store"}});
const hash=async(value:string)=>{const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("")};
const b64=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes));
const unb64=(value:string)=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
async function encrypt(value:string,secret:string){const key=await crypto.subtle.importKey("raw",unb64(secret),"AES-GCM",false,["encrypt"]);const iv=crypto.getRandomValues(new Uint8Array(12));const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(value));return "v1."+b64(iv)+"."+b64(new Uint8Array(encrypted))}
async function decrypt(value:string,secret:string){const [version,iv,data]=value.split(".");if(version!=="v1"||!iv||!data)throw new Error("Unsupported encrypted token format");const key=await crypto.subtle.importKey("raw",unb64(secret),"AES-GCM",false,["decrypt"]);const clear=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(iv)},key,unb64(data));return new TextDecoder().decode(clear)}
async function getTokenEncryptionKey(admin:any){const configured=Deno.env.get("TOKEN_ENCRYPTION_KEY");if(configured)return configured;const {data,error}=await admin.rpc("get_social_token_encryption_key");if(error||typeof data!=="string"||!data)throw new Error("The Social Publisher token encryption key is not available in Supabase Vault.");return data}
async function graph(path:string,params:Record<string,string>,method="GET"){const url=new URL("https://graph.facebook.com/"+GRAPH_VERSION+"/"+path.replace(/^\//,""));let options:RequestInit={method};if(method==="GET"){for(const [k,v] of Object.entries(params))url.searchParams.set(k,v)}else{options.headers={"Content-Type":"application/x-www-form-urlencoded"};options.body=new URLSearchParams(params)}const response=await fetch(url,options);const data=await response.json();if(!response.ok||data.error)throw new Error(data.error?.message||"Meta Graph API request failed");return data}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!anon||!service)return json({error:"Supabase function configuration is incomplete."},503);
 const admin=createClient(url,service,{auth:{persistSession:false}});
 const currentUrl=new URL(req.url);
 if(req.method==="GET"&&currentUrl.searchParams.get("action")==="callback"){
  const code=currentUrl.searchParams.get("code"),state=currentUrl.searchParams.get("state");
  const fail=(reason:string)=>Response.redirect(APP_ORIGIN+"/social-publisher/workspace?facebook=error&reason="+encodeURIComponent(reason),303);
  if(!code||!state)return fail("Facebook authorization was cancelled or incomplete.");
  const appId=Deno.env.get("META_APP_ID"),appSecret=Deno.env.get("META_APP_SECRET"),redirect=Deno.env.get("META_REDIRECT_URI");
  if(!appId||!appSecret||!redirect)return fail("Meta integration credentials are not configured.");
  const stateHash=await hash(state);
  const {data:oauth,error:stateError}=await admin.from("social_oauth_states").select("*").eq("state_hash",stateHash).gt("expires_at",new Date().toISOString()).maybeSingle();
  if(stateError||!oauth)return fail("This Facebook connection request has expired. Please try again.");
  await admin.from("social_oauth_states").delete().eq("state_hash",stateHash);
  try{
   const short=await graph("oauth/access_token",{client_id:appId,client_secret:appSecret,redirect_uri:redirect,code});
   const long=await graph("oauth/access_token",{grant_type:"fb_exchange_token",client_id:appId,client_secret:appSecret,fb_exchange_token:String(short.access_token)});
   const pages=await graph("me/accounts",{fields:"id,name,access_token,tasks",access_token:String(long.access_token)});
   const encryptionKey=await getTokenEncryptionKey(admin);
   let connected=0;
   for(const page of (pages.data||[])){
    if(!page.id||!page.access_token)continue;
    const {data:connection,error:connectionError}=await admin.from("social_connections").upsert({
     workspace_id:oauth.workspace_id,provider:"facebook",provider_account_id:String(page.id),account_name:String(page.name||"Facebook Page"),
     status:"connected",connected_by:oauth.user_id,connected_at:new Date().toISOString(),updated_at:new Date().toISOString()
    },{onConflict:"workspace_id,provider,provider_account_id"}).select("id").single();
    if(connectionError||!connection)continue;
    const ciphertext=await encrypt(String(page.access_token),encryptionKey);
    await admin.from("social_connection_secrets").upsert({connection_id:connection.id,access_token_ciphertext:ciphertext,encryption_key_version:"v1",updated_at:new Date().toISOString()},{onConflict:"connection_id"});
    connected++;
   }
   await admin.from("social_audit_logs").insert({workspace_id:oauth.workspace_id,actor_user_id:oauth.user_id,action:"facebook_connected",entity_type:"social_connection",details:{pages_connected:connected}});
   return Response.redirect(APP_ORIGIN+"/social-publisher/workspace?facebook=connected&pages="+connected,303);
  }catch(error){return fail(error instanceof Error?error.message:"Facebook connection failed.");}
 }
 if(req.method!=="POST")return json({error:"Method not allowed."},405);
 let body:any;try{body=await req.json()}catch{return json({error:"Invalid request body."},400)}
 if(body.action==="scheduled"){
  const timestamp=Number(req.headers.get("x-cron-timestamp")||"0");
  const signature=req.headers.get("x-cron-signature")||"";
  const schedulerBody='{"action":"scheduled"}';
  const {data:verified,error:verifyError}=await admin.rpc("verify_social_scheduler_signature",{p_timestamp:timestamp,p_body:schedulerBody,p_signature:signature});
  if(verifyError||verified!==true)return json({error:"Scheduled publishing request was not authenticated."},401);
  const {data:due,error:claimError}=await admin.rpc("claim_social_due_posts",{p_limit:25});
  if(claimError)return json({error:"Unable to claim scheduled posts."},500);
  let published=0,failed=0;const failures:string[]=[];
  for(const post of due||[]){
   const fail=async(message:string)=>{
    const {error:updateError}=await admin.from("social_posts").update({status:"failed",error_message:message.slice(0,500),updated_at:new Date().toISOString()}).eq("id",post.id);
    const {error:historyError}=await admin.from("social_publish_history").insert({workspace_id:post.workspace_id,post_id:post.id,provider:"facebook",action:"scheduled_publish",status:"failed",response_summary:{error:message.slice(0,300)}});
    if(updateError)failures.push("Post "+post.id+": "+updateError.message);
    if(historyError)failures.push("History "+post.id+": "+historyError.message);
    failed++;
   };
   try{
    const {data:workspace}=await admin.from("social_workspaces").select("status").eq("id",post.workspace_id).maybeSingle();
    const {data:subscription}=await admin.from("social_subscriptions").select("status,ends_at").eq("workspace_id",post.workspace_id).in("status",["active","trialing"]).order("ends_at",{ascending:false}).limit(1).maybeSingle();
    if(workspace?.status!=="active"||!subscription||(subscription.ends_at&&new Date(subscription.ends_at)<=new Date())){await fail("Workspace or subscription is inactive or expired.");continue}
    if(!post.connection_id){await fail("Choose a connected Facebook Page before scheduling this post.");continue}
    const {data:connection}=await admin.from("social_connections").select("id,provider,provider_account_id,status").eq("id",post.connection_id).eq("workspace_id",post.workspace_id).eq("provider","facebook").eq("status","connected").maybeSingle();
    if(!connection){await fail("The scheduled Facebook Page is disconnected. Reconnect it and retry.");continue}
    const {data:secret}=await admin.from("social_connection_secrets").select("access_token_ciphertext").eq("connection_id",connection.id).maybeSingle();
    if(!secret){await fail("Facebook Page token is unavailable. Reconnect Facebook.");continue}
    const pageToken=await decrypt(secret.access_token_ciphertext,await getTokenEncryptionKey(admin));
    const result=post.media_url
      ? await graph(connection.provider_account_id+"/photos",{url:post.media_url,caption:post.message,access_token:pageToken},"POST")
      : await graph(connection.provider_account_id+"/feed",{message:post.message,access_token:pageToken},"POST");
    await admin.from("social_posts").update({status:"published",provider_post_id:result.id||result.post_id||null,published_at:new Date().toISOString(),error_message:null,updated_at:new Date().toISOString()}).eq("id",post.id);
    await admin.from("social_publish_history").insert({workspace_id:post.workspace_id,post_id:post.id,provider:"facebook",action:"scheduled_publish",status:"published",provider_post_id:result.id||result.post_id||null});
    await admin.from("social_audit_logs").insert({workspace_id:post.workspace_id,action:"scheduled_facebook_post_published",entity_type:"social_post",entity_id:post.id});
    published++;
   }catch(error){await fail(error instanceof Error?error.message:"Scheduled publishing failed.");}
  }
  return json({ok:true,processed:(due||[]).length,published,failed,failures});
 }
 const bearer=req.headers.get("Authorization")||"";
 const token=bearer.replace(/^Bearer\\s+/i,"");
 if(!token)return json({error:"Sign in required."},401);
 const caller=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false}});
 const {data:auth,error:authError}=await caller.auth.getUser(token);
 if(authError||!auth.user)return json({error:"Your session is invalid or expired."},401);
 const workspaceId=String(body.workspace_id||"");
 const postId=String(body.post_id||"");
 const {data:membership}=await admin.from("social_workspace_members").select("role,active,social_workspaces(status)").eq("workspace_id",workspaceId).eq("user_id",auth.user.id).maybeSingle();
 if(!membership?.active||!membership.social_workspaces||membership.social_workspaces.status!=="active")return json({error:"You do not have access to this active workspace."},403);
 const {data:subscription}=await admin.from("social_subscriptions").select("status,ends_at").eq("workspace_id",workspaceId).in("status",["active","trialing"]).order("ends_at",{ascending:false}).limit(1).maybeSingle();
 if(!subscription||(subscription.ends_at&&new Date(subscription.ends_at)<=new Date()))return json({error:"An active subscription is required for Facebook publishing."},402);
 if(body.action==="start"){
  const appId=Deno.env.get("META_APP_ID"),redirect=Deno.env.get("META_REDIRECT_URI");
  if(!appId||!Deno.env.get("META_APP_SECRET")||!redirect)return json({error:"Facebook integration is not configured yet. Grobaltech will add the Meta app credentials."},503);
  try{await getTokenEncryptionKey(admin)}catch{return json({error:"The token encryption key is unavailable in Supabase Vault."},503)}
  const state=b64(crypto.getRandomValues(new Uint8Array(32))).replace(/[^a-zA-Z0-9]/g,"");
  await admin.from("social_oauth_states").delete().lt("expires_at",new Date().toISOString());
  const {error}=await admin.from("social_oauth_states").insert({state_hash:await hash(state),workspace_id:workspaceId,user_id:auth.user.id,expires_at:new Date(Date.now()+10*60*1000).toISOString()});
  if(error)return json({error:"Unable to create a secure Facebook connection session."},500);
  const oauth=new URL("https://www.facebook.com/"+GRAPH_VERSION+"/dialog/oauth");
  oauth.searchParams.set("client_id",appId);oauth.searchParams.set("redirect_uri",redirect);oauth.searchParams.set("state",state);oauth.searchParams.set("scope",PERMISSIONS);oauth.searchParams.set("response_type","code");
  return json({authorization_url:oauth.toString()});
 }
 if(body.action==="publish"){
  if(!["owner","admin","publisher"].includes(membership.role))return json({error:"Your workspace role cannot publish posts."},403);
  if(!postId)return json({error:"Post ID is required."},400);
  const {data:post,error:postError}=await admin.from("social_posts").select("*").eq("id",postId).eq("workspace_id",workspaceId).in("status",["draft","failed"]).single();
  if(postError||!post)return json({error:"Draft not found or already submitted."},404);
  const {data:connection,error:connectionError}=await admin.from("social_connections").select("*").eq("id",String(body.connection_id||"")).eq("workspace_id",workspaceId).eq("provider","facebook").eq("status","connected").single();
  if(connectionError||!connection)return json({error:"Choose a connected Facebook Page."},400);
  const {data:secret,error:secretError}=await admin.from("social_connection_secrets").select("access_token_ciphertext").eq("connection_id",connection.id).single();
  if(secretError||!secret)return json({error:"The Page token is unavailable. Reconnect Facebook."},400);
  await admin.from("social_posts").update({status:"publishing",connection_id:connection.id,updated_at:new Date().toISOString()}).eq("id",post.id);
  try{
   const pageToken=await decrypt(secret.access_token_ciphertext,await getTokenEncryptionKey(admin));
   const result=post.media_url
    ? await graph(connection.provider_account_id+"/photos",{url:post.media_url,caption:post.message,access_token:pageToken},"POST")
    : await graph(connection.provider_account_id+"/feed",{message:post.message,access_token:pageToken},"POST");
   await admin.from("social_posts").update({status:"published",provider_post_id:result.id||result.post_id||null,published_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",post.id);
   await admin.from("social_publish_history").insert({workspace_id:workspaceId,post_id:post.id,provider:"facebook",action:"publish",status:"published",provider_post_id:result.id||result.post_id||null,created_by:auth.user.id});
   await admin.from("social_audit_logs").insert({workspace_id:workspaceId,actor_user_id:auth.user.id,action:"facebook_post_published",entity_type:"social_post",entity_id:post.id});
   return json({ok:true,status:"published",provider_post_id:result.id||result.post_id||null});
  }catch(error){
   const message=error instanceof Error?error.message:"Publishing failed";
   await admin.from("social_posts").update({status:"failed",error_message:message.slice(0,500),updated_at:new Date().toISOString()}).eq("id",post.id);
   await admin.from("social_publish_history").insert({workspace_id:workspaceId,post_id:post.id,provider:"facebook",action:"publish",status:"failed",response_summary:{error:message.slice(0,300)},created_by:auth.user.id});
   return json({error:"Facebook did not confirm publication. Check the Page before retrying.",detail:message},502);
  }
 }
 return json({error:"Unknown action."},400);
});