export type BusinessSuiteStatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

export interface BusinessSuiteStatusBadgeProps {
  children: string
  tone?: BusinessSuiteStatusTone
  className?: string
}

const toneClasses: Record<BusinessSuiteStatusTone, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  danger: 'border-rose-200 bg-rose-50 text-rose-800',
  info: 'border-primary-200 bg-primary-50 text-primary-800',
  neutral: 'border-slate-200 bg-slate-100 text-slate-700',
}

export default function BusinessSuiteStatusBadge({
  children,
  tone = 'neutral',
  className = '',
}: BusinessSuiteStatusBadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${toneClasses[tone]} ${className}`}>
      {children}
    </span>
  )
}
