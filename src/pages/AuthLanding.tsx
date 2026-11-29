import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Home from './Home'

export default function AuthLanding() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const fragment = new URLSearchParams(location.hash.replace(/^#/, ''))
    const authType = fragment.get('type')
    const hasAuthTokens = fragment.has('access_token') || fragment.has('error_code')

    if ((authType === 'invite' || authType === 'recovery' || authType === 'signup') && hasAuthTokens) {
      navigate({
        pathname: '/auth/complete',
        search: location.search,
        hash: location.hash,
      }, { replace: true })
    }
  }, [location.hash, location.search, navigate])

  return <Home />
}
