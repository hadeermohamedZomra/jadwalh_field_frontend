/**
 * Numbering system that always renders Western/Latin digits (0-9).
 * Used to force English numerals in dates/calendars even under Arabic locale.
 */
export const LATIN_NUMBERING_SYSTEM = "latn" as const

/**
 * BCP-47 locale tag for `Intl` date/number formatting that keeps localized
 * month/day names but always renders Latin digits (0-9).
 *
 * Accepts any locale string (e.g. "ar", "ar-SA", "ar-EG", "en", "en-US").
 * Arabic locales become `ar-u-nu-latn` (Arabic names + Latin digits); everything
 * else falls back to `en-US`. Use everywhere we call
 * `Intl.DateTimeFormat` / `toLocaleDateString` / `toLocaleTimeString` / react-intl
 * `formatDate` so numerals stay English in all cases.
 */
export function getDisplayLocale(locale: string | null | undefined): string {
  const isAr =
    typeof locale === "string" && locale.toLowerCase().startsWith("ar")
  return isAr ? "ar-u-nu-latn" : "en-US"
}

/** Arabic-Indic (٠-٩) and Extended Arabic-Indic / Persian (۰-۹) digit ranges. */
const NON_LATIN_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g

/**
 * Convert any Arabic-Indic (٠-٩) or Extended/Persian (۰-۹) digits in a string to
 * Latin 0-9, leaving all other characters (Arabic letters, separators) untouched.
 *
 * Use for server-provided strings (e.g. date/time format example labels) that
 * may arrive with localized numerals but should always show English digits.
 */
export function toLatinDigits(input: string | null | undefined): string {
  if (input == null) return ""
  return String(input).replace(NON_LATIN_DIGITS, (ch) => {
    const code = ch.charCodeAt(0)
    // Arabic-Indic block starts at 0x0660, Extended (Persian) at 0x06F0.
    const base = code <= 0x0669 ? 0x0660 : 0x06f0
    return String(code - base)
  })
}

/** ISO 3166-1 alpha-2 → phone dial code */
const REGION_TO_DIAL_CODE: Record<string, string> = {
  SA: "+966", EG: "+20",  AE: "+971", KW: "+965", JO: "+962",
  BH: "+973", QA: "+974", OM: "+968", IQ: "+964", LB: "+961",
  SY: "+963", YE: "+967", PS: "+970", LY: "+218", TN: "+216",
  DZ: "+213", MA: "+212", SD: "+249", TR: "+90",  GB: "+44",
  DE: "+49",  FR: "+33",  ES: "+34",  IT: "+39",  IN: "+91",
  PK: "+92",  CN: "+86",  JP: "+81",  KR: "+82",  US: "+1",
  CA: "+1",   AU: "+61",
}

/** IANA timezone → ISO 3166-1 alpha-2 */
const TIMEZONE_TO_REGION: Record<string, string> = {
  "Asia/Riyadh": "SA",       "Africa/Cairo": "EG",
  "Asia/Dubai": "AE",        "Asia/Kuwait": "KW",
  "Asia/Amman": "JO",        "Asia/Bahrain": "BH",
  "Asia/Qatar": "QA",        "Asia/Muscat": "OM",
  "Asia/Baghdad": "IQ",      "Asia/Beirut": "LB",
  "Asia/Damascus": "SY",     "Asia/Aden": "YE",
  "Asia/Gaza": "PS",         "Asia/Hebron": "PS",
  "Africa/Tripoli": "LY",    "Africa/Tunis": "TN",
  "Africa/Algiers": "DZ",    "Africa/Casablanca": "MA",
  "Africa/Khartoum": "SD",   "Europe/Istanbul": "TR",
  "Europe/London": "GB",     "Europe/Berlin": "DE",
  "Europe/Paris": "FR",      "Europe/Madrid": "ES",
  "Europe/Rome": "IT",       "Asia/Kolkata": "IN",
  "Asia/Karachi": "PK",      "Asia/Shanghai": "CN",
  "Asia/Tokyo": "JP",        "Asia/Seoul": "KR",
  "America/New_York": "US",  "America/Chicago": "US",
  "America/Denver": "US",    "America/Los_Angeles": "US",
  "America/Phoenix": "US",   "America/Anchorage": "US",
  "Pacific/Honolulu": "US",  "America/Toronto": "CA",
  "America/Vancouver": "CA", "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
}

/** ISO 3166-1 alpha-2 → primary IANA timezone (one per region for country→timezone default) */
const REGION_TO_PRIMARY_TIMEZONE: Record<string, string> = {
  SA: "Asia/Riyadh", EG: "Africa/Cairo", AE: "Asia/Dubai", KW: "Asia/Kuwait",
  JO: "Asia/Amman", BH: "Asia/Bahrain", QA: "Asia/Qatar", OM: "Asia/Muscat",
  IQ: "Asia/Baghdad", LB: "Asia/Beirut", SY: "Asia/Damascus", YE: "Asia/Aden",
  PS: "Asia/Gaza", LY: "Africa/Tripoli", TN: "Africa/Tunis", DZ: "Africa/Algiers",
  MA: "Africa/Casablanca", SD: "Africa/Khartoum", TR: "Europe/Istanbul",
  GB: "Europe/London", DE: "Europe/Berlin", FR: "Europe/Paris", ES: "Europe/Madrid",
  IT: "Europe/Rome", IN: "Asia/Kolkata", PK: "Asia/Karachi", CN: "Asia/Shanghai",
  JP: "Asia/Tokyo", KR: "Asia/Seoul", US: "America/New_York", CA: "America/Toronto",
  AU: "Australia/Sydney",
}

/** Detect the browser's ISO region code (lowercase, e.g. "eg", "sa", "us"). */
function detectBrowserRegion(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    const region = TIMEZONE_TO_REGION[tz]
    if (region) return region.toLowerCase()
  } catch { /* fallback */ }

  try {
    for (const lang of navigator.languages) {
      try {
        const region = new Intl.Locale(lang).region?.toUpperCase()
        if (region && REGION_TO_DIAL_CODE[region]) return region.toLowerCase()
      } catch { /* continue */ }
    }
  } catch { /* fallback */ }

  return null
}

/**
 * Detect the user's phone dial code from browser location data:
 * 1. Timezone (Intl.DateTimeFormat().resolvedOptions().timeZone) → region → dial code
 * 2. Locale (navigator.languages / Intl.Locale region) → dial code
 * Use this as the default country code for phone inputs so the dropdown matches the user's location.
 */
export function getBrowserDialCode(): string {
  const region = detectBrowserRegion()
  if (region) return REGION_TO_DIAL_CODE[region.toUpperCase()] ?? "+1"
  return "+1"
}

/** Detect the user's ISO country code from browser timezone (lowercase, e.g. "eg"). */
export function getBrowserRegion(fallback = "us"): string {
  return detectBrowserRegion() ?? fallback
}

/** Detect the user's IANA timezone (e.g. "Africa/Cairo"). */
export function getBrowserTimezone(fallback = "America/New_York"): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return fallback
  }
}

/**
 * Primary IANA timezone for a given ISO 3166-1 alpha-2 region (e.g. "SA" → "Asia/Riyadh").
 * Use when setting timezone from country dropdown so it follows country like phone code.
 */
export function getTimezoneForRegion(regionCode: string): string | null {
  if (!regionCode || typeof regionCode !== "string") return null
  const tz = REGION_TO_PRIMARY_TIMEZONE[regionCode.toUpperCase()]
  return tz ?? null
}
