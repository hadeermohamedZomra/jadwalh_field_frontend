'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useDispatch } from 'react-redux'
import { clearAuth } from '../store/auth.slice'
import { clearProfile } from '../store/profile.slice'
import { clientAuthService } from '../services/client-auth-service'
import { tenantPath } from '../utils/tenant-routes'
import { CLIENT_HUB_EMAIL_KEY } from '../utils/tenant-routes'
import { useAppQueryClient } from '../providers/QueryProvider'

export function useClientLogout(tenant: string) {
  const router = useRouter()
  const dispatch = useDispatch()
  const queryClient = useAppQueryClient()

  return useCallback(() => {
    clientAuthService.logout()
    dispatch(clearAuth())
    dispatch(clearProfile())
    queryClient?.clear()

    router.replace(tenantPath(tenant, '/clienthub/login'))
  }, [dispatch, router, tenant, queryClient])
}
