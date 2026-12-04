import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const origin=Deno.env.get("APP_ORIGIN")||"https://grobaltech-technologies.grobaltechtechnologies.workers.dev";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed."},405);
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!anon||!service)return reply({error:"Server configuration is incomplete."},503);
 const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
 if(!token)return reply({error:"Sign in required."},401);
 const caller=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false}});
 const {data:auth,error:authError}=await caller.auth.getUser(token);
 if(authError||!auth.user)return reply({error:"Your session is invalid or expired."},401);
 const admin=createClient(url,service,{auth:{persistSession:false}});
 let body:any;try{body=await req.json()}catch{return reply({error:"Invalid request body."},400)}
 const workspaceId=String(body.workspace_id||"");
 if(!workspaceId)return reply({error:"Workspace is required."},400);
 const {data:membership}=await admin.from("social_workspace_members").select("role,active,social_workspaces(status)").eq("workspace_id",workspaceId).eq("user_id",auth.user.id).maybeSingle();
 if(!membership?.active||!membership.social_workspaces||membership.social_workspaces.status!=="active")return reply({error:"You do not have access to this workspace."},403);
 if(!["owner","admin"].includes(membership.role))return reply({error:"Only workspace owners and administrators can manage team members."},403);
 if(body.action==="list"){
  const {data:members,error}=await admin.from("social_workspace_members").select("user_id,role,active,created_at").eq("workspace_id",workspaceId).order("created_at");
  if(error)return reply({error:error.message},400);
  const users=await admin.auth.admin.listUsers({page:1,perPage:1000});
  const rows=(members||[]).map(m=>{const u=users.data.users.find(x=>x.id===m.user_id);return {...m,email:u?.email||"Email unavailable",email_confirmed:!!u?.email_confirmed_at}});
  return reply({members:rows});
 }
 if(body.action==="invite"){
  const email=String(body.email||"").trim().toLowerCase();
  const role=String(body.role||"viewer");
  if(!email||!email.includes("@"))return reply({error:"Enter a valid email address."},400);
  if(!["admin","editor","publisher","viewer"].includes(role))return reply({error:"Choose a valid workspace role."},400);
  if(membership.role!=="owner"&&role==="admin")return reply({error:"Only the workspace owner can appoint another administrator."},403);
  const {data:sub}=await admin.from("social_subscriptions").select("social_subscription_plans(limits)").eq("workspace_id",workspaceId).in("status",["active","trialing"]).order("ends_at",{ascending:false}).limit(1).maybeSingle();
  if(!sub||(sub.ends_at&&new Date(sub.ends_at)<=new Date()))return reply({error:"An active subscription is required to manage workspace members."},402);
  const limits=(sub.social_subscription_plans as any)?.limits||{};
  const limit=Number(limits.team_members||1);
  const {count}=await admin.from("social_workspace_members").select("*",{count:"exact",head:true}).eq("workspace_id",workspaceId).eq("active",true);
  if((count||0)>=limit)return reply({error:"Your plan allows "+limit+" team member(s). Upgrade the plan to add more."},409);
  const {data:users,error:userError}=await admin.auth.admin.listUsers({page:1,perPage:1000});
  if(userError)return reply({error:userError.message},500);
  let user=users.users.find(u=>u.email?.toLowerCase()===email);
  let invitationSent=false;
  if(!user){
   const {data:invite,error:inviteError}=await admin.auth.admin.inviteUserByEmail(email,{data:{social_publisher_workspace:workspaceId},redirectTo:origin+"/auth/complete"});
   if(inviteError||!invite.user)return reply({error:inviteError?.message||"Invitation could not be sent."},400);
   user=invite.user;invitationSent=true;
  }
  const {error:insertError}=await admin.from("social_workspace_members").upsert({workspace_id:workspaceId,user_id:user.id,role,active:true},{onConflict:"workspace_id,user_id"});
  if(insertError)return reply({error:insertError.message},400);
  await admin.from("social_audit_logs").insert({workspace_id:workspaceId,actor_user_id:auth.user.id,action:"workspace_member_invited",entity_type:"social_workspace_member",entity_id:user.id,details:{email,role,invitation_sent:invitationSent}});
  return reply({ok:true,email,role,invitation_sent:invitationSent});
 }
 if(body.action==="set_active"){
  const userId=String(body.user_id||"");
  const active=body.active===true;
  if(!userId)return reply({error:"Member account is required."},400);
  if(userId===auth.user.id&&!active)return reply({error:"You cannot suspend your own account from this workspace."},400);
  const {data:target}=await admin.from("social_workspace_members").select("role").eq("workspace_id",workspaceId).eq("user_id",userId).maybeSingle();
  if(!target)return reply({error:"Workspace member not found."},404);
  if(target.role==="owner")return reply({error:"The workspace owner cannot be suspended here."},403);
  if(membership.role!=="owner"&&target.role==="admin")return reply({error:"Only the workspace owner can change another administrator."},403);
  const {error}=await admin.from("social_workspace_members").update({active}).eq("workspace_id",workspaceId).eq("user_id",userId);
  if(error)return reply({error:error.message},400);
  await admin.from("social_audit_logs").insert({workspace_id:workspaceId,actor_user_id:auth.user.id,action:active?"workspace_member_restored":"workspace_member_suspended",entity_type:"social_workspace_member",entity_id:userId});
  return reply({ok:true});
 }
 return reply({error:"Unknown action."},400);
});