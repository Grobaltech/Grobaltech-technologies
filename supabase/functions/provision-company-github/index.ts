import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,x-client-info,apikey,content-type","Access-Control-Allow-Methods":"POST,OPTIONS"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const slugify=(v:string)=>v.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,38)||"tenant";
const b64=(v:string)=>{const bytes=new TextEncoder().encode(v);let binary="";for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(binary)};
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"",github=Deno.env.get("GITHUB_TOKEN")||"";
 if(!url||!key)return reply({error:"Supabase function environment is incomplete."},500);
 const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
 if(!token)return reply({error:"Sign in is required."},401);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:auth,error:authError}=await db.auth.getUser(token);
 if(authError||!auth.user)return reply({error:"Your session is invalid or expired."},401);
 const {data:admin}=await db.from("platform_admins").select("role,active").eq("user_id",auth.user.id).maybeSingle();
 if(admin?.active!==true||admin.role!=="super_admin")return reply({error:"Only a Grobaltech Super Admin can provision company folders."},403);
 const body=await req.json().catch(()=>({})),appId=String(body.application_id||"");
 if(!appId)return reply({error:"application_id is required."},400);
 const projectHost=new URL(url).hostname;
 const {data:app,error:appError}=await db.from("grobaltech_applications").select("*").eq("id",appId).maybeSingle();
 if(appError)return reply({error:"Could not read the central application record.",diagnostic:appError.message,project_host:projectHost,application_id:appId},500);
 if(!app)return reply({error:"Application was not found in the Supabase project used by this function.",project_host:projectHost,application_id:appId},404);
 if(app.status!=="approved")return reply({error:"Approve the application before provisioning its tenant."},409);
 const details=(app.details||{}) as Record<string,unknown>,company=String(app.application_name||details.institution_name||details.school_name||"Grobaltech customer");
 const suffix=app.id.replace(/-/g,"").slice(0,7),slug=body.tenant_slug?slugify(String(body.tenant_slug)):`${slugify(company)}-${suffix}`;
 let publicWebsiteSlug="";
 const owner=Deno.env.get("GITHUB_REPOSITORY_OWNER")||"Grobaltech",repo=Deno.env.get("GITHUB_REPOSITORY_NAME")||"Grobaltech-technologies",branch=Deno.env.get("GITHUB_DEFAULT_BRANCH")||"main";
 const folder=`companies/${slug}`,accessUrl=app.feature_key==="business_suite"? `https://grobaltech-technologies.grobaltechtechnologies.workers.dev/features/business-suite/${slug}/dashboard` : `https://grobaltech-technologies.grobaltechtechnologies.workers.dev/tenant/${slug}`;
 await db.from("grobaltech_applications").update({provisioning_status:"provisioning",provisioning_error:null,approved_at:new Date().toISOString()}).eq("id",app.id);
 try{
  const {data:tenant,error:tenantError}=await db.from("grobaltech_tenants").upsert({application_id:app.id,owner_user_id:app.user_id,feature_key:app.feature_key,company_name:company,slug,status:app.feature_key==="business_suite"?"provisioning":"active",updated_at:new Date().toISOString()},{onConflict:"application_id"}).select("id,slug").single();

  if(tenantError||!tenant)throw new Error(tenantError?.message||"Tenant record could not be created.");
  if(app.feature_key==="business_suite"){
   const {data:ownerAuth,error:ownerAuthError}=await db.auth.admin.getUserById(app.user_id);
   if(ownerAuthError||!ownerAuth?.user)throw new Error("The applicant's Grobaltech account could not be verified: "+(ownerAuthError?.message||"User not found."));
   const ownerEmail=String(ownerAuth.user.email||details.contact_email||"").trim().toLowerCase();
   if(!ownerEmail)throw new Error("The applicant account does not have an email address for the initial workspace profile.");
   const ownerName=String(details.contact_name||ownerAuth.user.user_metadata?.full_name||company).trim()||company;
   const {error:membershipError}=await db.from("business_suite_members").upsert(
    {tenant_id:tenant.id,user_id:app.user_id,role:"owner",active:true},
    {onConflict:"tenant_id,user_id"}
   );
   if(membershipError)throw new Error("The Business Suite owner membership could not be created: "+membershipError.message);
   // The source-compatible staff profile uses auth user ID as its primary key.
   // Keep an existing profile intact when the same Grobaltech account owns another tenant.
   const {error:profileError}=await db.from("business_suite_users").upsert(
    {id:app.user_id,tenant_id:tenant.id,email:ownerEmail,full_name:ownerName,role:"owner",is_active:true,updated_at:new Date().toISOString()},
    {onConflict:"id",ignoreDuplicates:true}
   );
   if(profileError)throw new Error("The initial Business Suite user profile could not be created: "+profileError.message);
  }
  if(app.feature_key==="money_lending"){
   const sourceId=String(app.source_record_id||"");
   const {data:lendingApp,error:lendingAppError}=await db.from("lending_applications").select("id,institution_id,desired_subdomain").eq("id",sourceId).maybeSingle();
   if(lendingAppError)throw new Error("Could not resolve the approved lending institution: "+lendingAppError.message);
   if(!lendingApp?.institution_id)throw new Error("The approved lending application has no institution record yet. Complete institution activation before publishing its website.");
   const {data:institution,error:institutionError}=await db.from("lending_institutions").select("id,slug").eq("id",lendingApp.institution_id).maybeSingle();
   if(institutionError||!institution)throw new Error(institutionError?.message||"The lending institution record was not found.");
   publicWebsiteSlug=slugify(institution.slug||company);
   const {error:siteError}=await db.from("lending_public_sites").upsert({institution_id:institution.id,tenant_id:tenant.id,slug:publicWebsiteSlug,headline:company,tagline:"Responsible lending, made accessible.",website_status:"published",updated_at:new Date().toISOString()},{onConflict:"institution_id"});
   if(siteError)throw new Error("The lending public website could not be provisioned: "+siteError.message);
   const requestedLabel=String(lendingApp.desired_subdomain||institution.slug||tenant.slug).toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/^-|-$/g,"").slice(0,50);
   if(requestedLabel){
    const {data:existingDomain,error:domainLookupError}=await db.from("lending_domains").select("id").eq("institution_id",institution.id).eq("is_primary",true).maybeSingle();
    if(domainLookupError)throw new Error("Could not check the institution public address: "+domainLookupError.message);
    const domainPayload={institution_id:institution.id,domain_type:"subdomain",subdomain_label:requestedLabel,is_primary:true,status:"pending_configuration"};
    const domainWrite=existingDomain
      ? await db.from("lending_domains").update(domainPayload).eq("id",existingDomain.id)
      : await db.from("lending_domains").insert(domainPayload);
    if(domainWrite.error)throw new Error("The lending public address could not be registered: "+domainWrite.error.message);
   }
  }
  // Platform tenants are resolved by URL path (/tenant/:slug); do not store paths in hostname.
  // Custom hostnames are added separately after domain ownership verification.
  if(!github)throw new Error("GitHub provisioning is not configured. Add GITHUB_TOKEN to Supabase Edge Function secrets.");
  const publicWebsiteUrl=app.feature_key==="money_lending"?`https://grobaltech-technologies.grobaltechtechnologies.workers.dev/lending/${publicWebsiteSlug}`:null;
  const employeePortalUrl=app.feature_key==="money_lending"?`${publicWebsiteUrl}/employee`:null;
  const borrowerPortalUrl=app.feature_key==="money_lending"?`${publicWebsiteUrl}/user-account`:null;
  const metadata={schema_version:1,tenant_id:tenant.id,application_id:app.id,owner_user_id:app.user_id,feature_key:app.feature_key,company_name:company,slug:tenant.slug,access_url:accessUrl,public_website_url:publicWebsiteUrl,employee_portal_url:employeePortalUrl,borrower_portal_url:borrowerPortalUrl,source_table:app.source_table,source_record_id:app.source_record_id,created_at:new Date().toISOString(),domain_strategy:"A future verified public domain maps to this same tenant ID. No data migration or application rebuild is required."};
  const files=[
   {path:`${folder}/README.md`,content:`# ${company}\n\nGrobaltech tenant configuration folder.\n\n- Tenant ID: ${tenant.id}\n- Feature: ${app.feature_key}\n- Development workspace: ${accessUrl}\n- Customer data remains in the central Grobaltech Supabase project.\n- Future public domains map to this same tenant; do not create a replacement tenant.\n\nThis folder stores configuration and metadata, not customer records, credentials, or duplicated application source.\n`},
   {path:`${folder}/company.json`,content:JSON.stringify(metadata,null,2)+"\n"},
   {path:`${folder}/${app.feature_key}/config.json`,content:JSON.stringify({schema_version:1,tenant_id:tenant.id,feature_key:app.feature_key,settings:{},source_application:app.id},null,2)+"\n"}
  ];
  let written=0;
  for(const file of files){
   const endpoint=`https://api.github.com/repos/${owner}/${repo}/contents/${file.path}`;
   const headers={"Accept":"application/vnd.github+json","Authorization":`Bearer ${github}`,"X-GitHub-Api-Version":"2022-11-28"};
   const old=await fetch(endpoint,{headers}),existing=old.ok?await old.json():null;
   const response=await fetch(endpoint,{method:"PUT",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({message:`Provision Grobaltech tenant ${tenant.slug}`,content:b64(file.content),branch,...(existing?.sha?{sha:existing.sha}:{})})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(result?.message||`GitHub rejected ${file.path} (${response.status}).`);
   written++;
  }
  if(app.feature_key==="business_suite"){
   const {error:activateError}=await db.from("grobaltech_tenants").update({status:"active",updated_at:new Date().toISOString()}).eq("id",tenant.id);
   if(activateError)throw new Error("The owner is provisioned but the workspace could not be activated: "+activateError.message);
  }
  const {error:finishError}=await db.from("grobaltech_applications").update({provisioning_status:"provisioned",tenant_id:tenant.id,tenant_slug:tenant.slug,access_url:accessUrl,github_folder_path:folder,provisioned_at:new Date().toISOString(),provisioning_error:null,approved_at:new Date().toISOString()}).eq("id",app.id);
  if(finishError)throw new Error(finishError.message);
  return reply({success:true,tenant_id:tenant.id,tenant_slug:tenant.slug,access_url:accessUrl,path:folder,files_written:written});
 }catch(error){
  const message=error instanceof Error?error.message:"Tenant provisioning failed.";
  if(app.feature_key==="business_suite"){
   const {data:failedTenant}=await db.from("grobaltech_tenants").select("id").eq("application_id",app.id).maybeSingle();
   if(failedTenant?.id)await db.from("grobaltech_tenants").update({status:"provisioning_failed",updated_at:new Date().toISOString()}).eq("id",failedTenant.id);
  }
  await db.from("grobaltech_applications").update({provisioning_status:"failed",provisioning_error:message}).eq("id",app.id);
  return reply({error:message,retryable:true},500);
 }
});