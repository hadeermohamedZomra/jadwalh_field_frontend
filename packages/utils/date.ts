import dayjs, { Dayjs } from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import duration from 'dayjs/plugin/duration'
import isBetween from 'dayjs/plugin/isBetween'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import updateLocale from 'dayjs/plugin/updateLocale'
import 'dayjs/locale/en'
import 'dayjs/locale/ar'

// Extend dayjs with plugins
dayjs.extend(relativeTime)
dayjs.extend(duration)
dayjs.extend(isBetween)
dayjs.extend(isSameOrBefore)
dayjs.extend(isSameOrAfter)
dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(updateLocale)

// Keep Latin (Western) digits in Arabic dates: dayjs' `ar` locale converts
// 0-9 to ٠-٩ via `postformat`. Override it so numerals stay English while
// month/day names remain localized. (Comma is still localized to `،`.)
dayjs.updateLocale('ar', {
  postformat: (str: string) => str.replace(/,/g, '،'),
})

// Set default locale
dayjs.locale('en')

/**
 * Set dayjs locale
 */
export function setDayjsLocale(locale: 'en' | 'ar') {
  dayjs.locale(locale)
}

/**
 * Format date with custom format
 */
export function formatDate(
  date: string | Date | Dayjs | null | undefined,
  format: string = 'YYYY-MM-DD'
): string {
  if (!date) return ''
  return dayjs(date).format(format)
}

/**
 * Format date as relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(
  date: string | Date | Dayjs | null | undefined
): string {
  if (!date) return ''
  return dayjs(date).fromNow()
}

/**
 * Format date as human-readable (e.g., "Jan 15, 2024")
 */
export function formatHumanDate(
  date: string | Date | Dayjs | null | undefined
): string {
  if (!date) return ''
  return dayjs(date).format('MMM D, YYYY')
}

/**
 * Format date and time
 */
export function formatDateTime(
  date: string | Date | Dayjs | null | undefined,
  format: string = 'YYYY-MM-DD HH:mm:ss'
): string {
  if (!date) return ''
  return dayjs(date).format(format)
}

/**
 * Check if date is today
 */
export function isToday(date: string | Date | Dayjs | null | undefined): boolean {
  if (!date) return false
  return dayjs(date).isSame(dayjs(), 'day')
}

/**
 * Check if date is in the past
 */
export function isPast(date: string | Date | Dayjs | null | undefined): boolean {
  if (!date) return false
  return dayjs(date).isBefore(dayjs())
}

/**
 * Check if date is in the future
 */
export function isFuture(date: string | Date | Dayjs | null | undefined): boolean {
  if (!date) return false
  return dayjs(date).isAfter(dayjs())
}

/**
 * Get start of day
 */
export function startOfDay(date?: string | Date | Dayjs): Dayjs {
  return dayjs(date).startOf('day')
}

/**
 * Get end of day
 */
export function endOfDay(date?: string | Date | Dayjs): Dayjs {
  return dayjs(date).endOf('day')
}

/**
 * Add time to date
 */
export function addTime(
  date: string | Date | Dayjs,
  amount: number,
  unit: 'day' | 'week' | 'month' | 'year' | 'hour' | 'minute' | 'second'
): Dayjs {
  return dayjs(date).add(amount, unit)
}

/**
 * Subtract time from date
 */
export function subtractTime(
  date: string | Date | Dayjs,
  amount: number,
  unit: 'day' | 'week' | 'month' | 'year' | 'hour' | 'minute' | 'second'
): Dayjs {
  return dayjs(date).subtract(amount, unit)
}

/**
 * Get difference between two dates
 */
export function getDifference(
  date1: string | Date | Dayjs,
  date2: string | Date | Dayjs,
  unit: 'day' | 'week' | 'month' | 'year' | 'hour' | 'minute' | 'second' = 'day'
): number {
  return dayjs(date1).diff(dayjs(date2), unit)
}

/**
 * Check if date is between two dates
 */
export function isDateBetween(
  date: string | Date | Dayjs,
  start: string | Date | Dayjs,
  end: string | Date | Dayjs
): boolean {
  return dayjs(date).isBetween(start, end, null, '[]')
}

/**
 * Get current date/time
 */
export function now(): Dayjs {
  return dayjs()
}

/**
 * Parse date string
 */
export function parseDate(date: string | Date | Dayjs): Dayjs {
  return dayjs(date)
}

// Export dayjs for advanced usage
export { dayjs, type Dayjs }
