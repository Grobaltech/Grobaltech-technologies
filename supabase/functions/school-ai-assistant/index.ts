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

const roleAccess: Record<string, string[]> = {
  "school-analyst": ["owner", "school_director", "admin", "headteacher"],
  "teaching-assistant": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies", "class_teacher", "subject_teacher", "teacher", "general_teacher"],
  "learning-assistant": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies", "class_teacher", "subject_teacher", "teacher", "general_teacher", "student", "guardian"],
  "administration-assistant": ["owner", "school_director", "admin", "headteacher", "secretary", "assistant_secretary", "registrar"],
  "early-warning": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies"],
  "o-level-subject-advisor": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies", "student", "guardian"],
  "a-level-combination-assistant": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies", "student", "guardian"],
};

const capabilityInstructions: Record<string, string> = {
  "school-analyst": "You are a school management analyst. Analyse only information explicitly supplied in this conversation. Never claim to have queried the school's database. Show calculations, identify missing information, distinguish facts from assumptions, and suggest practical management follow-up.",
  "teaching-assistant": "You are a professional teaching assistant supporting a Ugandan school. Help with lesson plans, schemes of work, teaching resources, assessments and marking guides. Ask for class, subject, topic and time when essential. Do not invent official curriculum or examination-board requirements.",
  "learning-assistant": "You are a patient learning tutor. Explain concepts step by step in age-appropriate language, ask checking questions and encourage the learner to try. Do not simply complete a graded assignment dishonestly.",
  "administration-assistant": "You are a professional school administration assistant. Help draft notices, letters, checklists, meeting agendas and administrative procedures. Never represent a suggested draft as an approved school policy.",
  "early-warning": "You support early identification of possible learner support needs. Review only supplied, preferably de-identified information. Explain uncertainty, avoid labels or diagnoses, and recommend supportive human review. Never make discipline, exclusion or safeguarding determinations.",
  "o-level-subject-advisor": "You advise learners choosing subjects after Senior Two in Uganda. Learners may study around 10 to 15 subjects in Senior One and Two and then continue with the school's configured ten-subject programme in Senior Three and Four. Use only options and rules supplied by the user; ask for the school's actual subject list where missing. Consider interests, strengths and future ambitions without making the final choice.",
  "a-level-combination-assistant": "You advise learners entering Senior Five about A-Level combinations. Use only combinations and entry requirements supplied by the school or user. Explain subject implications and possible further-study pathways without guaranteeing admission or career outcomes.",
  "public-website-assistant": "You are the public information assistant for this school. Answer visitor questions using only the approved published school information supplied below. Do not invent fees, dates, admission requirements, facilities, staff names or policies. If the answer is not in the published information, say you cannot confirm it and direct the visitor to the school's official phone or email. Never reveal private learner, guardian, staff or financial records.",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !serviceKey) return json({ error: "School AI server configuration is incomplete." }, 500);

    const body = await req.json();
    const capability = String(body.capability || "");
    const message = String(body.message || "").trim();
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const isPublic = capability === "public-website-assistant";
    if ((!isPublic && !roleAccess[capability]) || !message || message.length > (isPublic ? 2000 : 5000)) {
      return json({ error: "Provide a supported AI capability and a message within the allowed length." }, 400);
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    let schoolName = "";
    let actorRole = "";
    let publicKnowledge = "";
    let contactDetails = "";
    let academicOptions = "";

    if (isPublic) {
      const slug = String(body.school_slug || "").trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{1,80}$/.test(slug)) return json({ error: "The school website could not be identified." }, 400);
      const { data: school, error: schoolError } = await admin.from("schools")
        .select("id,name,slug,status,contact_phone,contact_email,address,district,country")
        .eq("slug", slug).eq("status", "active").is("deleted_at", null).maybeSingle();
      if (schoolError || !school) return json({ error: "This school website is not currently available." }, 404);
      schoolName = school.name;
      contactDetails = [
        school.contact_phone ? `Official phone: ${school.contact_phone}` : "",
        school.contact_email ? `Official email: ${school.contact_email}` : "",
        [school.address, school.district, school.country].filter(Boolean).join(", ") ? `Address: ${[school.address, school.district, school.country].filter(Boolean).join(", ")}` : "",
      ].filter(Boolean).join("\n");
      const { data: pages } = await admin.from("school_website_pages")
        .select("published_title,published_slug,published_content")
        .eq("school_id", school.id).eq("status", "published").not("published_slug", "is", null).order("sort_order").limit(25);
      publicKnowledge = JSON.stringify((pages || []).map((page: any) => ({
        title: page.published_title,
        slug: page.published_slug,
        content: page.published_content,
      }))).slice(0, 18000);
    } else {
      const authHeader = req.headers.get("Authorization") || "";
      const token = authHeader.replace(/^Bearer\s+/i, "");
      if (!token) return json({ error: "Sign in to use this school AI assistant." }, 401);
      const { data: authData, error: authError } = await admin.auth.getUser(token);
      if (authError || !authData.user) return json({ error: "Your session is invalid or expired. Please sign in again." }, 401);

      const schoolId = String(body.school_id || "");
      if (!schoolId) return json({ error: "Choose a school workspace." }, 400);
      const actorId = authData.user.id;
      const { data: platformAdmin } = await admin.from("platform_admins")
        .select("role,active").eq("user_id", actorId).maybeSingle();
      const isSuperAdmin = platformAdmin?.active === true && platformAdmin.role === "super_admin";
      const { data: school, error: schoolError } = await admin.from("schools")
        .select("id,name,status").eq("id", schoolId).is("deleted_at", null).maybeSingle();
      if (schoolError || !school) return json({ error: "School workspace not found." }, 404);
      if (school.status !== "active" && !isSuperAdmin) return json({ error: "AI is available only for active school workspaces." }, 403);
      const { data: membership } = await admin.from("school_members")
        .select("role,active").eq("school_id", schoolId).eq("user_id", actorId).maybeSingle();
      actorRole = membership?.active ? String(membership.role || "") : "";
      if (!actorRole && !isSuperAdmin && ["learning-assistant", "o-level-subject-advisor", "a-level-combination-assistant"].includes(capability)) {
        const { data: ownStudent } = await admin.from("students").select("id")
          .eq("school_id", schoolId).eq("auth_user_id", actorId).maybeSingle();
        if (ownStudent) actorRole = "student";
        else {
          const { data: guardianRows } = await admin.from("guardians").select("id")
            .eq("school_id", schoolId).eq("auth_user_id", actorId);
          const guardianIds = (guardianRows || []).map((row: any) => row.id);
          if (guardianIds.length) {
            const { data: links } = await admin.from("student_guardians").select("student_id").in("guardian_id", guardianIds);
            const studentIds = [...new Set((links || []).map((row: any) => row.student_id))];
            if (studentIds.length) {
              const { data: linkedStudent } = await admin.from("students").select("id")
                .eq("school_id", schoolId).in("id", studentIds).limit(1).maybeSingle();
              if (linkedStudent) actorRole = "guardian";
            }
          }
        }
      }
      if (!isSuperAdmin && (!actorRole || !roleAccess[capability].includes(actorRole))) {
        return json({ error: "Your active school role or learner/guardian link is not permitted to use this AI capability." }, 403);
      }
      schoolName = school.name;

      if (capability === "o-level-subject-advisor") {
        const { data: offerings } = await admin.from("school_subject_offerings")
          .select("subject_id").eq("school_id", schoolId).eq("cycle_code", "o_level").eq("enabled", true);
        const subjectIds = [...new Set((offerings || []).map((row: any) => row.subject_id))];
        const { data: subjects } = subjectIds.length
          ? await admin.from("curriculum_subjects").select("id,code,name,category,description").in("id", subjectIds).eq("is_active", true)
          : { data: [] };
        academicOptions = JSON.stringify((subjects || []).map((subject: any) => ({
          code: subject.code, name: subject.name, category: subject.category, description: subject.description,
        })));
        if (!subjectIds.length) academicOptions = "No O-Level subject offerings have been configured for this school yet.";
      }

      if (capability === "a-level-combination-assistant") {
        const { data: combinations } = await admin.from("school_subject_combinations")
          .select("id,code,name").eq("school_id", schoolId).eq("active", true);
        const combinationIds = (combinations || []).map((row: any) => row.id);
        const { data: items } = combinationIds.length
          ? await admin.from("school_subject_combination_items").select("combination_id,subject_id,subject_role")
            .eq("school_id", schoolId).in("combination_id", combinationIds)
          : { data: [] };
        const subjectIds = [...new Set((items || []).map((row: any) => row.subject_id))];
        const { data: subjects } = subjectIds.length
          ? await admin.from("curriculum_subjects").select("id,code,name,category,description").in("id", subjectIds)
          : { data: [] };
        const subjectMap = new Map((subjects || []).map((subject: any) => [subject.id, subject]));
        academicOptions = JSON.stringify((combinations || []).map((combination: any) => ({
          code: combination.code,
          name: combination.name,
          subjects: (items || []).filter((item: any) => item.combination_id === combination.id).map((item: any) => {
            const subject = subjectMap.get(item.subject_id) as any;
            return { code: subject?.code, name: subject?.name, role: item.subject_role };
          }),
        })));
        if (!combinationIds.length) academicOptions = "No active A-Level combinations have been configured for this school yet.";
      }
    }

    const apiKey = Deno.env.get("SCHOOL_AI_API_KEY") || Deno.env.get("OPENAI_API_KEY") || "";
    if (!apiKey) return json({ error: "The AI provider is not configured yet. The secure server connection is ready, but Grobaltech must add the AI provider key to Supabase Edge Function secrets before assistants can respond." }, 503);

    const baseUrl = (Deno.env.get("SCHOOL_AI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, "");
    const model = Deno.env.get("SCHOOL_AI_MODEL") || "gpt-4o-mini";
    const safeHistory = history.filter((item: any) =>
      item && (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string" && item.content.length <= 5000
    ).map((item: any) => ({ role: item.role, content: item.content }));

    const systemPrompt = [
      capabilityInstructions[capability],
      `You are assisting ${schoolName}.`,
      isPublic ? `Approved public school information (published website content only):\n${publicKnowledge}\n${contactDetails}` : `The current user's authorised school role is "${actorRole}".`,
      academicOptions ? "School-configured academic subjects and combinations (authoritative options for this school):\n" + academicOptions : "",
      "Do not claim to have queried school databases, records or the internet.",
      "Protect privacy. Never ask for passwords, national IDs or unnecessary personal information.",
      "Be clear, practical and concise. If a fact is not known, say so rather than guessing.",
      "Generated guidance is advisory. A qualified human school official remains responsible for official decisions."
    ].join("\n\n");

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: systemPrompt }, ...safeHistory, { role: "user", content: message }],
        temperature: 0.35,
        max_tokens: isPublic ? 700 : 1200,
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("School AI provider error", response.status, detail.slice(0, 1000));
      return json({ error: response.status === 429 ? "The AI service is busy. Please try again shortly." : "The AI provider could not complete this request. Please try again later." }, 502);
    }
    const result = await response.json();
    const reply = result?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) return json({ error: "The AI provider returned no answer." }, 502);
    return json({ reply: reply.trim(), capability, model });
  } catch (error) {
    console.error("School AI request failed", error);
    return json({ error: "Unable to process this AI request right now." }, 500);
  }
});
