'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { LocaleSwitcher } from './LocaleSwitcher'

export default function Navigation() {
  const t = useTranslations()

  return (
    <nav className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black">
      <div className="max-w-3xl mx-auto px-16 py-4 flex gap-4 items-center justify-between">
        <div className="flex gap-4">
          <Link
            href="/"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
          >
            {t('nav.home')}
          </Link>
          <Link
            href="/about"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
          >
            {t('nav.about')}
          </Link>
          <Link
            href="/contact"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
          >
            {t('nav.contact')}
          </Link>
        </div>
        <LocaleSwitcher />
      </div>
    </nav>
  )
}
