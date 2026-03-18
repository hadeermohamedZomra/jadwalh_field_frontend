'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { getAuthToken } from '@jadwalh-field/utils'

export default function HomePage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) || 'en'
  const t = useTranslations()
  const [allowed, setAllowed] = useState<boolean | null>(null)

  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      router.replace(`/${locale}/login`)
      return
    }
    setAllowed(true)
  }, [locale, router])

  if (allowed === null) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">{t('app.welcome')}…</p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold text-gray-900 mb-2">
        {t('nav.home')}
      </h1>
      <p className="text-gray-600">{t('app.welcome')}</p>
    </div>
  )
}
