import { useMemo } from 'react'
import { useIntl } from 'react-intl'
import { setDayjsLocale } from '../utils/date'
import {
  formatDate,
  formatRelativeTime,
  formatHumanDate,
  formatDateTime,
  isToday,
  isPast,
  isFuture,
  now,
  parseDate,
} from '../utils/date'
import type { Dayjs } from 'dayjs'

/**
 * Custom hook for date operations with locale support
 */
export function useDate() {
  const intl = useIntl()
  const locale = intl.locale as 'en' | 'ar'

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
  format?: string
) {
  const { formatDate: format } = useDate()
  return useMemo(() => format(date, format), [date, format])
}
