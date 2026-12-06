import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { resolveDashboardDestination } from '../lib/dashboard-routing'

export default function AuthComplete() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [returnTo, setReturnTo] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    const subscription = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive || !session) return
      setEmail(session.user.email ?? '')
      setReady(true)
    }).data.subscription

    const completeAuthLink = async () => {
      const url = new URL(window.location.href)
      const params = url.searchParams
      const requestedNext = params.get('next')
      if (requestedNext === '/my-account') setReturnTo('/my-account')
      const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
      const authError = params.get('error_description') || params.get('error') ||
        hash.get('error_description') || hash.get('error')
      if (authError) throw new Error(decodeURIComponent(authError.replace(/\+/g, ' ')))

      // Supabase may return a PKCE code in the query string.
      const code = params.get('code')
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
        if (exchangeError) throw exchangeError
      } else {
        // Support custom email templates that send token_hash directly to this route.
        const tokenHash = params.get('token_hash')
        const tokenType = params.get('type')
        if (tokenHash && tokenType) {
          const { error: verifyError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: tokenType as 'invite' | 'recovery' | 'signup' | 'email',
          })
          if (verifyError) throw verifyError
        } else {
          // Implicit-flow invite links return access_token and refresh_token in the URL hash.
          const accessToken = hash.get('access_token')
          const refreshToken = hash.get('refresh_token')
          if (accessToken && refreshToken) {
            const { error: setSessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            })
            if (setSessionError) throw setSessionError
          }
        }
      }

      const { data, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (!data.session) {
        throw new Error('This invitation link is invalid, expired, or has already been used. Ask a Grobaltech administrator to send a new invitation.')
      }

      if (!alive) return
      setEmail(data.session.user.email ?? '')
      setReady(true)
      // Remove one-time auth codes and tokens only after a session is established.
      window.history.replaceState({}, document.title, url.pathname)
    }

    void completeAuthLink().catch(err => {
      if (!alive) return
      setError(err instanceof Error ? err.message : 'Unable to verify this invitation link. Request a new invitation.')
      setReady(true)
    })

    return () => {
      alive = false
      subscription.unsubscribe()
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Choose a password with at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    if (sessionError || !sessionData.session) {
      setError('Your invitation session has expired. Request a new invitation.')
      setBusy(false)
      return
    }

    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      setError(updateError.message)
      setBusy(false)
      return
    }

    try {
      if (returnTo === '/my-account') {
        navigate('/my-account', { replace: true })
      } else if (sessionData.session.user.user_metadata?.social_publisher_workspace) {
        navigate('/social-publisher/workspace', { replace: true })
      } else {
        const destination = await resolveDashboardDestination(sessionData.session.user.id)
        navigate(destination.path, { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password saved, but your account profile could not be verified.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-[75vh] bg-slate-50 px-4 py-16">
      <section className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-100 text-primary-600">
          {ready ? <KeyRound size={27} /> : <ShieldCheck size={27} />}
        </div>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-primary-600">Grobaltech Technologies</p>
        <h1 className="mt-2 text-3xl font-extrabold text-dark-900">Set your password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {email ? `Welcome, ${email}. Create a secure password to activate your sign-in.` : 'Verifying your secure invitation link…'}
        </p>

        {!ready && <div className="mt-6 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-1/2 animate-pulse rounded-full bg-primary-500" /></div>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {ready && !error && (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              New password
              <input className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-100" type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={8} required autoComplete="new-password" />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Confirm password
              <input className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-100" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} minLength={8} required autoComplete="new-password" />
            </label>
            <button disabled={busy} className="w-full rounded-full bg-primary-600 px-5 py-3.5 font-bold text-white transition hover:bg-primary-700 disabled:opacity-60">
              {busy ? 'Saving password…' : 'Save password & continue'}
            </button>
          </form>
        )}
      </section>
    </main>
  )
}
