import { type ReactNode, useEffect, useRef } from 'react'
import { Navigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { getAuthToken } from '@jadwalh-field/utils'
import { removeAuthToken, removeAuthTenant } from '@jadwalh-field/utils'
import { clearAuth } from '@/store/auth.slice'

interface ProtectedRouteProps {
  children: ReactNode
}

/**
 * Wraps dashboard/settings routes. If there is no token in localStorage,
 * clears token and tenant from storage and Redux, then redirects to /login.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const dispatch = useDispatch()
  const didLogout = useRef(false)

  useEffect(() => {
    const token = getAuthToken()
    if (!token && !didLogout.current) {
      didLogout.current = true
      removeAuthToken()
      removeAuthTenant()
      dispatch(clearAuth())
    }
  }, [dispatch])

  const token = getAuthToken()
  if (!token) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
