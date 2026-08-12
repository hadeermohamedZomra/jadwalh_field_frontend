'use client'

import { type ReactNode, useMemo } from 'react'
import { IntlProvider } from 'react-intl'
import { useLang } from '@/app/contexts/LangContext'
import en from '../../messages/public-form-en.json'
import ar from '../../messages/public-form-ar.json'

const messagesByLocale = { en, ar } as const

export function PublicFormIntlProvider({ children }: { children: ReactNode }) {
  const { lang } = useLang()
  const locale = lang === 'en' ? 'en' : 'ar'
  const messages = useMemo(
    () => messagesByLocale[locale] as Record<string, string>,
    [locale],
  )

  return (
    <IntlProvider locale={locale} messages={messages} defaultLocale="ar">
      {children}
    </IntlProvider>
  )
}
