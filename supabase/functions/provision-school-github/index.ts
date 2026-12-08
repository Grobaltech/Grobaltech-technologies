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

  const { data: platformAdmin } = await admin.from("platform_admins")
    .select("role,active").eq("user_id", authData.user.id).maybeSingle();
  if (platformAdmin?.active !== true || platformAdmin.role !== "super_admin") {
    return json({ error: "Only the Grobaltech Super Administrator can provision school repository folders." }, 403);
  }

  const body = await req.json().catch(() => ({}));
  const schoolId = String(body.school_id || "");
  if (!schoolId) return json({ error: "A school ID is required." }, 400);

  const owner = Deno.env.get("GITHUB_REPOSITORY_OWNER") || "Grobaltech";
  const repo = Deno.env.get("GITHUB_REPOSITORY_NAME") || "Grobaltech-technologies";
  const branch = Deno.env.get("GITHUB_DEFAULT_BRANCH") || "main";
  const fullName = `${owner}/${repo}`;
  const { data: school, error: schoolError } = await admin.from("schools")
    .select("id,name,slug,country,district,address,contact_phone,contact_email,status,created_at")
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
    const [{ data: branding }, { data: settings }, { data: pages }] = await Promise.all([
      admin.from("school_branding").select("*").eq("school_id", school.id).maybeSingle(),
      admin.from("school_website_settings").select("*").eq("school_id", school.id).maybeSingle(),
      admin.from("school_website_pages").select("*").eq("school_id", school.id).order("sort_order", { ascending: true }),
    ]);

    const pageList = pages || [];
    const websiteRoot = `${folder}/website`;
    const publicWebsiteRoot = `${websiteRoot}/public-website`;
    const websiteStudioRoot = `${websiteRoot}/website-studio`;
    const files: Array<{ path: string; content: string }> = [
      { path: `${folder}/README.md`, content: `# ${school.name}\\n\\nThis folder represents the school tenant \`${school.id}\`.\\n\\n- The school's website workspace and public website live under \`website/\`.\\n- School-specific website content is stored in the central Grobaltech Supabase tenant.\\n- The shared School Management application provides the Website Studio CRM; do not copy or fork application source into each school folder.\\n- The public website is rendered by the shared runtime using this school's published content.\\n- Domain changes update this tenant's domain mapping; they do not create a new tenant or require rebuilding the website.\\n\\nGenerated by the Grobaltech school repository provisioner.\\n` },
      { path: `${websiteRoot}/README.md`, content: `# Website workspace\\n\\nThis folder contains two connected parts for ${school.name}: the private Website Studio CRM and the public-facing website. They share the school's identity and tenant-scoped content in Supabase.\\n` },
      { path: `${websiteStudioRoot}/README.md`, content: `# Website Studio CRM\\n\\nThis is the school-specific Website Studio workspace for ${school.name} (tenant \`${school.id}\`).\\n\\nThe Website Studio application is shared platform code at \`src/components/website/WebsiteStudio.tsx\`; it is not duplicated here. At runtime it loads and manages only this school's records using its authenticated school context.\\n\\nThe CRM manages pages, sections, navigation, branding, media references, drafts, publishing, previews, SEO settings and website enquiries. Authorised school users work here; public visitors cannot access this workspace.\\n\\nSchool-specific content and configuration are held in the central Supabase tenant and exported to the sibling \`../public-website/\` folder for version history and portability.\\n` },
      { path: `${publicWebsiteRoot}/README.md`, content: `# Public website\\n\\nThis folder contains the version-controlled public website export for ${school.name} (tenant \`${school.id}\`).\\n\\nThe shared Grobaltech website runtime renders published content from this school's tenant-scoped Supabase records. This folder is an export and portability snapshot, not a separate application deployment.\\n\\n- \`school.json\` — public school profile and tenant reference\\n- \`branding.json\` — school identity and visual branding\\n- \`website-settings.json\` — theme and website settings\\n- \`navigation.json\` — page order and publication status\\n- \`pages/\` — public page content snapshots\\n- \`media/\` — media references and storage guidance\\n- \`backups/\` — restore and version-history guidance\\n` },
      { path: `${publicWebsiteRoot}/school.json`, content: JSON.stringify({ schema_version: 1, school, tenant_id: school.id, generated_at: new Date().toISOString() }, null, 2) + "\\n" },
      { path: `${publicWebsiteRoot}/branding.json`, content: JSON.stringify(branding || {}, null, 2) + "\\n" },
      { path: `${publicWebsiteRoot}/website-settings.json`, content: JSON.stringify(settings || {}, null, 2) + "\\n" },
      { path: `${publicWebsiteRoot}/navigation.json`, content: JSON.stringify(pageList.map((page: Record<string, unknown>) => ({
        title: page.title, slug: page.slug, sort_order: page.sort_order, status: page.status,
      })), null, 2) + "\\n" },
      { path: `${publicWebsiteRoot}/media/README.md`, content: "# Public website media\\n\\nMedia files remain in tenant-scoped Supabase Storage. Page content references their URLs and metadata; binary files are not copied into Git.\\n" },
      { path: `${publicWebsiteRoot}/backups/README.md`, content: "# Public website snapshots\\n\\nAutomated configuration snapshots are recorded in Git history. Restore through an authorised maintenance workflow.\\n" },
    ];

    for (const page of pageList) {
      const pageSlug = String(page.slug || page.id || "page").replace(/[^a-z0-9-]/gi, "-").toLowerCase();
      files.push({
        path: `${publicWebsiteRoot}/pages/${pageSlug}.json`,
        content: JSON.stringify({
          title: page.title, slug: page.slug, status: page.status, sort_order: page.sort_order,
          page_content: page.page_content,
          published_title: page.published_title, published_slug: page.published_slug,
          published_content: page.published_content, published_at: page.published_at,
        }, null, 2) + "\\n",
      });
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
