'use client'

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { tenantPath } from '@/app/utils/tenant-routes'

export default function ClientHubHome() {
  const router = useRouter()
  const params = useParams()
  const tenant = params.tenant as string

  useEffect(() => {
    router.replace(tenantPath(tenant, '/clienthub/requests'))
  }, [router, tenant])

  return null
}
