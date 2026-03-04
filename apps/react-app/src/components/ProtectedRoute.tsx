import { type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAppSelector } from '@/store/hooks'
import { selectIsAuthenticated } from '@/store/auth.slice'
import { getRegistration, getRegistrationStepRoute } from '@/store/registration.slice'

interface ProtectedRouteProps {
  children: ReactNode
}

/**
 * Wraps dashboard/settings routes. If the user is not authenticated (no token
 * or tenant in Redux), redirects to /login. If the user is authenticated but
 * has incomplete registration progress (e.g. closed tab after OTP), redirects
 * to the step they left on so they cannot access the app until registration
 * is complete.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const registration = useAppSelector(getRegistration)

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (registration.isComplete && registration.provisioningPending) {
    return <Navigate to="/register/referral?showLoaderPage=true" replace />
  }

  if (!registration.isComplete && typeof registration.currentStep === 'number') {
    const stepRoute = getRegistrationStepRoute(registration.currentStep)
    if (stepRoute) {
      return <Navigate to={stepRoute} replace />
    }
  }

  return <>{children}</>
}
