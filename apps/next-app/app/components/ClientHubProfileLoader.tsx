'use client'

import { useClientHubProfile } from '@/app/services/profile-service'

export function ClientHubProfileLoader() {
  useClientHubProfile()
  return null
}
