import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Music2 } from 'lucide-react'
import useAuthStore from '../store/authStore'
import { getCurrentUser } from '../api/auth'

// Handles the OAuth callback redirect — backend sends token in URL hash or query
export default function OAuthCallback() {
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    const token = params.get('token') || new URLSearchParams(window.location.search).get('token')

    if (!token) {
      navigate('/login?error=oauth_failed')
      return
    }

    // Store token immediately so Axios interceptor can use it
    localStorage.setItem('resonate_token', token)

    getCurrentUser()
      .then((res) => {
        setAuth(res.data, token)
        navigate('/onboarding', { replace: true })
      })
      .catch(() => {
        navigate('/login?error=oauth_failed')
      })
  }, [])

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center">
      <div className="text-center">
        <Music2 size={40} className="text-violet-400 mx-auto mb-4 animate-pulse" />
        <p className="text-slate-400">Connecting your account…</p>
      </div>
    </div>
  )
}
