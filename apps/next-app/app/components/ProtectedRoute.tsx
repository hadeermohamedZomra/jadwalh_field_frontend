'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useSelector } from 'react-redux'
import { selectAuthTenant, selectIsAuthenticated } from '../store/auth.slice'
import { tenantPath } from '../utils/tenant-routes'

interface ProtectedRouteProps {
  tenant: string
  children: ReactNode
}

export function ProtectedRoute({ tenant, children }: ProtectedRouteProps) {
  const router = useRouter()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const authTenant = useSelector(selectAuthTenant)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated && (!isAuthenticated || authTenant !== tenant)) {
      router.replace(tenantPath(tenant, '/clienthub/login'))
    }
  }, [hydrated, isAuthenticated, authTenant, tenant, router])

  if (!hydrated || !isAuthenticated || authTenant !== tenant) {
    return null
  }

  return <>{children}</>
}
