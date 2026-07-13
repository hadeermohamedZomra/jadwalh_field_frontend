'use client'

import { useParams } from 'next/navigation'
import { tenantPath } from '../utils/tenant-routes'

export function useTenant() {
  const params = useParams()
  const tenant = (params?.tenant as string) ?? ''

  const path = (route: string) => tenantPath(tenant, route)

  return { tenant, path }
}
