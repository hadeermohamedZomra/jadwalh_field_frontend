'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getAuthTokenFromStorage, getAuthTenant } from './utils/cookie-helper'
import { tenantPath } from './utils/tenant-routes'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    const token = getAuthTokenFromStorage()
    const tenant = getAuthTenant()

    if (token && tenant) {
      router.replace(tenantPath(tenant, '/clienthub/requests'))
      return
    }

    router.replace('/unauthorized')
  }, [router])

  return null
}
