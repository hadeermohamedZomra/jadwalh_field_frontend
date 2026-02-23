import { type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'
import { selectIsAuthenticated } from '@/store/auth.slice'

interface AuthRouteProps {
  children: ReactNode
  /** Where to redirect when already authenticated. Defaults to home. */
  redirectTo?: string
}

/**
 * Wraps login/register and other auth routes. If the user is already
 * authenticated, redirects to the app — except when they are in the
 * registration flow (/register/*), so they can complete OTP and subsequent
 * steps without being sent to the dashboard. Reactive to auth state.
 */
export function AuthRoute({ children, redirectTo = '/' }: AuthRouteProps) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const { pathname } = useLocation()

  const isRegistrationFlow = pathname.startsWith('/register')
  if (isAuthenticated && !isRegistrationFlow) {
    return <Navigate to={redirectTo} replace />
  }

  return <>{children}</>
}
