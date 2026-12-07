import { businessSuiteCategories } from '../../overview/businessSuiteCategories'
import type { BusinessSuiteCategoryKey } from '../types/businessSuite'

export interface BusinessSuiteCategoryBadgeProps {
  category: BusinessSuiteCategoryKey
  className?: string
}

export default function BusinessSuiteCategoryBadge({
  category,
  className = '',
}: BusinessSuiteCategoryBadgeProps) {
  const definition = businessSuiteCategories.find((item) => item.key === category)

  if (!definition) return null

  const Icon = definition.Icon

  return (
    <span className={`inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-800 ${className}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {definition.name}
    </span>
  )
}
