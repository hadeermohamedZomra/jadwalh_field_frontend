'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useSelector } from 'react-redux'
import { selectAuthTenant, selectIsAuthenticated } from '../store/auth.slice'
import { tenantPath } from '../utils/tenant-routes'

interface AuthRouteProps {
  tenant: string
  children: ReactNode
}

export function AuthRoute({ tenant, children }: AuthRouteProps) {
  const router = useRouter()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const authTenant = useSelector(selectAuthTenant)

  useEffect(() => {
    if (isAuthenticated && authTenant === tenant) {
      router.replace(tenantPath(tenant, '/clienthub/requests'))
    }
  }, [isAuthenticated, authTenant, tenant, router])

  if (isAuthenticated && authTenant === tenant) {
    return null
  }

  return <>{children}</>
}
