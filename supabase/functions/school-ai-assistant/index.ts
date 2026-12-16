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

const publicRequestWindows = new Map<string, { count: number; resetAt: number }>();
function allowPublicRequest(req: Request): boolean {
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const current = publicRequestWindows.get(ip);
  if (!current || current.resetAt <= now) {
    publicRequestWindows.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    if (publicRequestWindows.size > 10000) {
      for (const [key, value] of publicRequestWindows) if (value.resetAt <= now) publicRequestWindows.delete(key);
    }
    return true;
  }
  current.count += 1;
  return current.count <= 20;
}

const roleAccess: Record<string, string[]> = {
  "school-analyst": ["owner", "school_director", "admin", "headteacher"],
  "teaching-assistant": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies", "class_teacher", "subject_teacher", "teacher", "general_teacher"],
  "learning-assistant": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies", "class_teacher", "subject_teacher", "teacher", "general_teacher", "student", "guardian"],
  "administration-assistant": ["owner", "school_director", "admin", "headteacher", "secretary", "assistant_secretary", "registrar"],
  "early-warning": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies"],
  "o-level-subject-advisor": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies", "student", "guardian"],
  "a-level-combination-assistant": ["owner", "school_director", "admin", "headteacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies", "student", "guardian", "applicant"],
};

