'use client'

import { useParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { AppShell } from '@/app/components/AppShell'
import { ClientHubProfileLoader } from '@/app/components/ClientHubProfileLoader'
import { ProtectedRoute } from '@/app/components/ProtectedRoute'
import { useGetEnums } from '@/app/services'

export default function ClientHubLayout({ children }: { children: ReactNode }) {
  const params = useParams()
  const tenant = params.tenant as string
  useGetEnums()


  return (
    <ProtectedRoute tenant={tenant}>
      <ClientHubProfileLoader />
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  )
}
