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

  useEffect(() => {
    if (allowed) {
      router.replace(`/${locale}/requests`)
    }
  }, [allowed, locale, router])

  if (allowed === null) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <p className="text-gray-500">{t('app.welcome')}…</p>
      </div>
    )
  }

  return null
}
