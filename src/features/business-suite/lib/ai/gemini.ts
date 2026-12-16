import { supabase } from '../../../../lib/supabase'

export interface AIResponse {
  text: string
  model?: string
  inputTokens?: number
  outputTokens?: number
  quota?: { limit: number; used: number; remaining: number; periodStart: string; planCode: string }
}

export interface AIGenerationOptions {
  systemPrompt?: string
  maxTokens?: number
  temperature?: number
  tenantId?: string
}

let lastError: string | null = null
let currentModel: string | null = null
let tokenUsage = { input: 0, output: 0, date: new Date().toISOString().slice(0, 10) }

export function isAIEnabled(): boolean {
  // Provider credentials are deliberately server-side; availability is confirmed by the Edge Function.
  return true
}

export function isAIEnabledForTenant(session: { user: { aiEnabled?: boolean } } | null): boolean {
  return session?.user?.aiEnabled === true
}

/** Provider selection and fallback happen securely in the Edge Function. */
export function getActiveProvider(): 'deepseek' | 'gemini' | null {
  return null
}

export function getLastError(): string | null { return lastError }
export function getCurrentModel(): string | null { return currentModel }

export async function generateText(
  prompt: string,
  options?: AIGenerationOptions,
): Promise<AIResponse | null> {
  try {
    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError || !auth.user) throw new Error('Sign in to use Business Suite AI.')

    const { data, error } = await supabase.functions.invoke('business-suite-ai-assistant', {
      body: {
        action: 'generate',
        prompt,
        systemPrompt: options?.systemPrompt,
        maxTokens: options?.maxTokens ?? 1024,
        temperature: options?.temperature ?? 0.7,
        tenantId: options?.tenantId,
      },
    })
    if (error) throw new Error(error.message || 'Business Suite AI request failed.')
    if (!data?.text) throw new Error(data?.error || 'Business Suite AI returned an empty response.')

    const response: AIResponse = {
      text: String(data.text),
      model: data.model,
      inputTokens: Number(data.inputTokens ?? 0),
      outputTokens: Number(data.outputTokens ?? 0),
      quota: data.quota,
    }
    const today = new Date().toISOString().slice(0, 10)
    if (tokenUsage.date !== today) tokenUsage = { input: 0, output: 0, date: today }
    tokenUsage.input += response.inputTokens ?? 0
    tokenUsage.output += response.outputTokens ?? 0
    currentModel = response.model ?? null
    lastError = null
    return response
  } catch (error) {
    lastError = error instanceof Error ? error.message : String(error)
    return null
  }
}

export async function generateJSON<T>(
  prompt: string,
  options?: AIGenerationOptions,
): Promise<T | null> {
  const response = await generateText(prompt, {
    ...options,
    systemPrompt: (options?.systemPrompt || '') + '\n\nRespond ONLY with valid JSON. No markdown, no code fences, no explanation.',
  })
  if (!response) return null
  try {
    let jsonText = response.text.trim()
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    }
    return JSON.parse(jsonText) as T
  } catch {
    lastError = 'AI returned invalid JSON.'
    return null
  }
}

export function getTokenUsage() {
  return { ...tokenUsage }
}
