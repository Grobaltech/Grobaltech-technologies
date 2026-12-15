import type { ReactNode } from 'react'
import { Building2 } from 'lucide-react'
import type { BusinessSuiteCategoryKey, BusinessSuiteTenantContext } from '../types/businessSuite'
import BusinessSuiteCategoryBadge from './BusinessSuiteCategoryBadge'
import BusinessSuiteWorkspaceSelector from './BusinessSuiteWorkspaceSelector'

export interface BusinessSuiteWorkspaceHeaderProps {
  workspaces: BusinessSuiteTenantContext[]
  activeWorkspace: BusinessSuiteTenantContext | null
  onSelectWorkspace: (tenantSlug: string) => void
  category?: BusinessSuiteCategoryKey
  eyebrow?: string
  disabled?: boolean
  children?: ReactNode
}

export default function BusinessSuiteWorkspaceHeader({
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
  category,
  eyebrow = 'Business Suite workspace',
  disabled = false,
  children,
}: BusinessSuiteWorkspaceHeaderProps) {
  return (
    <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
          <Building2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{eyebrow}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="truncate text-lg font-bold text-slate-900">
              {activeWorkspace?.companyName ?? 'No active workspace'}
            </h1>
            {category ? <BusinessSuiteCategoryBadge category={category} /> : null}
          </div>
          {activeWorkspace ? (
            <p className="mt-1 truncate text-xs text-slate-500">Workspace: {activeWorkspace.tenantSlug}</p>
          ) : (
            <p className="mt-1 text-xs text-slate-500">An approved active workspace will appear here.</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:min-w-56 sm:items-end">
        <BusinessSuiteWorkspaceSelector
          workspaces={workspaces}
          activeWorkspace={activeWorkspace}
          onSelect={onSelectWorkspace}
          disabled={disabled}
        />
        {children}
      </div>
    </header>
  )
}
