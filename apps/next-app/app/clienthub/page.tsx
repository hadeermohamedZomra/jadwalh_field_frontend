'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAuthToken } from '@jadwalh-field/utils'

export default function ClientHubHome() {
  const router = useRouter()
  const [allowed, setAllowed] = useState<boolean | null>(null)

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      router.replace('/login')
      return
    }
    setAllowed(true)
  }, [router])

  useEffect(() => {
    if (allowed) {
      router.replace('/clienthub/requests')
    }
  }, [allowed, router])

  if (allowed === null) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">Loading…</p>
      </div>
    )
  }

  return null
}