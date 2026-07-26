'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useParams } from 'next/navigation'
import { useSelector } from 'react-redux'
import { AppShell } from '@/app/components/AppShell'
import { ClientHubProfileLoader } from '@/app/components/ClientHubProfileLoader'
import { useLang } from '@/app/contexts/LangContext'
import {
  selectAuthTenant,
  selectIsAuthenticated,
} from '@/app/store/auth.slice'

export default function ClientHubSharedLayout({
  children,
}: {
  children: ReactNode
}) {
  const params = useParams()
  const tenant = params.tenant as string
  const { isRTL } = useLang()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const authTenant = useSelector(selectAuthTenant)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setHydrated(true)
  }, [])

  const showAppShell =
    hydrated && isAuthenticated && authTenant === tenant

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
      className="flex min-h-screen w-full flex-col overflow-x-hidden bg-[#EEEEEE]"
      dir={isRTL ? 'rtl' : 'ltr'}
      style={{
        minHeight: 'var(--app-viewport-height, 100vh)',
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
