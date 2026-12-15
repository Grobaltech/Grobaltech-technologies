import { supabase } from '../../../../lib/supabase'
import { resolveBusinessSuiteAdminTenant } from './session'

export interface RateLimitConfig {
  windowMs: number
  maxRequests: number
}

const DEFAULT_CONFIG: RateLimitConfig = { windowMs: 60 * 1000, maxRequests: 30 }
export const STRICT_LIMIT: RateLimitConfig = { windowMs: 60 * 1000, maxRequests: 10 }
export const LOGIN_LIMIT: RateLimitConfig = { windowMs: 15 * 60 * 1000, maxRequests: 5 }

export interface RateLimitResult {
  success: boolean
  remaining: number
  resetAt: Date
}

/** Atomically checks and increments a per-user, per-tenant endpoint limit in PostgreSQL. */
export async function checkRateLimit(
  endpoint: string,
  config: RateLimitConfig = DEFAULT_CONFIG,
  tenantId?: string,
): Promise<RateLimitResult> {
  if (!endpoint.trim()) throw new Error('A rate-limit endpoint is required.')
  const resolvedTenantId = await resolveBusinessSuiteAdminTenant(tenantId)
  const { data, error } = await supabase.rpc('business_suite_check_admin_rate_limit', {
    p_tenant_id: resolvedTenantId,
    p_endpoint: endpoint,
    p_window_ms: config.windowMs,
    p_max_requests: config.maxRequests,
  })
  if (error) throw new Error(error.message || 'Unable to check the administrator rate limit.')

  const result = data as { success: boolean; remaining: number; resetAt: string } | null
  if (!result) throw new Error('The administrator rate-limit service returned no result.')
  return { success: result.success, remaining: result.remaining, resetAt: new Date(result.resetAt) }
}

/** Creates a standard 429 response for use by fetch/service wrappers. */
export function rateLimitExceeded(result: RateLimitResult): Response {
  const retryAfter = Math.max(0, Math.ceil((result.resetAt.getTime() - Date.now()) / 1000))
  return new Response(JSON.stringify({ error: 'Too many requests. Please try again later.' }), {
    status: 429,
    headers: {
      'Content-Type': 'application/json',
      'X-RateLimit-Remaining': '0',
      'X-RateLimit-Reset': result.resetAt.toISOString(),
      'Retry-After': String(retryAfter),
    },
  })
}

/** Returns a 429 Response when limited, or null when the request may continue. */
export async function withRateLimit(
  endpoint: string,
  config?: RateLimitConfig,
  tenantId?: string,
): Promise<Response | null> {
  const result = await checkRateLimit(endpoint, config, tenantId)
  return result.success ? null : rateLimitExceeded(result)
}

/** Removes expired rate-limit windows for the current authenticated user. */
export async function cleanupRateLimits(): Promise<void> {
  const { error } = await supabase.rpc('business_suite_cleanup_admin_rate_limits')
  if (error) throw new Error(error.message || 'Unable to clean up administrator rate limits.')
}
