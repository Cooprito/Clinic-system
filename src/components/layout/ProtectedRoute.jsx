import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PROFILE_STATUS } from '../../context/AuthContext'
import { useAuth } from '../../hooks/useAuth'
import { FullPageLoader } from '../ui/Spinner'

export function ProtectedRoute() {
  const { user, member, authLoading, profileStatus } = useAuth()
  const location = useLocation()

  if (authLoading) return <FullPageLoader />

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (profileStatus === PROFILE_STATUS.loading || profileStatus === PROFILE_STATUS.idle) {
    return <FullPageLoader />
  }

  if (!member || profileStatus === PROFILE_STATUS.missing) {
    return <Navigate to="/no-access" replace />
  }

  return <Outlet />
}

export function AdminRoute() {
  const { isAdmin, authLoading } = useAuth()

  if (authLoading) return <FullPageLoader />
  if (!isAdmin) return <Navigate to="/" replace />

  return <Outlet />
}
