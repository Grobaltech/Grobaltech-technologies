import { useEffect, useRef, useState } from 'react'
import { Bot, Send, Sparkles, LoaderCircle, User, ShieldCheck } from 'lucide-react'
import { generateText, getLastError } from '../../lib/ai/gemini'
import type { BusinessSuiteTenantContext } from '../../shared/types/businessSuite'

type Message = { role: 'user' | 'assistant'; content: string }

const suggestions = [
  'How much have we sold today?',
  'Summarise sales for this week and month.',
  'Which items are selling best this month?',
  'Show me our monthly profit and loss.',
]

export default function BusinessSuiteAssistant({ workspace }: { workspace: BusinessSuiteTenantContext }) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: `Hello! I’m your Business Suite assistant for **${workspace.companyName}**. I can help you understand business performance, find features and workflows, and interpret information available in this workspace. I’ll clearly tell you when a data query is not yet supported.` },
  ])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [quotaRemaining, setQuotaRemaining] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, sending])

  async function sendMessage(value = draft) {
    const question = value.trim()
    if (!question || sending) return
    setDraft('')
    setError('')
    const next = [...messages, { role: 'user' as const, content: question }]
    setMessages(next)
    setSending(true)
    try {
      const history = next.slice(-10).map((message) => `${message.role === 'user' ? 'User' : 'Assistant'}: ${message.content}`).join('\n\n')
      const result = await generateText(
        `Conversation:\n${history}\n\nRespond to the latest user message. Use only the verified workspace data supplied by the server. If the data is unavailable, say so. Do not invent figures, transactions, stock levels, customers, or business events.`,
        {
          tenantId: workspace.tenantId,
          maxTokens: 1200,
          temperature: 0.25,
          systemPrompt: `You are Grobaltech Business Suite Assistant for ${workspace.companyName}. Be concise, practical and professional. You help with supermarket and retail operations, sales, inventory, purchasing, accounting and navigating Business Suite. Never claim an action was completed. Never invent data. Distinguish verified figures from general advice. If a requested report is not available, state that clearly.`,
        },
      )
      if (!result?.text) throw new Error(getLastError() || 'The assistant could not complete this request.')
      if (result.quota) setQuotaRemaining(result.quota.remaining)
      setMessages((current) => [...current, { role: 'assistant', content: result.text }])
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-primary-50 to-white px-5 py-5 sm:px-7">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-700 text-white"><Sparkles className="h-5 w-5" /></div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Business Suite Assistant</h2>
            <p className="text-sm text-slate-500">{workspace.companyName} · Workspace intelligence · Free plan · 100 prompts/month{quotaRemaining !== null ? ` · ${quotaRemaining} remaining` : ""}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"><ShieldCheck className="h-3.5 w-3.5" /> Tenant-protected</span>
      </header>

      <div className="grid min-h-[520px] lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="flex min-h-[520px] flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={`flex items-start gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${message.role === 'user' ? 'bg-slate-200 text-slate-700' : 'bg-primary-100 text-primary-800'}`}>
                  {message.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'user' ? 'bg-primary-700 text-white' : 'bg-slate-100 text-slate-800'}`}>
                  {message.content.split(/\n/).map((line, i) => <p key={i} className={i ? 'mt-1' : ''}>{line}</p>)}
                </div>
              </div>
            ))}
            {sending && <div className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" /> Checking workspace information…</div>}
            <div ref={bottomRef} />
          </div>
          {error && <p role="alert" className="mx-4 mb-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:mx-6">{error}</p>}
          <form className="border-t border-slate-200 p-4 sm:p-5" onSubmit={(event) => { event.preventDefault(); void sendMessage() }}>
            <div className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-sm focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-100">
              <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage() } }} rows={2} maxLength={4000} placeholder="Ask about sales, stock, finances or how to use the workspace…" className="max-h-36 min-h-[48px] flex-1 resize-y border-0 bg-transparent px-2 py-2 text-sm text-slate-800 outline-none ring-0 placeholder:text-slate-400 focus:ring-0" aria-label="Message the Business Suite assistant" />
              <button type="submit" disabled={!draft.trim() || sending} className="mb-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-700 text-white transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Send message"><Send className="h-4 w-4" /></button>
            </div>
            <p className="mt-2 text-[11px] text-slate-400">AI responses can be mistaken. Verify important financial and stock decisions against the source records.</p>
          </form>
        </div>

        <aside className="border-t border-slate-200 bg-slate-50 p-4 lg:border-l lg:border-t-0">
          <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-slate-500">Suggested questions</h3>
          <div className="mt-3 space-y-2">
            {suggestions.map((suggestion) => <button key={suggestion} type="button" disabled={sending} onClick={() => void sendMessage(suggestion)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-sm font-medium leading-5 text-slate-700 transition hover:border-primary-300 hover:bg-primary-50 disabled:opacity-50">{suggestion}</button>)}
          </div>
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Private workspace access</div>
            <p className="mt-1 text-xs leading-5 text-slate-500">Requests are checked against your signed-in account and active Business Suite membership. Other tenants are not included.</p>
          </div>
        </aside>
      </div>
    </section>
  )
}
