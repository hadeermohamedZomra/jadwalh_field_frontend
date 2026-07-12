'use client'

import { type ReactNode, useEffect, useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import i18n from '../../lib/i18n'
import { useLang } from '../contexts/LangContext'

export function I18nProvider({ children }: { children: ReactNode }) {
  const { lang } = useLang()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (i18n.language !== lang) {
      i18n.changeLanguage(lang)
    }
    setReady(true)
  }, [lang])

  if (!ready) return null

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
}
