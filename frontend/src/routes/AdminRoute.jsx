import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export function AdminRoute() {
  const { isAuthenticated, isAdmin } = useAuth()

  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (!isAdmin) return <Navigate to="/403" replace />
  return <Outlet />
}
