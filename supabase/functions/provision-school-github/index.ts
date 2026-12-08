import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

function toBase64(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function githubRequest(path: string, method = "GET", body?: unknown) {
  const token = Deno.env.get("GITHUB_TOKEN") || "";
  const response = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.message || `GitHub request failed (${response.status})`;
    const error = new Error(message);
    Object.assign(error, { status: response.status });
    throw error;
  }
  return payload;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !serviceKey) return json({ error: "Supabase function environment is incomplete." }, 500);

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sign in is required." }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Your session is invalid or expired." }, 401);

  const body = await req.json().catch(() => ({}));
  const schoolId = String(body.school_id || "");
  if (!schoolId) return json({ error: "A school ID is required." }, 400);

  const { data: platformAdmin } = await admin.from("platform_admins")
    .select("role,active").eq("user_id", authData.user.id).maybeSingle();
  const isPlatformAdmin = platformAdmin?.active === true && platformAdmin.role === "super_admin";
  if (!isPlatformAdmin) {
    const { data: schoolLeader, error: leaderError } = await admin.from("school_members")
      .select("role")
      .eq("school_id", schoolId)
      .eq("user_id", authData.user.id)
      .eq("active", true)
      .in("role", ["owner", "admin", "school_director", "headteacher"])
      .maybeSingle();
    if (leaderError || !schoolLeader) {
      return json({ error: "Only this school's active owner, admin, School Director or Headteacher can synchronise its operational folder." }, 403);
    }
  }

  const owner = Deno.env.get("GITHUB_REPOSITORY_OWNER") || "Grobaltech";
  const repo = Deno.env.get("GITHUB_REPOSITORY_NAME") || "Grobaltech-technologies";
  const branch = Deno.env.get("GITHUB_DEFAULT_BRANCH") || "main";
  const fullName = `${owner}/${repo}`;
  const { data: school, error: schoolError } = await admin.from("schools")
    .select("id,name,slug,school_category,country,district,address,contact_phone,contact_email,status,created_at")
    .eq("id", schoolId).is("deleted_at", null).maybeSingle();
  if (schoolError || !school) return json({ error: schoolError?.message || "School not found." }, 404);

  const folder = `school-sites/${school.slug}`;
  const writeStatus = async (status: string, values: Record<string, unknown> = {}) => {
    await admin.from("school_repository_provisioning").upsert({
      school_id: school.id,
      repository_full_name: fullName,
      repository_path: folder,
      branch_name: branch,
      status,
      updated_at: new Date().toISOString(),
      ...values,
    }, { onConflict: "school_id" });
  };

  if (!Deno.env.get("GITHUB_TOKEN")) {
    await writeStatus("failed", { last_error: "GitHub connection is not configured. Add the GITHUB_TOKEN Supabase Edge Function secret." });
    return json({ error: "GitHub repository access is not configured yet. Add the GITHUB_TOKEN secret, then retry this school's folder provisioning." }, 503);
  }

  await writeStatus("provisioning", { last_error: null });
  try {
    const [
      { data: branding },
      { data: websiteSettings },
      { data: pages },
      { data: operationalRecord },
      { data: domainRecords },
    ] = await Promise.all([
      admin.from("school_branding").select("*").eq("school_id", school.id).maybeSingle(),
      admin.from("school_website_settings").select("*").eq("school_id", school.id).maybeSingle(),
      admin.from("school_website_pages").select("*").eq("school_id", school.id).order("sort_order", { ascending: true }),
      admin.from("school_operational_settings").select("schema_version,settings,updated_at").eq("school_id", school.id).maybeSingle(),
      admin.from("school_domains").select("id,domain_type,subdomain_label,hostname,is_primary,status,verified_at,created_at").eq("school_id", school.id).order("is_primary", { ascending: false }),
    ]);

    const pageList = pages || [];
    const operational = operationalRecord?.settings && typeof operationalRecord.settings === "object"
      ? operationalRecord.settings as Record<string, unknown>
      : {};
    const safeDomains = (domainRecords || []).map((domain: Record<string, unknown>) => ({
      id: domain.id,
      domain_type: domain.domain_type,
      subdomain_label: domain.subdomain_label,
      hostname: domain.hostname,
      is_primary: domain.is_primary,
      status: domain.status,
      verified_at: domain.verified_at,
      created_at: domain.created_at,
    }));
    const generatedAt = new Date().toISOString();
    const schoolSnapshot = { schema_version: 2, school, tenant_id: school.id, generated_at: generatedAt };
    const brandSnapshot = branding || {};
    const websiteSnapshot = websiteSettings || {};
    const navigationSnapshot = pageList.map((page: Record<string, unknown>) => ({
      title: page.title, slug: page.slug, sort_order: page.sort_order, status: page.status,
    }));
    const pagesForExport = pageList.map((page: Record<string, unknown>) => ({
      title: page.title, slug: page.slug, status: page.status, sort_order: page.sort_order,
      page_content: page.page_content,
      published_title: page.published_title, published_slug: page.published_slug,
      published_content: page.published_content, published_at: page.published_at,
    }));
    const section = (key: string) => operational[key] && typeof operational[key] === "object"
      ? operational[key]
      : {};
    const files: Array<{ path: string; content: string }> = [
      {
        path: `${folder}/README.md`,
        content: `# ${school.name}\n\nThis is the school's individual operational folder for tenant \`${school.id}\`. It stores version-controlled configuration snapshots and school-specific website structure; it is not a copy of the Grobaltech application.\n\n## Architecture\n- Shared runtime: centrally maintained Grobaltech School Management application.\n- Live configuration and operational records: tenant-isolated Supabase data.\n- This folder: version-controlled, non-secret configuration exports and recovery references.\n- School data: never copied into another school's folder.\n\n## Custom domains\nA school may use its Grobaltech platform address, a school-owned custom domain, or both. Domain ownership and status are tracked against this same school tenant. A custom domain can be attached to the shared Worker when its DNS zone is onboarded to Grobaltech's Cloudflare account. If the school retains DNS elsewhere, the hosting team must onboard it through Cloudflare for SaaS custom hostnames. Domain changes must never create a new tenant or copy school data.\n\n## Editing and security\nMake live changes through authorised school settings and Website Studio. Git exports are snapshots, not a replacement for live editing. Never commit passwords, API tokens, private learner/staff records, AI knowledge contents, or domain verification secrets.\n\nGenerated by the Grobaltech school operational-folder provisioner.\n`
      },
      { path: `${folder}/school.json`, content: JSON.stringify(schoolSnapshot, null, 2) + "\n" },
      { path: `${folder}/branding.json`, content: JSON.stringify(brandSnapshot, null, 2) + "\n" },
      { path: `${folder}/website-settings.json`, content: JSON.stringify(websiteSnapshot, null, 2) + "\n" },
      { path: `${folder}/navigation.json`, content: JSON.stringify(navigationSnapshot, null, 2) + "\n" },
      { path: `${folder}/school-profile/school.json`, content: JSON.stringify(schoolSnapshot, null, 2) + "\n" },
      { path: `${folder}/school-profile/branding.json`, content: JSON.stringify(brandSnapshot, null, 2) + "\n" },
      { path: `${folder}/settings/operational-settings.json`, content: JSON.stringify({
        schema_version: operationalRecord?.schema_version || 1,
        settings: operational,
        updated_at: operationalRecord?.updated_at || null,
        exported_at: generatedAt,
      }, null, 2) + "\n" },
      { path: `${folder}/settings/academic-settings.json`, content: JSON.stringify({
        school_profile: section("school_profile"), academics: section("academics"),
      }, null, 2) + "\n" },
      { path: `${folder}/settings/finance-settings.json`, content: JSON.stringify(section("finance"), null, 2) + "\n" },
      { path: `${folder}/settings/attendance-settings.json`, content: JSON.stringify(section("attendance"), null, 2) + "\n" },
      { path: `${folder}/settings/timetable-settings.json`, content: JSON.stringify(section("timetable"), null, 2) + "\n" },
      { path: `${folder}/settings/boarding-settings.json`, content: JSON.stringify(section("boarding"), null, 2) + "\n" },
      { path: `${folder}/settings/transport-settings.json`, content: JSON.stringify(section("transport"), null, 2) + "\n" },
      { path: `${folder}/settings/staff-settings.json`, content: JSON.stringify(section("staff"), null, 2) + "\n" },
      { path: `${folder}/settings/module-settings.json`, content: JSON.stringify(section("modules"), null, 2) + "\n" },
      { path: `${folder}/domains/domains.json`, content: JSON.stringify({
        school_id: school.id, domains: safeDomains, exported_at: generatedAt,
      }, null, 2) + "\n" },
      { path: `${folder}/ai/assistant-settings.json`, content: JSON.stringify(section("ai"), null, 2) + "\n" },
      { path: `${folder}/notes/notes-settings.json`, content: JSON.stringify(section("notes"), null, 2) + "\n" },
      { path: `${folder}/operations/integrations.json`, content: JSON.stringify(section("integrations"), null, 2) + "\n" },
      { path: `${folder}/website/website-settings.json`, content: JSON.stringify(websiteSnapshot, null, 2) + "\n" },
      { path: `${folder}/website/navigation.json`, content: JSON.stringify(navigationSnapshot, null, 2) + "\n" },
      { path: `${folder}/media/README.md`, content: "# School media\n\nMedia files remain in tenant-scoped Supabase Storage. This folder contains references only; binary files and private uploads are not copied into Git.\n" },
      { path: `${folder}/backups/README.md`, content: "# Operational snapshots\n\nGit history stores versioned, non-secret configuration exports. Restore through an authorised import workflow after reviewing the intended snapshot. Supabase remains the live source of truth.\n" },
    ];

    for (const page of pagesForExport) {
      const pageSlug = String(page.slug || "page").replace(/[^a-z0-9-]/gi, "-").toLowerCase();
      const content = JSON.stringify(page, null, 2) + "\n";
      files.push(
        { path: `${folder}/pages/${pageSlug}.json`, content },
        { path: `${folder}/website/pages/${pageSlug}.json`, content },
      );
    }

    let lastCommit = "";
    for (const file of files) {
      const encodedPath = file.path.split("/").map(encodeURIComponent).join("/");
      let existing: Record<string, unknown> | null = null;
      try {
        existing = await githubRequest(`/repos/${owner}/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`);
      } catch (error) {
        if ((error as { status?: number }).status !== 404) throw error;
      }
      const result = await githubRequest(`/repos/${owner}/${repo}/contents/${encodedPath}`, "PUT", {
        message: `Provision/update school website: ${school.slug}`,
        content: toBase64(file.content),
        branch,
        ...(existing?.sha ? { sha: existing.sha } : {}),
      });
      lastCommit = String(result?.commit?.sha || lastCommit);
    }

    await writeStatus("synced", {
      files_written: files.length,
      last_commit_sha: lastCommit || null,
      last_synced_at: new Date().toISOString(),
      last_error: null,
    });
    return json({ success: true, school_id: school.id, repository: fullName, path: folder, files_written: files.length, commit_sha: lastCommit });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Repository provisioning failed.";
    await writeStatus("failed", { last_error: message });
    return json({ error: message, repository: fullName, path: folder }, 502);
  }
});
