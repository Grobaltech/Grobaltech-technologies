import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Home from './Home'

export default function AuthLanding() {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const fragment = new URLSearchParams(location.hash.replace(/^#/, ''))
    const query = new URLSearchParams(location.search)
    const authType = fragment.get('type') || query.get('type')
    const hasAuthPayload =
      fragment.has('access_token') ||
      fragment.has('error_code') ||
      query.has('code') ||
      query.has('token_hash') ||
      query.has('error_code')

    if (hasAuthPayload || ['invite', 'recovery', 'signup'].includes(authType || '')) {
      navigate({
        pathname: '/auth/complete',
        search: location.search,
        hash: location.hash,
      }, { replace: true })
    }
  }, [location.hash, location.search, navigate])

  return <Home />
}
