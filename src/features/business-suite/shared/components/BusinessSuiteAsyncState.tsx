import type { ReactNode } from 'react'
import { AlertCircle, LoaderCircle, RefreshCw } from 'lucide-react'

export interface BusinessSuiteAsyncStateProps {
  loading?: boolean
  error?: string | null
  empty?: boolean
  emptyTitle?: string
  emptyDescription?: string
  loadingLabel?: string
  onRetry?: () => void
  children?: ReactNode
}

export default function BusinessSuiteAsyncState({
  loading = false,
  error = null,
  empty = false,
  emptyTitle = 'No workspace available',
  emptyDescription = 'An active Business Suite workspace will appear here after approval.',
  loadingLabel = 'Loading your workspace…',
  onRetry,
  children,
}: BusinessSuiteAsyncStateProps) {
  if (loading) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <LoaderCircle className="h-7 w-7 animate-spin text-primary-600" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-600">{loadingLabel}</p>
      </div>
    )
  }

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-rose-900">We could not load this workspace</h2>
            <p className="mt-1 text-sm leading-6 text-rose-800">{error}</p>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-rose-800 ring-1 ring-inset ring-rose-200 transition hover:bg-rose-100"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
              </button>
            ) : null}
          </div>
        </div>
      </div>
    )
  }

  if (empty) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-900">{emptyTitle}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{emptyDescription}</p>
      </div>
    )
  }

  return <>{children}</>
}
