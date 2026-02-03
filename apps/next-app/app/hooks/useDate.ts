'use client'

import { useLocale } from 'next-intl'
import { useDate as useDateBase } from '@jadwalh-field/hooks'

/**
 * Custom hook for date operations with Next.js locale support
 */
export function useDate() {
  const locale = useLocale() as 'en' | 'ar'
  return useDateBase({ locale })
}
