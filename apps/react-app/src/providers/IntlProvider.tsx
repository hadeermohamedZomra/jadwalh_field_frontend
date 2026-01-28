import { IntlProvider } from 'react-intl'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import enMessages from '../messages/en.json'
import arMessages from '../messages/ar.json'
import { setDayjsLocale } from '../utils/date'

// Default locale
const defaultLocale = 'en'

// Messages for different locales
const messages = {
  en: enMessages,
  ar: arMessages,
}

interface AppIntlProviderProps {
  children: ReactNode
  locale?: string
}

export function AppIntlProvider({ children, locale: propLocale }: AppIntlProviderProps) {
  // Get locale from localStorage or use prop or default
  const storedLocale = typeof window !== 'undefined' ? localStorage.getItem('locale') : null
  const locale = propLocale || storedLocale || defaultLocale
  const localeMessages = messages[locale as keyof typeof messages] || messages.en

  // Sync dayjs locale with app locale
  useEffect(() => {
    setDayjsLocale(locale as 'en' | 'ar')
  }, [locale])

  return (
    <IntlProvider locale={locale} messages={localeMessages} defaultLocale={defaultLocale}>
      {children}
    </IntlProvider>
  )
}

// Export messages for use in other parts of the app
export { messages, defaultLocale }