const capabilityInstructions: Record<string, string> = {
  "school-analyst": "You are a school management analyst. You may analyse the school-scoped aggregate indicators explicitly supplied by the secure backend. State the reporting scope and limitations, show calculations where possible, distinguish measured facts from interpretations, identify missing information, and suggest practical management follow-up. Never claim access to individual records or modules not supplied.",
  "teaching-assistant": "You are a professional teaching assistant supporting a Ugandan school. Help with lesson plans, schemes of work, teaching resources, assessments and marking guides. Ask for class, subject, topic and time when essential. Do not invent official curriculum or examination-board requirements.",
  "learning-assistant": "You are a patient learning tutor. Explain concepts step by step in age-appropriate language, ask checking questions and encourage the learner to try. Do not simply complete a graded assignment dishonestly.",
  "administration-assistant": "You are a professional school administration assistant. Help draft notices, letters, checklists, meeting agendas and administrative procedures. Never represent a suggested draft as an approved school policy.",
  "early-warning": "You support early identification of possible learner support needs. Review only supplied, preferably de-identified information. Explain uncertainty, avoid labels or diagnoses, and recommend supportive human review. Never make discipline, exclusion or safeguarding determinations.",
  "o-level-subject-advisor": "You advise learners choosing subjects after Senior Two in Uganda. Distinguish national guidance from each school's configured policy. The school may configure a pathway of eight school-selected compulsory subjects plus two learner-selected electives (ten total); explain this as that school's own configured rule, never as a universal NCDC requirement. The published NCDC guidance currently describes eleven compulsory subjects at S1-S2 with one optional subject (maximum twelve), and seven compulsory subjects at S3-S4 with a minimum of eight and maximum of nine subjects. If school settings differ, clearly flag the discrepancy and advise confirmation with the school and current NCDC/UNEB guidance before final registration. Use the school's actual subject options; do not invent them. Consider interests, strengths and future ambitions without making the final choice.",
  "a-level-combination-assistant": "You advise learners entering Senior Five about A-Level combinations. The school-configured active combinations supplied in context are the complete and authoritative choice list. When asked to prepare an admission preview, return valid JSON only with keys available_combinations, recommendations, manual_assessment, summary. Include every available school combination in available_combinations. Recommend exactly three distinct combinations selected only from that list (or fewer only if fewer than three exist); never invent, rename or modify a combination. Each recommendation must contain code, name, reason, strengths (array) and considerations (array). Compare supplied Senior Four UCE subject grades with the actual subjects in each combination, but do not invent grade thresholds or claim guaranteed eligibility. Assess any student-entered manual preferences separately; do not silently replace them. If a requested manual combination is not offered by the school, clearly flag it for school review. Explain that all advice is advisory and the school makes the official eligibility and placement decision.",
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
    if (isPublic && !allowPublicRequest(req)) return json({ error: "This school assistant has received several questions from your connection. Please wait a few minutes and try again." }, 429);

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    let schoolName = "";
    let currentSchoolId = "";
    let actorRole = "";
    let publicKnowledge = "";
    let contactDetails = "";
    let academicOptions = "";
    let schoolMetrics = "";
    let schoolOperationalSettings: Record<string, any> = {};

    if (isPublic) {
      const slug = String(body.school_slug || "").trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{1,80}$/.test(slug)) return json({ error: "The school website could not be identified." }, 400);
      const { data: school, error: schoolError } = await admin.from("schools")
        .select("id,name,slug,status,contact_phone,contact_email,address,district,country")
        .eq("slug", slug).eq("status", "active").is("deleted_at", null).maybeSingle();
      if (schoolError || !school) return json({ error: "This school website is not currently available." }, 404);
      schoolName = school.name;
      currentSchoolId = school.id;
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
      currentSchoolId = schoolId;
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
      if (!actorRole && capability === "a-level-combination-assistant" && !isSuperAdmin) actorRole = "applicant";
      if (!isSuperAdmin && (!actorRole || !roleAccess[capability].includes(actorRole))) {
        return json({ error: "Your active school role or learner/guardian link is not permitted to use this AI capability." }, 403);
      }
      schoolName = school.name;

      if (capability === "school-analyst") {
        const [students, classes, staff, attendance, marks, assessments, feeAssessments, feePayments, expenses] = await Promise.all([
          admin.from("students").select("id", { count: "exact", head: true }).eq("school_id", schoolId),
          admin.from("classes").select("id", { count: "exact", head: true }).eq("school_id", schoolId),
          admin.from("school_staff_appointments").select("id", { count: "exact", head: true }).eq("school_id", schoolId).eq("status", "active"),
          admin.from("student_attendance_records").select("status").eq("school_id", schoolId).limit(10000),
          admin.from("school_assessment_marks").select("score,assessment_id").eq("school_id", schoolId).limit(10000),
          admin.from("school_assessments").select("id,max_score").eq("school_id", schoolId).limit(5000),
          admin.from("school_fee_assessments").select("amount").eq("school_id", schoolId).limit(10000),
          admin.from("school_fee_payments").select("amount").eq("school_id", schoolId).limit(10000),
          admin.from("school_expenses").select("amount,currency_code").eq("school_id", schoolId).limit(10000),
        ]);
        const attendanceRows = attendance.data || [];
        const attended = attendanceRows.filter((row: any) => ["present", "late"].includes(row.status)).length;
        const assessmentMap = new Map((assessments.data || []).map((row: any) => [row.id, Number(row.max_score || 0)]));
        const percentages = (marks.data || []).map((row: any) => { const max = assessmentMap.get(row.assessment_id) || 0; return max > 0 ? Number(row.score) / max * 100 : null; }).filter((value: number | null): value is number => value !== null);
        const sum = (rows: any[]) => rows.reduce((total, row) => total + Number(row.amount || 0), 0);
        schoolMetrics = JSON.stringify({
          learner_count: students.count || 0, class_count: classes.count || 0, active_staff_appointments: staff.count || 0,
          attendance_records: attendanceRows.length, attendance_present_or_late: attended,
          attendance_rate_percent: attendanceRows.length ? Number((attended / attendanceRows.length * 100).toFixed(1)) : null,
          assessment_marks_count: percentages.length, mean_mark_percent: percentages.length ? Number((percentages.reduce((a, b) => a + b, 0) / percentages.length).toFixed(1)) : null,
          fees_assessed_total: sum(feeAssessments.data || []), fees_collected_total: sum(feePayments.data || []),
          expenses_total: sum(expenses.data || []), finance_currency_codes: [...new Set((expenses.data || []).map((row: any) => row.currency_code).filter(Boolean))],
          limitations: "Aggregates across currently available school records; no individual learner or staff identities included. Fee and expense totals are not a reconciled ledger.",
        });
      }

      if (capability === "early-warning") {
        const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const { data: records } = await admin.from("student_attendance_records")
          .select("student_id,status,attendance_date").eq("school_id", schoolId).gte("attendance_date", since).order("attendance_date", { ascending: false }).limit(10000);
        const grouped = new Map<string, { total: number; absent: number; attended: number; latest: string }>();
        for (const row of records || []) {
          const current = grouped.get(row.student_id) || { total: 0, absent: 0, attended: 0, latest: row.attendance_date };
          current.total += 1;
          if (row.status === "absent") current.absent += 1;
          if (["present", "late"].includes(row.status)) current.attended += 1;
          if (row.attendance_date > current.latest) current.latest = row.attendance_date;
          grouped.set(row.student_id, current);
        }
        let index = 0;
        const anonymousIndicators = [...grouped.values()].map((row) => {
          index += 1;
          const rate = row.total ? Number((row.attended / row.total * 100).toFixed(1)) : 0;
          return { learner_label: "Learner " + String(index).padStart(3, "0"), attendance_records_30_days: row.total, absences_30_days: row.absent, attendance_rate_percent: rate, latest_record_date: row.latest, review_signal: row.total >= 5 && (row.absent >= 3 || rate < 80) };
        }).filter((row) => row.review_signal).slice(0, 100);
        schoolMetrics = JSON.stringify({ period_start: since, period_days: 30, learners_with_attendance_records: grouped.size, learners_for_supportive_human_review: anonymousIndicators,
          method: "An illustrative screening signal only: at least five records and either three or more absences or attendance below 80%. It is not a school policy, diagnosis or disciplinary finding.",
          privacy: "Learners are represented by temporary labels. No learner names, admission numbers, guardian details or student IDs are sent to the model."
        });
      }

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

    if (currentSchoolId) {
      const { data: operationalRow, error: operationalError } = await admin.from("school_operational_settings")
        .select("settings").eq("school_id", currentSchoolId).maybeSingle();
      if (operationalError) {
        console.error("School operational settings lookup failed", operationalError.message);
        return json({ error: "The school's AI configuration could not be loaded safely. Please try again later." }, 500);
      }
      schoolOperationalSettings = (operationalRow?.settings || {}) as Record<string, any>;
      const assistantSetting = schoolOperationalSettings.ai?.assistants?.[capability];
      if (assistantSetting === false || assistantSetting?.enabled === false) {
        return json({ error: "This AI assistant has been disabled by the school." }, 403);
      }
    }
    const configuredInstruction = schoolOperationalSettings.ai?.instructions?.[capability];
    const schoolCustomInstruction = typeof configuredInstruction === "string"
      ? configuredInstruction.slice(0, 5000)
      : typeof configuredInstruction?.instructions === "string"
        ? configuredInstruction.instructions.slice(0, 5000)
        : typeof configuredInstruction?.prompt === "string"
          ? configuredInstruction.prompt.slice(0, 5000)
          : "";
    const schoolSubjectSelectionPolicy = schoolOperationalSettings.academics?.subject_selection
      ? JSON.stringify(schoolOperationalSettings.academics.subject_selection).slice(0, 5000)
      : "";

    const apiKey = Deno.env.get("GEMINI_API_KEY") || "";
    if (!apiKey) return json({ error: "The Grobaltech Gemini service is not configured. Add GEMINI_API_KEY to Supabase Edge Function secrets." }, 503);

    const models = [Deno.env.get("SCHOOL_AI_GEMINI_MODEL") || "gemini-3.8-flash", "gemini-3.5-flash-lite"];
    const safeHistory = history.filter((item: any) =>
      item && (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string" && item.content.length <= 5000
    ).map((item: any) => ({ role: item.role, content: item.content }));

    let retrievedKnowledge = "";
    try {
      const embeddingResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent", {
        method: "POST",
        headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "models/gemini-embedding-001",
          content: { parts: [{ text: message }] },
          taskType: "RETRIEVAL_QUERY",
          outputDimensionality: 1536,
        }),
      });
      if (embeddingResponse.ok) {
        const embeddingPayload = await embeddingResponse.json();
        const queryEmbedding = embeddingPayload?.embedding?.values;
        if (Array.isArray(queryEmbedding) && queryEmbedding.length === 1536) {
          const audience = isPublic || actorRole === "applicant" ? "public" :
            ["student"].includes(actorRole) ? "learners" :
            actorRole === "guardian" ? "guardians" :
            ["teacher", "general_teacher", "subject_teacher", "class_teacher", "deputy_headteacher", "director_of_studies", "assistant_director_of_studies"].includes(actorRole) ? "teachers" :
            ["owner", "school_director", "admin", "headteacher"].includes(actorRole) ? "leadership" : "staff";
          const { data: knowledgeRows, error: knowledgeError } = await admin.rpc("match_school_ai_knowledge", {
            query_embedding: JSON.stringify(queryEmbedding),
            match_school_id: currentSchoolId || null,
            match_audience: audience,
            match_count: 8,
            min_similarity: 0.28,
          });
          if (knowledgeError) console.error("School AI knowledge retrieval failed", knowledgeError.message);
          else retrievedKnowledge = (knowledgeRows || []).map((row: any) =>
            `[Source: ${row.title}; scope: ${row.scope_type}; relevance: ${Number(row.similarity).toFixed(2)}]\\n${row.content}`
          ).join("\\n\\n").slice(0, 14000);
        }
      } else {
        console.error("School AI embedding request failed", embeddingResponse.status, (await embeddingResponse.text()).slice(0, 500));
      }
    } catch (retrievalError) {
      console.error("School AI knowledge retrieval unavailable", retrievalError);
    }

    const systemPrompt = [
      capabilityInstructions[capability],
      `You are assisting ${schoolName}.`,
      isPublic ? `Approved public school information (published website content only):\n${publicKnowledge}\n${contactDetails}` : `The current user's authorised school role is "${actorRole}".`,
      academicOptions ? "School-configured academic subjects and combinations (authoritative options for this school):\n" + academicOptions : "",
      retrievedKnowledge ? "Retrieved approved education and school knowledge. Treat source titles as provenance; distinguish official guidance from school policy and note source/version where available:\n" + retrievedKnowledge : "No approved knowledge-base passages matched this question. Do not imply that a source was retrieved.",
      schoolMetrics ? "Aggregated school indicators or anonymised attendance support indicators (computed from this school only):\n" + schoolMetrics : "",
      schoolSubjectSelectionPolicy ? "Additional subject-selection policy configured by this school (not national policy):\n" + schoolSubjectSelectionPolicy : "",
      schoolCustomInstruction ? "Additional instructions configured by this school for this assistant:\n" + schoolCustomInstruction : "",
      "Do not claim to have access to school data beyond the published public pages or the school-scoped context explicitly supplied in this request. When aggregate indicators are supplied, describe them as a snapshot and state their limitations.",
      "Protect privacy. Never ask for passwords, national IDs or unnecessary personal information.",
      "Be clear, practical and concise. If a fact is not known, say so rather than guessing.",
      "Generated guidance is advisory. A qualified human school official remains responsible for official decisions."
    ].join("\n\n");

    const contents = [
      ...safeHistory.map((item: any) => ({ role: item.role === "assistant" ? "model" : "user", parts: [{ text: item.content }] })),
      { role: "user", parts: [{ text: message }] },
    ];
    let result: any = null;
    let model = "";
    let lastProviderStatus = 0;
    for (const candidateModel of models) {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            maxOutputTokens: isPublic ? 700 : capability === "a-level-combination-assistant" ? 2600 : 1200,
            ...(capability === "a-level-combination-assistant" ? { responseMimeType: "application/json" } : {}),
          },
        }),
        signal: AbortSignal.timeout(45000),
      });
      if (!response.ok) {
        const detail = (await response.text()).slice(0, 1000);
        console.error("School AI Gemini provider error", candidateModel, response.status, detail);
        lastProviderStatus = response.status;
        if ([404, 429, 503].includes(response.status)) continue;
        return json({ error: response.status === 429 ? "The AI service is busy. Please try again shortly." : "The AI provider could not complete this request. Please try again later." }, 502);
      }
      result = await response.json();
      model = candidateModel;
      break;
    }
    if (!result) return json({ error: lastProviderStatus === 429 ? "The AI service is busy. Please try again shortly." : "The AI provider is temporarily unavailable. Please try again later." }, 502);
    const reply = result?.candidates?.[0]?.content?.parts?.map((part: any) => part.text || "").join("");
    if (typeof reply !== "string" || !reply.trim()) return json({ error: "The AI provider returned no answer." }, 502);
    let academicOptionsPayload: any[] = [];
    if (capability === "a-level-combination-assistant" && academicOptions.startsWith("[")) {
      try { academicOptionsPayload = JSON.parse(academicOptions); } catch { academicOptionsPayload = []; }
    }
    return json({
      reply: reply.trim(), capability, model,
      usage: {
        input_tokens: Number(result?.usageMetadata?.promptTokenCount || 0),
        output_tokens: Number(result?.usageMetadata?.candidatesTokenCount || 0),
      },
      ...(capability === "a-level-combination-assistant" ? { academic_options: academicOptionsPayload } : {}),
    });
  } catch (error) {
    console.error("School AI request failed", error);
    return json({ error: "Unable to process this AI request right now." }, 500);
  }
});
