import { useCallback, useState } from 'react'

/** Shared async-action state for feature modules; callers retain control of their domain logic. */
export function useLendingAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const run = useCallback(async (action: () => Promise<void>, successMessage?: string) => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await action()
      if (successMessage) setMessage(successMessage)
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The operation could not be completed.')
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  return { busy, error, message, setError, setMessage, run }
}
