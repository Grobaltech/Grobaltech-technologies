import type { BusinessSuiteTenantContext } from '../types/businessSuite'

export interface BusinessSuiteWorkspaceSelectorProps {
  workspaces: BusinessSuiteTenantContext[]
  activeWorkspace: BusinessSuiteTenantContext | null
  onSelect: (tenantSlug: string) => void
  disabled?: boolean
  label?: string
}

export default function BusinessSuiteWorkspaceSelector({
  workspaces,
  activeWorkspace,
  onSelect,
  disabled = false,
  label = 'Business workspace',
}: BusinessSuiteWorkspaceSelectorProps) {
  if (workspaces.length <= 1) {
    return activeWorkspace ? (
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="truncate text-sm font-semibold text-slate-900">{activeWorkspace.companyName}</p>
      </div>
    ) : null
  }

  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-medium text-slate-500">{label}</span>
      <select
        value={activeWorkspace?.tenantSlug ?? ''}
        onChange={(event) => onSelect(event.target.value)}
        disabled={disabled}
        className="block w-full max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 disabled:cursor-not-allowed disabled:bg-slate-100"
      >
        {workspaces.map((workspace) => (
          <option key={workspace.tenantId} value={workspace.tenantSlug}>
            {workspace.companyName}
          </option>
        ))}
      </select>
    </label>
  )
}
