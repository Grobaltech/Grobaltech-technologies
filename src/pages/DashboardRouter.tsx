import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { resolveDashboardDestination } from '../lib/dashboard-routing'

export default function DashboardRouter() {
  const [destination, setDestination] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function routeUser() {
      const { data, error: authError } = await supabase.auth.getUser()
      if (authError || !data.user) {
        if (active) setDestination('/schools/login')
        return
      }
      try {
        const target = await resolveDashboardDestination(data.user.id)
        if (active) setDestination(target.path)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to verify your account profile.')
      }
    }
    void routeUser()
    return () => { active = false }
  }, [])

  if (error) return <main className="min-h-screen grid place-items-center bg-slate-50 p-6"><p role="alert" className="max-w-lg rounded-2xl bg-red-50 p-5 text-sm text-red-700">{error}</p></main>
  if (!destination) return <main className="min-h-screen grid place-items-center bg-slate-50 text-slate-500">Checking your account profile…</main>
  return <Navigate to={destination} replace />
}
