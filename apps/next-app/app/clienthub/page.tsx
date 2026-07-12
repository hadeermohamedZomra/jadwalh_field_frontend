'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { getAuthToken } from '@jadwalh-field/utils'

export default function ClientHubHome() {
  const router = useRouter()

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      router.replace('/clienthub/requests')
      return
    }
    router.replace('/clienthub/requests')
  }, [router])

  return null
}