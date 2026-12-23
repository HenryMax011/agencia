import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/data/auth'

export function RequireAuth() {
  const { cloudEnabled, loading, session } = useAuth()
  const location = useLocation()

  if (!cloudEnabled) return <Outlet />

  if (loading) {
    return (
      <div className="auth-screen">
        <p className="text-sm text-muted">Carregando sessão…</p>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
