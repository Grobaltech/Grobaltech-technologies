import type { LucideIcon } from 'lucide-react'

export interface BusinessSuiteMetricCardProps {
  label: string
  value: string | number
  note?: string
  Icon: LucideIcon
  className?: string
}

export default function BusinessSuiteMetricCard({
  label,
  value,
  note,
  Icon,
  className = '',
}: BusinessSuiteMetricCardProps) {
  return (
    <article className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-600">{label}</p>
        <Icon className="h-5 w-5 shrink-0 text-primary-700" aria-hidden="true" />
      </div>
      <p className="mt-3 text-xl font-extrabold text-slate-800">{value}</p>
      {note ? <p className="mt-1 text-xs leading-5 text-slate-500">{note}</p> : null}
    </article>
  )
}
