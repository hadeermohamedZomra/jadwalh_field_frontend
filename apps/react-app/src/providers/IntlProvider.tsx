import { IntlProvider, useIntl } from 'react-intl'
import type { ReactNode } from 'react'
import { useLayoutEffect } from 'react'
import { SelectNoRecordsContext } from '@jadwalh-field/ui'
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
  const storedLocale = typeof window !== 'undefined' ? localStorage.getItem('lang') : null
  const locale = propLocale || storedLocale || defaultLocale
  const localeMessages = messages[locale as keyof typeof messages] || messages.en
  const isRTL = locale === 'ar'

  // Sync dayjs locale with app locale and set document direction
  useLayoutEffect(() => {
    setDayjsLocale(locale as 'en' | 'ar')
    // Set HTML and body dir attribute for RTL support
    if (typeof document !== 'undefined') {
      const dir = isRTL ? 'rtl' : 'ltr'
      document.documentElement.dir = dir
      document.documentElement.lang = locale
      document.body.dir = dir
      localStorage.setItem('lang', locale)
      // Also set on root element
      const root = document.getElementById('root')
      if (root) {
        root.dir = dir
      }
    }
  }, [locale, isRTL])

  return (
    <IntlProvider locale={locale} messages={localeMessages} defaultLocale={defaultLocale}>
      <SelectNoRecordsProvider>
        <div dir={isRTL ? 'rtl' : 'ltr'}>
          {children}
        </div>
      </SelectNoRecordsProvider>
    </IntlProvider>
  )
}

/** Provides localized "no records" message for select dropdowns (works in all builds including production). */
function SelectNoRecordsProvider({ children }: { children: ReactNode }) {
  const { formatMessage } = useIntl()
  const noRecordsMessage = formatMessage({ id: 'common.noRecords', defaultMessage: 'No records found' })
  return (
    <SelectNoRecordsContext.Provider value={noRecordsMessage}>
      {children}
    </SelectNoRecordsContext.Provider>
  )
}

// Export messages for use in other parts of the app
export { messages, defaultLocale }
