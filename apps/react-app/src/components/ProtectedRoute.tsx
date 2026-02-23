import { type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'
import { selectIsAuthenticated } from '@/store/auth.slice'

interface ProtectedRouteProps {
  children: ReactNode
}

/**
 * Wraps dashboard/settings routes. If the user is not authenticated (no token
 * or tenant in Redux), redirects to /login. Reactive to auth state (e.g.
 * 401 clears Redux and triggers redirect).
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
