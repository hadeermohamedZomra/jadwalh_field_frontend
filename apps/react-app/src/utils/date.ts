import dayjs, { Dayjs } from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import duration from 'dayjs/plugin/duration'
import isBetween from 'dayjs/plugin/isBetween'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import updateLocale from 'dayjs/plugin/updateLocale'
import customParseFormat from 'dayjs/plugin/customParseFormat'
import 'dayjs/locale/en'
import 'dayjs/locale/ar'
import { getDisplayLocale } from '@jadwalh-field/utils'

// Extend dayjs with plugins
dayjs.extend(relativeTime)
dayjs.extend(duration)
dayjs.extend(isBetween)
dayjs.extend(isSameOrBefore)
dayjs.extend(isSameOrAfter)
dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(updateLocale)
dayjs.extend(customParseFormat)

// Keep Latin (Western) digits in Arabic dates: dayjs' `ar` locale converts
// 0-9 to ٠-٩ via `postformat`. Override it so numerals stay English while
// month/day names remain localized. (Comma is still localized to `،`.)
dayjs.updateLocale('ar', {
  postformat: (str: string) => str.replace(/,/g, '،'),
})

// Set default locale
dayjs.locale('en')

/**
 * Values returned by the API for `regional_settings.date_format` (company profile enums).
 * These strings are valid dayjs format tokens as-is.
 */
export const BACKEND_DATE_FORMAT_PATTERNS = [
  'DD MM YYYY',
  'DD/MM/YYYY',
  'YYYY-MM-DD',
  'MM/DD/YYYY',
] as const

export type BackendDateFormatPattern =
  (typeof BACKEND_DATE_FORMAT_PATTERNS)[number]

const backendDateFormatPatternSet = new Set<string>(
  BACKEND_DATE_FORMAT_PATTERNS,
)

/**
 * Set dayjs locale
 */
export function setDayjsLocale(locale: 'en' | 'ar') {
  dayjs.locale(locale)
}

/**
 * Map profile `date_format` to a dayjs `format()` string.
 * - Known API enums (see {@link BACKEND_DATE_FORMAT_PATTERNS}) pass through unchanged.
 * - Syncfusion-style tokens (`dd`, `yyyy`, …) are normalized for dayjs.
 */
function toDayjsDisplayPattern(pattern: string): string {
  if (backendDateFormatPatternSet.has(pattern)) {
    return pattern
  }
  return pattern
    .replace(/\byyyy\b/gi, 'YYYY')
    .replace(/\byy\b(?![yY])/gi, 'YY')
    .replace(/\bdd\b(?!d)/gi, 'DD')
    .replace(/\bd\b(?!d)/gi, 'D')
}

export function toSyncfusionDatePickerFormat(
  pattern: string | undefined,
): string {
  const trimmed = pattern?.trim();
  if (!trimmed) return "dd/MM/yyyy";
  if (backendDateFormatPatternSet.has(trimmed)) {
    return trimmed.replace(/\bYYYY\b/g, "yyyy").replace(/\bDD\b/g, "dd");
  }
  return trimmed;
}

/**
 * Formats an ISO calendar day (`yyyy-mm-dd`) with the company regional pattern.
 */
export function formatIsoDateWithRegionalPattern(
  isoDate: string,
  pattern: string | undefined,
  locale: "en" | "ar" = "en",
): string {
  const iso = apiDateStringToIsoDate(isoDate);
  if (!iso) return isoDate.trim();
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate.trim();
  return formatDateWithRegionalPattern(d, pattern, locale);
}

/**
 * Normalizes any parseable date string to API `Y-m-d` (`yyyy-mm-dd`).
 */
export function normalizeDateToApiYmd(
  value: string | null | undefined,
): string | undefined {
  const iso = apiDateStringToIsoDate(value);
  return iso || undefined;
}

