import { type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'
import { selectIsAuthenticated } from '@/store/auth.slice'

interface AuthRouteProps {
  children: ReactNode
  /** Where to redirect when already authenticated. Defaults to home. */
  redirectTo?: string
}

/**
 * Wraps login/register and other auth routes. If the user is already
 * authenticated (token and tenant in Redux), redirects to the app so they
 * cannot access login/register again. Reactive to auth state.
 */
export function AuthRoute({ children, redirectTo = '/' }: AuthRouteProps) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  return <>{children}</>
}
