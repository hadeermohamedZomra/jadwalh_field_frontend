/**
 * Job schedule repeat options: internal keys map to `visit[repeat_type]` API values.
 * Backend contract may need numeric adjustments — keep mapping centralized.
 */
export const JOB_REPEAT_TYPE_KEYS = [
  "does_not_repeat",
  "daily",
  "weekly",
  "biweekly",
  "monthly",
  "as_needed",
  "custom",
] as const;

export type JobRepeatTypeKey = (typeof JOB_REPEAT_TYPE_KEYS)[number];

/** API numeric value for `visit[repeat_type]` (1-based; 0 = none if backend expects it). */
export const JOB_REPEAT_TYPE_API: Record<JobRepeatTypeKey, string> = {
  does_not_repeat: "0",
  daily: "1",
  weekly: "2",
  biweekly: "3",
  monthly: "4",
  as_needed: "5",
  custom: "6",
};

export function repeatKeyFromApiValue(raw: unknown): JobRepeatTypeKey {
  const s = String(raw ?? "").trim();
  const entry = Object.entries(JOB_REPEAT_TYPE_API).find(([, v]) => v === s);
  if (entry) return entry[0] as JobRepeatTypeKey;
  if (s === "7" || s === "8") return "custom";
  return "does_not_repeat";
}

/** `visit[end_after_unit]`: 1=day, 2=week, 3=month, 4=year */
export const JOB_END_AFTER_UNIT_API = {
  day: "1",
  week: "2",
  month: "3",
  year: "4",
} as const;

export type JobEndAfterUnitKey = keyof typeof JOB_END_AFTER_UNIT_API;

export function endAfterUnitKeyFromApi(raw: unknown): JobEndAfterUnitKey {
  const s = String(raw ?? "").trim();
  if (s === "2") return "week";
  if (s === "3") return "month";
  if (s === "4") return "year";
  return "day";
}

/**
 * Parse `yyyy-mm-dd` as local calendar date; returns null if invalid.
 * Uses noon UTC to reduce TZ skew when the string is a plain date.
 */
export function parseYmdToDate(ymd: string): Date | null {
  const s = String(ymd ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function ordinalEn(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function formatMonthlyOrdinalLabel(
  dayOfMonth: number,
  locale: "en" | "ar",
): string {
  if (locale === "ar") {
    return String(dayOfMonth);
  }
  return ordinalEn(dayOfMonth);
}
