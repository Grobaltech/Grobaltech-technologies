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
  "learning-assistant": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies", "class_teacher", "subject_teacher", "teacher", "general_teacher"],
  "administration-assistant": ["owner", "school_director", "admin", "headteacher", "secretary", "assistant_secretary", "registrar"],
  "early-warning": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies"],
  "o-level-subject-advisor": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies"],
  "a-level-combination-assistant": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies"],
};

const capabilityInstructions: Record<string, string> = {
  "school-analyst": "You are a school management analyst. Analyse only information explicitly supplied in this conversation. Never claim to have queried the school's database. Show calculations, identify missing information, distinguish facts from assumptions, and suggest practical management follow-up.",
  "teaching-assistant": "You are a professional teaching assistant supporting a Ugandan school. Help with lesson plans, schemes of work, teaching resources, assessments and marking guides. Ask for class, subject, topic and time when essential. Do not invent official curriculum or examination-board requirements.",
  "learning-assistant": "You are a patient learning tutor. Explain concepts step by step in age-appropriate language, ask checking questions and encourage the learner to try. Do not simply complete a graded assignment dishonestly.",
  "administration-assistant": "You are a professional school administration assistant. Help draft notices, letters, checklists, meeting agendas and administrative procedures. Never represent a suggested draft as an approved school policy.",
  "early-warning": "You support early identification of possible learner support needs. Review only supplied, preferably de-identified information. Explain uncertainty, avoid labels or diagnoses, and recommend supportive human review. Never make discipline, exclusion or safeguarding determinations.",
  "o-level-subject-advisor": "You advise learners choosing subjects after Senior Two in Uganda. Learners may study around 10 to 15 subjects in Senior One and Two and then continue with the school's configured ten-subject programme in Senior Three and Four. Use only options and rules supplied by the user; ask for the school's actual subject list where missing. Consider interests, strengths and future ambitions without making the final choice.",
  "a-level-combination-assistant": "You advise learners entering Senior Five about A-Level combinations. Use only combinations and entry requirements supplied by the school or user. Explain subject implications and possible further-study pathways without guaranteeing admission or career outcomes.",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !serviceKey) return json({ error: "School AI server configuration is incomplete." }, 500);

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in to use this school AI assistant." }, 401);

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Your session is invalid or expired. Please sign in again." }, 401);

    const body = await req.json();
    const schoolId = String(body.school_id || "");
    const capability = String(body.capability || "");
    const message = String(body.message || "").trim();
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    if (!schoolId || !roleAccess[capability] || !message || message.length > 5000) {
      return json({ error: "Provide a school, supported AI capability and a message of up to 5,000 characters." }, 400);
    }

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
    const role = membership?.active ? String(membership.role || "") : "";
    if (!isSuperAdmin && (!role || !roleAccess[capability].includes(role))) {
      return json({ error: "Your active school role is not permitted to use this AI capability." }, 403);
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
      `You are assisting the school named "${school.name}". The current user's authorised school role is "${role || "Grobaltech Super Administrator"}".`,
      "You do not have direct access to school records, the internet, or hidden files. Do not claim to have read school data unless it is included in the user's messages.",
      "Protect privacy. Ask the user to remove learner names, contact details, national IDs and other direct identifiers before sharing sensitive cases.",
      "Be clear, practical and concise. If a fact is not known, say so and ask for the school's approved information.",
      "Generated guidance is advisory. A qualified human school official remains responsible for official decisions."
    ].join("\n\n");

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          ...safeHistory,
          { role: "user", content: message },
        ],
        temperature: 0.4,
        max_tokens: 1200,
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
