import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useHasPermission } from '@/hooks/usePermission'

interface RequirePermissionProps {
  permission: string
  children: ReactNode
  fallbackTo?: string
}

/**
 * Renders children only when the user has the given permission.
 * Otherwise redirects to fallbackTo (default "/").
 */
export function RequirePermission({
  permission,
  children,
  fallbackTo = '/',
}: RequirePermissionProps) {
  const hasPermission = useHasPermission(permission)

  if (!hasPermission) {
    return <Navigate to={fallbackTo} replace />
  }

  return <>{children}</>
}
