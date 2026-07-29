'use client'

import { type ReactNode } from 'react'
import { useParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { DropdownMenu } from '@jadwalh-field/ui'
import { useTranslation } from 'react-i18next'
import { useLang } from '@/app/contexts/LangContext'
import { AuthRoute } from '@/app/components/AuthRoute'
import { useClientHubTenant } from '@/app/services/tenant-service'

interface ClientHubAuthLayoutProps {
  children: ReactNode
}

export function ClientHubAuthLayout({ children }: ClientHubAuthLayoutProps) {
  const params = useParams()
  const tenant = params.tenant as string
  const { lang, setLang, isRTL } = useLang()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { data: tenantInfo } = useClientHubTenant(tenant)
  const tenantName = tenantInfo?.name?.trim() ?? ''

  const currentLabel = lang === 'en' ? 'English' : 'العربية'

  const switchLang = (newLang: 'en' | 'ar', close: () => void) => {
    setLang(newLang)
    queryClient.invalidateQueries()
    close()
  }

  return (
    <AuthRoute tenant={tenant}>
      <div
        className="relative flex min-h-screen flex-col bg-[#f4f4f4] px-4 py-6 md:px-8"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <header className="flex items-start justify-between gap-4">
          <h1 className="text-lg font-bold text-[#1B4332] md:text-xl">
            {tenantName || '\u00A0'}
          </h1>

          <DropdownMenu
            className="border border-[#d1d5db] shadow-md"
            isRTL={isRTL}
            matchTriggerWidth
            trigger={
              <button
                type="button"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded border border-[#d1d5db] bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-[#f9fafb]"
                aria-label={currentLabel}
              >
                <span>{currentLabel}</span>
                <svg
                  className="h-4 w-4 shrink-0 text-gray-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
            }
          >
            {(close) => (
              <div className="py-1">
                <button
                  type="button"
                  onClick={() => switchLang('en', close)}
                  className={`w-full cursor-pointer px-3 py-2.5 text-sm text-[#111827] hover:bg-gray-100 ${
                    isRTL ? 'text-right' : 'text-left'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => switchLang('ar', close)}
                  className={`w-full cursor-pointer px-3 py-2.5 text-sm text-[#111827] hover:bg-gray-100 ${
                    isRTL ? 'text-right' : 'text-left'
                  }`}
                >
                  العربية
                </button>
              </div>
            )}
          </DropdownMenu>
        </header>

        <main className="flex flex-1 items-center justify-center py-8">
          <div
            data-auth-form
            className="w-full max-w-[520px] rounded-lg border border-[#e5e7eb] bg-white p-6 shadow-sm md:p-8"
          >
            {children}
          </div>
        </main>

        <footer className="pt-4 text-end text-xs text-gray-500">
          {t('auth.poweredBy')}
          <span className="ms-1.5 font-semibold text-gray-700">Taskerz</span>
        </footer>
      </div>
    </AuthRoute>
  )
}
