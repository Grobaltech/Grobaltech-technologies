import type { ReactNode } from 'react'

export interface BusinessSuiteSectionHeaderProps {
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export default function BusinessSuiteSectionHeader({
  title,
  description,
  action,
  className = '',
}: BusinessSuiteSectionHeaderProps) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`}>
      <div className="min-w-0">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {description ? <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
