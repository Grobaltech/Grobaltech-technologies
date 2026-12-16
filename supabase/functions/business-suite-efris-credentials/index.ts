import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return respond({ error: 'Method not allowed' }, 405)

  const authorization = request.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) return respond({ error: 'Authentication required' }, 401)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return respond({ error: 'Credential vault service is not configured' }, 503)
  }

  try {
    const payload = await request.json()
    const tenantId = typeof payload.tenantId === 'string' ? payload.tenantId : ''
    const connectionId = typeof payload.connectionId === 'string' ? payload.connectionId : ''
    const credentials = payload.credentials
    if (!tenantId || !connectionId || !credentials || typeof credentials !== 'object' || Array.isArray(credentials)) {
      return respond({ error: 'Tenant, connection and credential object are required' }, 400)
    }
    const entries = Object.entries(credentials as Record<string, unknown>)
    if (!entries.length || entries.length > 40 || entries.some(([key, value]) =>
      !key.trim() || key.length > 100 || typeof value !== 'string' || !value.trim() || value.length > 12000
    )) {
      return respond({ error: 'Credentials must be a non-empty object of short text fields' }, 400)
    }
    if (JSON.stringify(credentials).length > 30000) return respond({ error: 'Credential payload is too large' }, 413)

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: userData, error: userError } = await userClient.auth.getUser()
    if (userError || !userData.user) return respond({ error: 'Invalid or expired session' }, 401)

    // This query is protected by the tenant connection RLS policy, which permits
    // only workspace owners and administrators to manage the EFRIS connection.
    const { data: connection, error: accessError } = await userClient
      .from('business_suite_efris_connections')
      .select('id,tenant_id')
      .eq('id', connectionId)
      .eq('tenant_id', tenantId)
      .maybeSingle()
    if (accessError || !connection) return respond({ error: 'You do not have permission to manage this EFRIS connection' }, 403)

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: secretId, error: vaultError } = await adminClient.rpc('business_suite_efris_store_credentials', {
      p_tenant_id: tenantId,
      p_connection_id: connectionId,
      p_credentials: credentials,
    })
    if (vaultError || !secretId) {
      // Do not return database or Vault internals to the browser.
      return respond({ error: 'Unable to store EFRIS credentials securely' }, 500)
    }

    return respond({ stored: true, message: 'Credentials encrypted and stored in the tenant Vault.' })
  } catch {
    return respond({ error: 'Invalid request or credential payload' }, 400)
  }
})
