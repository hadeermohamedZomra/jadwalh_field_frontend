'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useDispatch } from 'react-redux'
import { clearAuth } from '../store/auth.slice'
import { clearProfile } from '../store/profile.slice'
import { clientAuthService } from '../services/client-auth-service'
import { tenantPath } from '../utils/tenant-routes'
import { CLIENT_HUB_EMAIL_KEY } from '../utils/tenant-routes'

export function useClientLogout(tenant: string) {
  const router = useRouter()
  const dispatch = useDispatch()

  return useCallback(() => {
    clientAuthService.logout()
    dispatch(clearAuth())
    dispatch(clearProfile())
    
    router.replace(tenantPath(tenant, '/clienthub/login'))
  }, [dispatch, router, tenant])
}
