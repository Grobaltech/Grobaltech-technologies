import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const SCHOOL_IDS = new Set([
  "241df673-7926-4229-863b-a2b0d7171860",
  "2fdbda5b-eee3-49d7-b6f3-9cad35979711",
]);
const BUCKET = "student-passport-photos";
const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return response({ error: "Function environment is incomplete." }, 500);

    const bearer = req.headers.get("Authorization") || "";
    const token = bearer.replace(/^Bearer\s+/i, "");
    if (!token) return response({ error: "Sign-in required." }, 401);

    const db = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (authError || !auth.user) return response({ error: "Invalid or expired session." }, 401);

    const { data: platformAdmin, error: adminError } = await db
      .from("platform_admins")
      .select("role, active")
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (adminError) throw adminError;
    if (!platformAdmin?.active || !["super_admin", "platform_admin"].includes(platformAdmin.role)) {
      return response({ error: "Only an active Grobaltech platform administrator can run this job." }, 403);
    }

    const body = await req.json();
    const action = String(body.action || "");

    if (action === "preview") {
      const results = [];
      for (const schoolId of SCHOOL_IDS) {
        const { count: total, error: totalError } = await db
          .from("students").select("id", { count: "exact", head: true }).eq("school_id", schoolId);
        if (totalError) throw totalError;
        const { count: withPhoto, error: photoError } = await db
          .from("students").select("id", { count: "exact", head: true })
          .eq("school_id", schoolId).not("passport_photo_path", "is", null).neq("passport_photo_path", "");
        if (photoError) throw photoError;
        results.push({ school_id: schoolId, total: total || 0, with_photo: withPhoto || 0, eligible: (total || 0) - (withPhoto || 0) });
      }
      return response({ success: true, schools: results, total_eligible: results.reduce((n, x) => n + x.eligible, 0) });
    }


    if (action === "list_eligible") {
      const schoolId = String(body.school_id || "");
      const offset = Math.max(0, Number(body.offset || 0));
      const limit = Math.min(250, Math.max(1, Number(body.limit || 100)));
      if (!SCHOOL_IDS.has(schoolId) || !Number.isInteger(offset) || !Number.isInteger(limit)) {
        return response({ error: "Invalid school or page parameters." }, 400);
      }
      const { data, error } = await db.from("students")
        .select("id")
        .eq("school_id", schoolId)
        .or("passport_photo_path.is.null,passport_photo_path.eq.")
        .order("id", { ascending: true })
        .range(offset, offset + limit - 1);
      if (error) throw error;
      return response({ success: true, school_id: schoolId, offset, limit, students: data || [] });
    }

    const schoolId = String(body.school_id || "");
    const studentId = String(body.student_id || "");
    if (!SCHOOL_IDS.has(schoolId) || !isUuid(studentId)) {
      return response({ error: "School or student is outside the approved scope." }, 400);
    }

    const { data: student, error: studentError } = await db
      .from("students")
      .select("id, school_id, passport_photo_path")
      .eq("id", studentId).eq("school_id", schoolId).maybeSingle();
    if (studentError) throw studentError;
    if (!student) return response({ error: "Student not found in the approved school." }, 404);

    const objectPath = `${schoolId}/${studentId}.webp`;

    if (action === "sign_upload") {
      if (student.passport_photo_path) return response({ error: "A photo is already assigned; replacement is blocked." }, 409);
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(objectPath, { upsert: false });
      if (error) throw error;
      return response({ success: true, bucket: BUCKET, path: objectPath, token: data.token, signed_url: data.signedUrl });
    }

    if (action === "assign") {
      if (student.passport_photo_path) return response({ error: "A photo is already assigned; existing photos are never overwritten." }, 409);
      const folder = schoolId;
      const filename = `${studentId}.webp`;
      const { data: objects, error: listError } = await db.storage.from(BUCKET).list(folder, {
        search: filename, limit: 100,
      });
      if (listError) throw listError;
      if (!objects?.some(item => item.name === filename && (item.metadata?.mimetype === "image/webp" || item.metadata?.contentType === "image/webp"))) {
        return response({ error: "A validated WebP upload was not found for this student." }, 409);
      }
      const { data: updated, error: updateError } = await db.from("students")
        .update({ passport_photo_path: objectPath, passport_photo_source: "ai_placeholder" })
        .eq("id", studentId).eq("school_id", schoolId)
        .is("passport_photo_path", null)
        .select("id").maybeSingle();
      if (updateError) throw updateError;
      if (!updated) return response({ error: "Assignment was not made; the record may have changed." }, 409);
      return response({ success: true, student_id: studentId, path: objectPath, source: "ai_placeholder" });
    }

    if (action === "signed_read") {
      if (!student.passport_photo_path) return response({ error: "No portrait is assigned." }, 404);
      const { data, error } = await db.storage.from(BUCKET).createSignedUrl(student.passport_photo_path, 900);
      if (error) throw error;
      return response({ success: true, signed_url: data.signedUrl, expires_in: 900 });
    }

    return response({ error: "Unsupported action." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Passport photo operation failed.";
    return response({ error: message }, 400);
  }
});
