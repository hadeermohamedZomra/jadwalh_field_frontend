'use client'

import { useTranslation } from 'react-i18next'

export function InvoicesAccessDeniedPage() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto w-full max-w-[720px] p-4 md:px-0 md:py-8">
      <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-20 text-center">
        <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-red-50">
          <svg
            className="size-8 text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
            />
          </svg>
        </div>
        <p className="text-base font-medium text-gray-900">
          {t('invoices.details.accessDenied')}
        </p>
      </div>
    </div>
  )
}
