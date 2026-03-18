'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useTranslations, useLocale } from 'next-intl'
import { LocaleSwitcher } from './LocaleSwitcher'
import { useLogout } from '@/app/services/auth-service'
import { getAuthToken } from '@jadwalh-field/utils'

export default function Navigation() {
  const t = useTranslations()
  const locale = useLocale()
  const logout = useLogout(`/${locale}/login`)
  const [hasToken, setHasToken] = useState(false)
  useEffect(() => {
    setHasToken(!!getAuthToken())
  }, [])

  return (
    <nav className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black">
      <div className="max-w-3xl mx-auto px-16 py-4 flex gap-4 items-center justify-between">
        <div className="flex gap-4">
          <Link
            href="/"
            className="text-black hover:text-gray-700 dark:text-white dark:hover:text-gray-200 font-medium"
          >
            {t('nav.home')}
          </Link>
          <Link
            href="/about"
            className="text-black hover:text-gray-700 dark:text-white dark:hover:text-gray-200 font-medium"
          >
            {t('nav.about')}
          </Link>
          <Link
            href="/contact"
            className="text-black hover:text-gray-700 dark:text-white dark:hover:text-gray-200 font-medium"
          >
            {t('nav.contact')}
          </Link>
          {hasToken ? (
            <button
              type="button"
              onClick={() => logout.mutate()}
              className="text-black hover:text-gray-700 dark:text-white dark:hover:text-gray-200 font-medium"
            >
              {t('auth.logout')}
            </button>
          ) : (
            <Link
              href={`/${locale}/login`}
              className="text-black hover:text-gray-700 dark:text-white dark:hover:text-gray-200 font-medium"
            >
              {t('auth.signIn')}
            </Link>
          )}
        </div>
        <LocaleSwitcher />
      </div>
    </nav>
  )
}
