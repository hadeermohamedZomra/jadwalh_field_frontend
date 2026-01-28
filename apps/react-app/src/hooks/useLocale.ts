import { useState, useCallback } from 'react'
import { useIntl } from 'react-intl'

/**
 * Custom hook for managing locale
 * Extends react-intl's useIntl with locale switching functionality
 */
export function useLocale() {
  const intl = useIntl()
  const [locale, setLocale] = useState(intl.locale)

  const changeLocale = useCallback((newLocale: string) => {
    setLocale(newLocale)
    // Store in localStorage for persistence
    localStorage.setItem('locale', newLocale)
    // Reload to apply new locale
    window.location.reload()
  }, [])

  return {
    locale,
    changeLocale,
    formatMessage: intl.formatMessage,
    formatDate: intl.formatDate,
    formatTime: intl.formatTime,
    formatNumber: intl.formatNumber,
  }
}