/**
 * Format a date with the company's regional pattern from the API
 * (see {@link BACKEND_DATE_FORMAT_PATTERNS}; also accepts Syncfusion-style `dd/MM/yyyy`).
 * Falls back to a short locale date when the pattern is missing or invalid.
 */
export function formatDateWithRegionalPattern(
  date: Date,
  pattern: string | undefined,
  locale: 'en' | 'ar' = 'en',
): string {
  const trimmed = pattern?.trim()
  if (!trimmed) {
    return date.toLocaleDateString(getDisplayLocale(locale), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }
  const d = dayjs(date)
  if (!d.isValid()) {
    return date.toLocaleDateString(getDisplayLocale(locale), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }
  try {
    return d.locale(locale).format(toDayjsDisplayPattern(trimmed))
  } catch {
    return date.toLocaleDateString(getDisplayLocale(locale), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }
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
 * Format date for listing cards (same as client list "Last active at").
 * Accepts ISO or parseable date strings; returns en-US MM/DD/YYYY style.
 */
export function formatListingDate(
  dateStr: string | Date | null | undefined
): string {
  if (dateStr == null || String(dateStr).trim() === '') return '—'
  try {
    const d = dateStr instanceof Date ? dateStr : new Date(dateStr)
    if (Number.isNaN(d.getTime())) return '—'
    return d.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    })
  } catch {
    return '—'
  }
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

/**
 * Normalizes API schedule/date strings to `YYYY-MM-DD` for form fields and Syncfusion DatePicker.
 * Handles ISO dates, datetimes (`2025-01-31T12:00:00Z`), and other parseable strings.
 */
export function apiDateStringToIsoDate(
  raw: string | null | undefined,
): string {
  if (raw == null) return ''
  const s = String(raw).trim()
  if (!s) return ''
  const isoDay = s.match(/^(\d{4}-\d{2}-\d{2})/)
  if (isoDay) return isoDay[1]
  const d = dayjs(s)
  if (!d.isValid()) return ''
  return d.format('YYYY-MM-DD')
}

/**
 * Normalizes an ambiguous slash/space-separated API date string (e.g. "03/08/2026")
 * to ISO `YYYY-MM-DD`. Tries DD/MM/YYYY first (this app's default convention — see
 * {@link toSyncfusionDatePickerFormat}'s fallback), then YYYY-MM-DD, then MM/DD/YYYY,
 * each parsed strictly so a wrong format can't silently swap day/month.
 */
export function parseAmbiguousApiDateToIso(
  raw: string | null | undefined,
): string | undefined {
  const s = String(raw ?? '').trim()
  if (!s) return undefined
  const d = dayjs(s, ['DD/MM/YYYY', 'YYYY-MM-DD', 'DD MM YYYY', 'MM/DD/YYYY'], true)
  return d.isValid() ? d.format('YYYY-MM-DD') : undefined
}

/**
 * Parse 24h time "H:mm" or "HH:mm" to minutes since midnight.
 * String comparison is unsafe (e.g. "09:00" < "8:30" lexicographically).
 */
export function parseTimeToMinutes(
  raw: string | null | undefined,
): number | null {
  if (raw == null) return null
  const s = String(raw).trim()
  if (!s) return null
  const m = /^(\d{1,2}):(\d{2})$/.exec(s)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (!Number.isFinite(h) || !Number.isFinite(min)) return null
  if (h < 0 || h > 23 || min < 0 || min > 59) return null
  return h * 60 + min
}

/** Same calendar day for schedule strings (YYYY-MM-DD or parseable dates). */
export function isSameScheduleDate(a: string, b: string): boolean {
  const ta = String(a ?? '').trim()
  const tb = String(b ?? '').trim()
  if (!ta || !tb) return false
  const da = dayjs(ta)
  const db = dayjs(tb)
  if (!da.isValid() || !db.isValid()) return false
  return da.isSame(db, 'day')
}

// Export dayjs for advanced usage
export { dayjs, type Dayjs }
