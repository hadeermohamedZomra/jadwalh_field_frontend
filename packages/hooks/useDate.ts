import { useMemo } from 'react'
import type { Dayjs } from 'dayjs'
import {
  setDayjsLocale,
  formatDate,
  formatRelativeTime,
  formatHumanDate,
  formatDateTime,
  isToday,
  isPast,
  isFuture,
  now,
  parseDate,
} from '@jadwalh-field/utils'

export interface UseDateOptions {
  locale: 'en' | 'ar'
}

/**
 * Custom hook for date operations with locale support
 * Works with both next-intl and react-intl
 */
export function useDate(options: UseDateOptions) {
  const { locale } = options

  // Set dayjs locale based on current app locale
  useMemo(() => {
    setDayjsLocale(locale)
  }, [locale])

  return {
    formatDate,
    formatRelativeTime,
    formatHumanDate,
    formatDateTime,
    isToday,
    isPast,
    isFuture,
    now,
    parseDate,
    locale,
  }
}

/**
 * Hook for formatting a specific date
 */
export function useFormattedDate(
  date: string | Date | Dayjs | null | undefined,
  format?: string,
  locale: 'en' | 'ar' = 'en'
) {
  const { formatDate: formatFn } = useDate({ locale })
  return useMemo(() => formatFn(date, format), [date, format, locale])
}
