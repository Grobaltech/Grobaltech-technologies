import { supabase } from '../../../../lib/supabase'
import { generateText } from './gemini'
import { SYSTEM_PROMPTS, formatErrorForPrompt } from './prompts'

export type ErrorSource = 'system' | 'user_report' | 'frontend'

export interface ErrorContext {
  userId?: string
  tenantId?: string
  method?: string
  path?: string
  body?: unknown
  params?: Record<string, string>
  url?: string
  userAgent?: string
  browserInfo?: Record<string, unknown>
  errorSource?: ErrorSource
  [key: string]: unknown
}

type ErrorLevel = 'error' | 'warning' | 'info'

/** Fire-and-forget error logger, scoped to the active Business Suite tenant. */
export function logError(source: string, error: unknown, context?: ErrorContext): void {
  const message = error instanceof Error ? error.message : String(error)
  const stack = error instanceof Error ? error.stack : undefined
  void logAsync('error', source, message, stack, context).catch(err => {
    console.error('[Business Suite AI ErrorLogger] Failed to log error:', err)
  })
}

export function logWarning(source: string, message: string, context?: ErrorContext): void {
  void logAsync('warning', source, message, undefined, context).catch(err => {
    console.error('[Business Suite AI ErrorLogger] Failed to log warning:', err)
  })
}

export function logInfo(source: string, message: string, context?: ErrorContext): void {
  void logAsync('info', source, message, undefined, context).catch(err => {
    console.error('[Business Suite AI ErrorLogger] Failed to log info:', err)
  })
}

async function sha256(value: string, length: number): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('').slice(0, length)
}

function normalizeMessage(message: string): string {
  return message
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<UUID>')
    .replace(/\b\d+\b/g, '<N>')
    .replace(/"[^"]*"/g, '"<STR>"')
}

function sanitizeContext(context: ErrorContext): Record<string, unknown> {
  const safe: Record<string, unknown> = {}
  if (context.userId) safe.userId = context.userId
  if (context.tenantId) safe.tenantId = context.tenantId
  if (context.method) safe.method = context.method
  if (context.path) safe.path = context.path
  if (context.params) safe.params = context.params
  // Deliberately exclude request bodies, credentials, tokens, and arbitrary context properties.
  return safe
}

async function logAsync(
  level: ErrorLevel,
  source: string,
  message: string,
  stack?: string,
  context?: ErrorContext,
): Promise<void> {
  const tenantId = context?.tenantId
  if (!tenantId) {
    console.warn('[Business Suite AI ErrorLogger] Skipped an unscoped log; tenantId is required.')
    return
  }

  const { data: auth, error: authError } = await supabase.auth.getUser()
  if (authError || !auth.user) return

  const normalized = normalizeMessage(message)
  const firstFrame = stack?.split('\n').find(line => line.trim().startsWith('at '))?.trim() || ''
  const [groupHash, errorFingerprint] = await Promise.all([
    sha256(source + ':' + normalized, 16),
    sha256(source + ':' + normalized + ':' + firstFrame, 32),
  ])
  const safeContext = context ? sanitizeContext(context) : null
  const errorSource = context?.errorSource || 'system'

  const { data, error } = await supabase.rpc('business_suite_log_ai_error', {
    p_tenant_id: tenantId,
    p_level: level,
    p_source: source,
    p_message: message,
    p_stack: stack ?? null,
    p_context: safeContext,
    p_error_source: errorSource,
    p_error_fingerprint: errorFingerprint,
    p_group_hash: groupHash,
    p_reported_url: context?.url ?? null,
    p_user_agent: context?.userAgent ?? null,
    p_browser_info: context?.browserInfo ?? null,
  })
  if (error) throw new Error(error.message || 'Unable to persist the Business Suite error log.')

  const result = Array.isArray(data) ? data[0] : data
  if (level !== 'error' || !result?.is_new) return

  const aiResult = await generateText(
    formatErrorForPrompt({ message, stack, source, method: context?.method, path: context?.path }),
    { systemPrompt: SYSTEM_PROMPTS.errorAnalysis, maxTokens: 300, temperature: 0.3, tenantId },
  )
  if (!aiResult) return

  const lines = aiResult.text.split('\n').filter(line => line.trim())
  const analysis = lines.slice(0, 2).join(' ')
  const suggestion = lines.slice(2).join(' ') || null
  const { error: updateError } = await supabase
    .from('business_suite_ai_error_logs')
    .update({ ai_analysis: analysis, ai_suggestion: suggestion })
    .eq('id', result.log_id)
    .eq('tenant_id', tenantId)
  if (updateError) throw new Error(updateError.message || 'Unable to save AI error analysis.')
}
