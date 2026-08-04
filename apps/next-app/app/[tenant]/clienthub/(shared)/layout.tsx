'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { useSelector } from 'react-redux'
import { AppShell } from '@/app/components/AppShell'
import { ClientHubProfileLoader } from '@/app/components/ClientHubProfileLoader'
import { useLang } from '@/app/contexts/LangContext'
import {
  selectAuthTenant,
  selectIsAuthenticated,
} from '@/app/store/auth.slice'
import { isClientHubPreview } from '@/app/utils/client-hub-preview'

export default function ClientHubSharedLayout({
  children,
}: {
  children: ReactNode
}) {
  const params = useParams()
  const tenant = params.tenant as string
  const searchParams = useSearchParams()
  const { isRTL } = useLang()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const authTenant = useSelector(selectAuthTenant)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
  }, [])

  const isPreview = isClientHubPreview(searchParams)

  const showAppShell =
    !isPreview && hydrated && isAuthenticated && authTenant === tenant

  if (!hydrated) {
    return null
  }

  if (showAppShell) {
    return (
      <>
        <ClientHubProfileLoader />
        <AppShell>{children}</AppShell>
      </>
    )
  }

  return (
    <div
      className="flex h-screen max-h-screen min-h-0 w-full flex-col overflow-hidden bg-[#EEEEEE]"
      dir={isRTL ? 'rtl' : 'ltr'}
      style={{
        height: 'var(--app-viewport-height, 100vh)',
        maxHeight: 'var(--app-viewport-height, 100vh)',
      }}
    >
      <main
        data-route-scroll-container
        className="flex min-h-0 flex-1 flex-col items-stretch overflow-y-auto overflow-x-hidden overscroll-y-contain bg-[#EEEEEE] thin-scrollbar"
      >
        {children}
      </main>
    </div>
  )
}
