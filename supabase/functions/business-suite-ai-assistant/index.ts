import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-3-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash", "gemini-2.0-flash-lite"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Authentication required" }, 401);

    const supabase = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return json({ error: "Invalid session" }, 401);

    const body = await req.json();
    if (body.action !== "generate") return json({ error: "Unsupported action" }, 400);
    const prompt = String(body.prompt ?? "");
    const tenantId = String(body.tenantId ?? "");
    if (!prompt.trim() || prompt.length > 50000 || !tenantId) return json({ error: "A prompt and Business Suite tenant are required" }, 400);

    const { data: tenant, error: tenantError } = await supabase
      .from("grobaltech_tenants")
      .select("id, owner_user_id, feature_key, status, business_suite_ai_enabled")
      .eq("id", tenantId)
      .eq("feature_key", "business_suite")
      .eq("status", "active")
      .maybeSingle();
    if (tenantError || !tenant) return json({ error: "Business Suite workspace not found or inactive" }, 403);
    if (!tenant.business_suite_ai_enabled) return json({ error: "Business Suite AI is disabled for this workspace" }, 403);

    const isOwner = tenant.owner_user_id === userData.user.id;
    let isMember = false;
    if (!isOwner) {
      const { data: membership } = await supabase
        .from("business_suite_members")
        .select("id")
        .eq("tenant_id", tenantId)
        .eq("user_id", userData.user.id)
        .eq("active", true)
        .maybeSingle();
      isMember = !!membership;
    }
    if (!isOwner && !isMember) return json({ error: "You do not have access to this Business Suite workspace" }, 403);

    const maxTokens = Math.min(4096, Math.max(64, Number(body.maxTokens ?? 1024)));
    const temperature = Math.min(1, Math.max(0, Number(body.temperature ?? 0.7)));
    const systemPrompt = String(body.systemPrompt ?? "");

    const deepseekKey = Deno.env.get("DEEPSEEK_API_KEY");
    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    let lastFailure = "No Business Suite AI provider is configured.";

    if (deepseekKey) {
      try {
        const response = await fetch("https://api.deepseek.com/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${deepseekKey}` },
          body: JSON.stringify({
            model: "deepseek-chat",
            messages: [...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []), { role: "user", content: prompt }],
            max_tokens: maxTokens,
            temperature,
          }),
          signal: AbortSignal.timeout(30000),
        });
        if (response.ok) {
          const result = await response.json();
          return json({ text: result.choices?.[0]?.message?.content ?? "", model: "deepseek-chat", inputTokens: result.usage?.prompt_tokens ?? 0, outputTokens: result.usage?.completion_tokens ?? 0 });
        }
        lastFailure = `DeepSeek returned HTTP ${response.status}`;
      } catch (error) {
        lastFailure = error instanceof Error ? error.message : String(error);
      }
    }

    if (geminiKey) {
      for (const model of GEMINI_MODELS) {
        try {
          const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: { maxOutputTokens: maxTokens, temperature },
            }),
            signal: AbortSignal.timeout(30000),
          });
          if (!response.ok) {
            lastFailure = `Gemini ${model} returned HTTP ${response.status}`;
            if ([404, 429, 503].includes(response.status)) continue;
            break;
          }
          const result = await response.json();
          const text = result.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? "").join("") ?? "";
          return json({ text, model, inputTokens: result.usageMetadata?.promptTokenCount ?? 0, outputTokens: result.usageMetadata?.candidatesTokenCount ?? 0 });
        } catch (error) {
          lastFailure = error instanceof Error ? error.message : String(error);
        }
      }
    }

    return json({ error: lastFailure }, 503);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected AI service error" }, 500);
  }
});
