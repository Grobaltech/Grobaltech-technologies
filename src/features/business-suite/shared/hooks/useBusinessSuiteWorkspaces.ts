import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getMyBusinessSuiteTenants } from '../services/businessSuiteTenantService'
import type { BusinessSuiteTenantContext } from '../types/businessSuite'

export interface UseBusinessSuiteWorkspacesResult {
  workspaces: BusinessSuiteTenantContext[]
  activeWorkspace: BusinessSuiteTenantContext | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  selectWorkspace: (tenantSlug: string) => boolean
}

/**
 * Loads the signed-in owner's active Business Suite workspaces and manages
 * the currently selected workspace for the consuming component.
 *
 * Selection is intentionally limited to the workspaces returned by the
 * tenant service. This is a UI guard only; database RLS remains authoritative.
 */
export function useBusinessSuiteWorkspaces(): UseBusinessSuiteWorkspacesResult {
  const [workspaces, setWorkspaces] = useState<BusinessSuiteTenantContext[]>([])
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const mountedRef = useRef(false)
  const requestIdRef = useRef(0)

  const refresh = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current

    if (mountedRef.current) {
      setLoading(true)
      setError(null)
    }

    try {
      const nextWorkspaces = await getMyBusinessSuiteTenants()

      if (!mountedRef.current || requestId !== requestIdRef.current) return

      setWorkspaces(nextWorkspaces)
      setSelectedSlug((currentSlug) => {
        if (currentSlug && nextWorkspaces.some((workspace) => workspace.tenantSlug === currentSlug)) {
          return currentSlug
        }

        return nextWorkspaces[0]?.tenantSlug ?? null
      })
    } catch (caughtError) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return

      setWorkspaces([])
      setSelectedSlug(null)
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Something went wrong while loading your Business Suite workspaces.',
      )
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [])

  const selectWorkspace = useCallback(
    (tenantSlug: string): boolean => {
      const normalizedSlug = tenantSlug.trim().toLowerCase()
      const exists = workspaces.some((workspace) => workspace.tenantSlug === normalizedSlug)

      if (!exists) return false

      setSelectedSlug(normalizedSlug)
      return true
    },
    [workspaces],
  )

  const activeWorkspace = useMemo(
    () => workspaces.find((workspace) => workspace.tenantSlug === selectedSlug) ?? null,
    [workspaces, selectedSlug],
  )

  useEffect(() => {
    mountedRef.current = true
    void refresh()

    return () => {
      mountedRef.current = false
      requestIdRef.current += 1
    }
  }, [refresh])

  return {
    workspaces,
    activeWorkspace,
    loading,
    error,
    refresh,
    selectWorkspace,
  }
}

export default useBusinessSuiteWorkspaces
