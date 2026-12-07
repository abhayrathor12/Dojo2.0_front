import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ROLE_HOME, useAuth } from '../context/AuthContext'
import { FullPageLoader } from './ui'

/** Guards a route tree: must be logged in, and (optionally) have one of `roles`. */
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/user-login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role]} replace />
  return <Outlet />
}

/** Sends a logged-in user from public pages (login/signup) to their dashboard. */
export function PublicOnlyRoute() {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />
  return <Outlet />
}

export function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  return <Navigate to={user ? ROLE_HOME[user.role] : '/user-login'} replace />
}
