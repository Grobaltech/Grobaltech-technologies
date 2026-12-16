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
const leadershipRoles = ["owner", "school_director", "admin", "headteacher"];
const allowedAudiences = ["all", "staff", "teachers", "learners", "guardians", "leadership", "public"];
const allowedTypes = ["curriculum", "policy", "syllabus", "assessment", "handbook", "website", "faq", "teacher_resource", "document"];

function splitText(text: string, maxChars = 4200): string[] {
  const normalized = text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const paragraphs = normalized.split(/\n\s*\n/);
  const chunks: string[] = [];
  let current = "";
  for (const paragraph of paragraphs) {
    if (!paragraph) continue;
    if (paragraph.length > maxChars) {
      if (current) { chunks.push(current); current = ""; }
      for (let i = 0; i < paragraph.length; i += maxChars) chunks.push(paragraph.slice(i, i + maxChars));
      continue;
    }
    if (current && current.length + paragraph.length + 2 > maxChars) {
      chunks.push(current);
      current = paragraph;
    } else current += (current ? "\n\n" : "") + paragraph;
  }
  if (current) chunks.push(current);
  return chunks;
}


async function embedDocuments(texts: string[], apiKey: string): Promise<number[][]> {
  const vectors: number[][] = [];
  for (let offset = 0; offset < texts.length; offset += 32) {
    const batch = texts.slice(offset, offset + 32);
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:batchEmbedContents", {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: batch.map((text) => ({
          model: "models/gemini-embedding-001",
          content: { parts: [{ text }] },
          taskType: "RETRIEVAL_DOCUMENT",
          outputDimensionality: 1536,
        })),
      }),
    });
    if (!response.ok) throw new Error(`Gemini embedding provider returned ${response.status}: ${(await response.text()).slice(0, 500)}`);
    const payload = await response.json();
    const batchVectors = (payload.embeddings || []).map((item: any) => item?.values);
    if (batchVectors.length !== batch.length || batchVectors.some((vector: any) => !Array.isArray(vector) || vector.length !== 1536)) {
      throw new Error("Gemini embedding response did not match the expected 1536 dimensions.");
    }
    vectors.push(...batchVectors);
  }
  return vectors;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const apiKey = Deno.env.get("GEMINI_API_KEY") || "";
    if (!supabaseUrl || !serviceKey) return json({ error: "Knowledge service is not fully configured." }, 503);
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sign in is required." }, 401);
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: auth, error: authError } = await admin.auth.getUser(token);
    if (authError || !auth.user) return json({ error: "Your session is invalid or expired." }, 401);
    const userId = auth.user.id;
    const { data: platformAdmin } = await admin.from("platform_admins").select("role,active").eq("user_id", userId).maybeSingle();
    const isSuperAdmin = platformAdmin?.active === true && platformAdmin.role === "super_admin";
    const body = await req.json();
    const action = String(body.action || "ingest");
    if (["ingest", "sync_national_curriculum"].includes(action) && !apiKey) return json({ error: "Add GEMINI_API_KEY to Supabase Edge Function secrets before processing School AI knowledge." }, 503);
    const scopeType = body.scope_type === "national" ? "national" : "school";
    const schoolId = scopeType === "school" ? String(body.school_id || "") : null;
    let actorRole = "";
    if (scopeType === "national" && !isSuperAdmin) return json({ error: "Only an active Grobaltech super administrator may manage national knowledge." }, 403);
    if (scopeType === "school") {
      if (!schoolId) return json({ error: "A school workspace is required." }, 400);
      const { data: school } = await admin.from("schools").select("id,status").eq("id", schoolId).is("deleted_at", null).maybeSingle();
      if (!school || (school.status !== "active" && !isSuperAdmin)) return json({ error: "Active school workspace not found." }, 404);
      const { data: membership } = await admin.from("school_members").select("role,active").eq("school_id", schoolId).eq("user_id", userId).maybeSingle();
      actorRole = membership?.active ? String(membership.role || "") : "";
      if (action !== "feedback" && !isSuperAdmin && !leadershipRoles.includes(actorRole)) return json({ error: "Only school leadership may manage this school's AI knowledge." }, 403);
    }
    if (action === "feedback") {
      if (scopeType !== "school" || !schoolId) return json({ error: "Feedback must belong to a school workspace." }, 400);
      const capability = String(body.capability || "");
      const rating = Number(body.rating);
      const feedbackText = String(body.feedback_text || "").trim().slice(0, 3000);
      const supportedCapabilities = ["school-analyst", "teaching-assistant", "learning-assistant", "administration-assistant", "early-warning", "o-level-subject-advisor", "a-level-combination-assistant", "public-website-assistant"];
      if (!supportedCapabilities.includes(capability) || !Number.isInteger(rating) || rating < 1 || rating > 5) return json({ error: "Provide a supported AI capability and a rating from 1 to 5." }, 400);
      const { data: school } = await admin.from("schools").select("id,status").eq("id", schoolId).is("deleted_at", null).maybeSingle();
      if (!school || school.status !== "active") return json({ error: "Active school workspace not found." }, 404);
      const { data: membership } = await admin.from("school_members").select("active").eq("school_id", schoolId).eq("user_id", userId).maybeSingle();
      let canRate = isSuperAdmin || membership?.active === true;
      if (!canRate) {
        const { data: student } = await admin.from("students").select("id").eq("school_id", schoolId).eq("auth_user_id", userId).maybeSingle();
        canRate = Boolean(student);
      }
      if (!canRate) {
        const { data: guardianRows } = await admin.from("guardians").select("id").eq("school_id", schoolId).eq("auth_user_id", userId);
        const guardianIds = (guardianRows || []).map((row: any) => row.id);
        if (guardianIds.length) {
          const { data: links } = await admin.from("student_guardians").select("student_id").in("guardian_id", guardianIds);
          canRate = Boolean(links?.length);
        }
      }
      if (!canRate) return json({ error: "You are not authorised to submit feedback for this school." }, 403);
      const { error } = await admin.from("school_ai_feedback").insert({
        school_id: schoolId, user_id: userId, capability, rating,
        feedback_text: feedbackText || null, review_status: "pending",
      });
      if (error) return json({ error: "Could not save your feedback." }, 500);
      return json({ success: true, review_status: "pending", message: "Thank you. Your feedback has been saved for human review." }, 201);
    }
    if (action === "list_feedback") {
      if (!isSuperAdmin) return json({ error: "Only a Grobaltech super administrator may review national School AI feedback." }, 403);
      const { data: feedbackRows, error } = await admin.from("school_ai_feedback")
        .select("id,school_id,user_id,capability,rating,feedback_text,review_status,created_at,reviewed_by,reviewed_at")
        .order("created_at", { ascending: false }).limit(100);
      if (error) return json({ error: "Could not load School AI feedback." }, 500);
      return json({ feedback: feedbackRows || [] });
    }
    if (action === "review_feedback") {
      if (!isSuperAdmin) return json({ error: "Only a Grobaltech super administrator may review School AI feedback." }, 403);
      const feedbackId = String(body.feedback_id || "");
      const reviewStatus = String(body.review_status || "");
      if (!feedbackId || !["reviewed", "rejected"].includes(reviewStatus)) return json({ error: "Choose a feedback item and a valid review outcome." }, 400);
      const { data: feedbackRow, error: lookupError } = await admin.from("school_ai_feedback").select("id").eq("id", feedbackId).maybeSingle();
      if (lookupError || !feedbackRow) return json({ error: "Feedback item not found." }, 404);
      const { error } = await admin.from("school_ai_feedback").update({
        review_status: reviewStatus, reviewed_by: userId, reviewed_at: new Date().toISOString(),
      }).eq("id", feedbackId);
      if (error) return json({ error: "Could not update the feedback review." }, 500);
      return json({ success: true, feedback_id: feedbackId, review_status: reviewStatus });
    }
    if (action === "sync_national_curriculum") {
      if (!isSuperAdmin || scopeType !== "national") return json({ error: "Only a Grobaltech super administrator may synchronise national curriculum references." }, 403);
      const [{ data: frameworks, error: frameworkError }, { data: subjects, error: subjectError }, { data: learningAreas, error: areaError }] = await Promise.all([
        admin.from("curriculum_frameworks").select("id,code,name,section_code,version,effective_from,assessment_model").eq("is_current", true),
        admin.from("curriculum_subjects").select("id,code,name,category,description").eq("is_active", true),
        admin.from("curriculum_learning_areas").select("id,code,name,description"),
      ]);
      if (frameworkError || subjectError || areaError) return json({ error: "Could not read the structured curriculum catalogue." }, 500);
      const subjectMap = new Map((subjects || []).map((item: any) => [item.id, item]));
      const areaMap = new Map((learningAreas || []).map((item: any) => [item.id, item]));
      const results: any[] = [];
      for (const framework of frameworks || []) {
        const { data: items, error: itemError } = await admin.from("curriculum_level_items")
          .select("level_code,item_type,subject_id,learning_area_id,is_compulsory,is_examined,group_code,ordinal")
          .eq("framework_id", framework.id).order("level_code").order("ordinal");
        if (itemError) { results.push({ framework: framework.code, status: "failed" }); continue; }
        const lines = (items || []).map((item: any) => {
          const subject: any = item.subject_id ? subjectMap.get(item.subject_id) : null;
          const area: any = item.learning_area_id ? areaMap.get(item.learning_area_id) : null;
          const name = subject?.name || area?.name || "Unlabelled curriculum item";
          const code = subject?.code || area?.code || "";
          return `- ${item.level_code}: ${name}${code ? ` (${code})` : ""}; type=${item.item_type}; compulsory=${item.is_compulsory ? "yes" : "no"}; examined=${item.is_examined ? "yes" : "no"}; group=${item.group_code || "not specified"}`;
        });
        const officialReferences = framework.code === "ug-ecce"
          ? ["NCDC Early Childhood Development Learning Framework: https://ncdc.go.ug/wp-content/uploads/2024/02/ECD_FRamework.pdf", "NCDC ECCE Learning Framework page: https://ncdc.go.ug/books/learning-framework/"]
          : framework.code === "ug-primary"
          ? ["NCDC Directorates and Primary Curriculum structure: https://ncdc.go.ug/directorates/", "NCDC Understanding Curriculum Materials: https://ncdc.go.ug/wp-content/uploads/2025/04/Understanding-the-curriculum-materials.pdf"]
          : ["NCDC Lower Secondary Curriculum Framework: https://ncdc.go.ug/wp-content/uploads/2024/03/Curriculum_Framework.pdf", "NCDC Understanding Curriculum Materials (2025): https://ncdc.go.ug/wp-content/uploads/2025/04/Understanding-the-curriculum-materials.pdf", "NCDC Secondary Department guidance: https://ncdc.go.ug/directorates/", "UNEB 2025 Secondary Registration Circular: https://uneb.ac.ug/wp-content/uploads/2025/05/2025_secondary_registration_circular.pdf"];
        const content = [
          `Uganda curriculum framework: ${framework.name}`,
          `Framework code: ${framework.code}; section: ${framework.section_code}; version: ${framework.version}; effective from: ${framework.effective_from}; assessment model: ${framework.assessment_model || "not specified"}.`,
          "The following entries are the structured curriculum catalogue currently stored in Grobaltech. They are reference data, not a replacement for current official NCDC or UNEB publications. Check effective dates and official source documents before treating any entry as binding.",
          "Official reference documents for review:",
          ...officialReferences.map((reference) => `- ${reference}`),
          ...lines,
        ].join("\\n");
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));
        const contentHash = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
        const { data: existing } = await admin.from("school_ai_knowledge_sources").select("id,status").eq("scope_type", "national").eq("content_hash", contentHash).maybeSingle();
        if (existing) { results.push({ framework: framework.code, status: "already_exists", source_id: existing.id }); continue; }
        const chunks = splitText(content);
        const { data: source, error: sourceError } = await admin.from("school_ai_knowledge_sources").insert({
          scope_type: "national", school_id: null, title: framework.name,
          description: "Generated from Grobaltech's active structured curriculum catalogue. Verify against current official NCDC publications before approval.",
          source_type: "curriculum", audience: "all", language_code: "en",
          source_uri: `grobaltech://structured-curriculum/${framework.code}`,
          content_hash: contentHash, status: "processing", created_by: userId,
        }).select("id").single();
        if (sourceError || !source) { results.push({ framework: framework.code, status: "failed" }); continue; }
        try {
          const vectors = await embedDocuments(chunks, apiKey);
          const ordered = vectors.map((embedding, index) => ({ index, embedding }));
          if (ordered.length !== chunks.length || ordered.some((entry: any) => !Array.isArray(entry.embedding) || entry.embedding.length !== 1536)) throw new Error("Invalid embedding response");
          const rows = ordered.map((entry: any, index: number) => ({
            source_id: source.id, school_id: null, scope_type: "national", chunk_index: index,
            content: chunks[index], embedding: entry.embedding,
            metadata: { framework_code: framework.code, framework_version: framework.version, audience: "all", source_type: "curriculum" },
          }));
          const { error: chunkError } = await admin.from("school_ai_knowledge_chunks").insert(rows);
          if (chunkError) throw chunkError;
          await admin.from("school_ai_knowledge_sources").update({ status: "draft", updated_at: new Date().toISOString() }).eq("id", source.id);
          results.push({ framework: framework.code, status: "draft", source_id: source.id, chunks_created: rows.length });
        } catch (syncError) {
          console.error("National curriculum sync failed", framework.code, syncError);
          await admin.from("school_ai_knowledge_chunks").delete().eq("source_id", source.id);
          await admin.from("school_ai_knowledge_sources").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", source.id);
          results.push({ framework: framework.code, status: "failed" });
        }
      }
      return json({ success: true, frameworks_processed: results.length, results, message: "Curriculum catalogue synchronised as draft references. Review official source documents before publishing." });
    }
    if (action === "list") {
      let sourceQuery = admin.from("school_ai_knowledge_sources")
        .select("id,title,description,source_type,audience,status,created_at,approved_at")
        .eq("scope_type", scopeType);
      sourceQuery = scopeType === "national" ? sourceQuery.is("school_id", null) : sourceQuery.eq("school_id", schoolId);
      const { data: sources, error } = await sourceQuery.order("created_at", { ascending: false }).limit(50);
      if (error) return json({ error: "Could not load this school's knowledge sources." }, 500);
      return json({ sources: sources || [] });
    }
    if (action === "publish") {
      const sourceId = String(body.source_id || "");
      if (!sourceId) return json({ error: "A knowledge source ID is required." }, 400);
      const { data: source, error } = await admin.from("school_ai_knowledge_sources").select("id,scope_type,school_id,status").eq("id", sourceId).maybeSingle();
      if (error || !source || source.scope_type !== scopeType || (scopeType === "school" && source.school_id !== schoolId)) return json({ error: "Knowledge source not found in this authorised scope." }, 404);
      const { count } = await admin.from("school_ai_knowledge_chunks").select("id", { count: "exact", head: true }).eq("source_id", sourceId);
      if (!count) return json({ error: "This source has no processed content and cannot be published." }, 409);
      const { error: updateError } = await admin.from("school_ai_knowledge_sources").update({
        status: "published", approved_by: userId, approved_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      }).eq("id", sourceId);
      if (updateError) return json({ error: "Could not publish this knowledge source." }, 500);
      return json({ success: true, source_id: sourceId, status: "published" });
    }
    if (action !== "ingest") return json({ error: "Unsupported knowledge action." }, 400);
    const title = String(body.title || "").trim().slice(0, 240);
    const content = String(body.content || "").trim();
    const audience = String(body.audience || "all");
    const sourceType = String(body.source_type || "document");
    if (!title || content.length < 80 || content.length > 500000) return json({ error: "Provide a title and text content between 80 and 500,000 characters." }, 400);
    if (!allowedAudiences.includes(audience) || !allowedTypes.includes(sourceType)) return json({ error: "Invalid knowledge audience or source type." }, 400);
    const chunks = splitText(content);
    if (!chunks.length || chunks.length > 150) return json({ error: "The document must produce between 1 and 150 text chunks." }, 400);
    const encoder = new TextEncoder();
    const digest = await crypto.subtle.digest("SHA-256", encoder.encode(content));
    const contentHash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { data: source, error: sourceError } = await admin.from("school_ai_knowledge_sources").insert({
      scope_type: scopeType, school_id: schoolId, title, description: String(body.description || "").slice(0, 2000),
      source_type: sourceType, audience, language_code: String(body.language_code || "en").slice(0, 12),
      source_uri: body.source_uri ? String(body.source_uri).slice(0, 1000) : null,
      content_hash: contentHash, status: "processing", created_by: userId,
    }).select("id").single();
    if (sourceError || !source) return json({ error: sourceError?.code === "23505" ? "This exact document is already registered in this knowledge scope." : "Could not register the knowledge source." }, 409);
    try {
      const vectors = await embedDocuments(chunks, apiKey);
      const rows = vectors.map((embedding, index) => ({
        source_id: source.id, school_id: schoolId, scope_type: scopeType, chunk_index: index,
        content: chunks[index], token_count: null, embedding,
        metadata: { title, audience, source_type: sourceType, language_code: body.language_code || "en", embedding_model: "gemini-embedding-001" },
      }));
      if (rows.length !== chunks.length || rows.some((row: any) => !Array.isArray(row.embedding) || row.embedding.length !== 1536)) throw new Error("Embedding response did not match the expected 1536 dimensions.");
      const { error: chunkError } = await admin.from("school_ai_knowledge_chunks").insert(rows);
      if (chunkError) throw chunkError;
      const { error: updateError } = await admin.from("school_ai_knowledge_sources").update({ status: "draft", updated_at: new Date().toISOString() }).eq("id", source.id);
      if (updateError) throw updateError;
      return json({ success: true, source_id: source.id, chunks_created: rows.length, status: "draft", message: "Content is processed and awaiting an authorised human approval before AI retrieval." }, 201);
    } catch (processingError) {
      console.error("Knowledge ingestion failed", processingError);
      await admin.from("school_ai_knowledge_sources").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", source.id);
      await admin.from("school_ai_knowledge_chunks").delete().eq("source_id", source.id);
      return json({ error: "The document could not be processed. Check the provider configuration and try again." }, 502);
    }
  } catch (error) {
    console.error("School AI knowledge request failed", error);
    return json({ error: "Unable to process this knowledge request." }, 500);
  }
});
