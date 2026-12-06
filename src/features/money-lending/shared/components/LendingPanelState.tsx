import type { ReactNode } from 'react'

type Props = { title?: string; message: string; tone?: 'info' | 'success' | 'warning' | 'error'; children?: ReactNode }
const tones = {
  info: 'border-sky-200 bg-sky-50 text-sky-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  error: 'border-rose-200 bg-rose-50 text-rose-800',
}
export function LendingNotice({ title, message, tone = 'info', children }: Props) {
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border p-3 text-sm ${tones[tone]}`}>
    {title && <p className="font-bold">{title}</p>}
    <p>{message}</p>
    {children}
  </div>
}
export function LendingEmptyState({ title, message }: { title: string; message: string }) {
  return <div className="rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center">
    <p className="font-semibold text-slate-700">{title}</p>
    <p className="mt-1 text-sm text-slate-500">{message}</p>
  </div>
}
