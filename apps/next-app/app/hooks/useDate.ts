'use client'

import { useMemo } from 'react'
import { useLocale } from 'next-intl'
import { setDayjsLocale } from '../../lib/date'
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
} from '../../lib/date'
import type { Dayjs } from 'dayjs'

/**
 * Custom hook for date operations with locale support
 */
export function useDate() {
  const locale = useLocale() as 'en' | 'ar'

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
