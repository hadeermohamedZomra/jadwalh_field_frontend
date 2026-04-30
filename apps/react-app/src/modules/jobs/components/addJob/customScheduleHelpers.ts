import type {
  VisitCustomSchedule,
  VisitCustomScheduleWeekDaysEntry,
} from "./constants";

export const CUSTOM_SCHEDULE_UNIT_API = {
  day: "1",
  week: "2",
  month: "3",
  year: "4",
} as const;

export const CUSTOM_SCHEDULE_MONTH_WEEK_TYPE = {
  day_of_month: "1",
  day_of_week: "2",
} as const;

function toTrimmedString(value: unknown): string {
  return value == null ? "" : String(value).trim();
}

function pickStringField(
  record: Record<string, unknown>,
  keys: string[],
): string {
  for (const key of keys) {
    const value = toTrimmedString(record[key]);
    if (value !== "") return value;
  }
  return "";
}

function toScheduleValue(value: unknown): string {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const nested = pickStringField(record, [
      "value",
      "key",
      "id",
      "day",
      "day_key",
      "week",
      "week_key",
    ]);
    if (nested !== "") return nested;
  }
  return toTrimmedString(value);
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => toScheduleValue(entry))
    .filter((entry) => entry !== "");
}

function toWeeksDaysArray(value: unknown): VisitCustomScheduleWeekDaysEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
      const record = entry as Record<string, unknown>;
      const week =
        pickStringField(record, ["week", "week_key", "value", "key"]) ||
        toScheduleValue(record.week);
      const days = toStringArray(record.days ?? record.days_of_week);
      if (week === "" || days.length === 0) return null;
      return { week, days };
    })
    .filter((entry): entry is VisitCustomScheduleWeekDaysEntry => entry != null);
}

export function normalizeCustomSchedule(
  value: unknown,
  fallback?: VisitCustomSchedule,
): VisitCustomSchedule {
  const base = fallback ?? {
    interval: "1",
    unit: "",
    month_week_type: CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_month,
    days_of_week: [],
    days_of_month: [],
    weeks_days: [],
  };
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ...base };
  }
  const rec = value as Record<string, unknown>;
  return {
    interval:
      pickStringField(rec, ["interval", "interval_key", "every"]) || base.interval,
    unit: pickStringField(rec, ["unit", "unit_key"]) || base.unit,
    month_week_type:
      pickStringField(rec, ["month_week_type", "month_week_type_key"]) ||
      base.month_week_type,
    days_of_week: toStringArray(rec.days_of_week),
    days_of_month: toStringArray(rec.days_of_month),
    weeks_days: toWeeksDaysArray(rec.weeks_days),
  };
}

export function hasConfiguredCustomSchedule(
  schedule: VisitCustomSchedule | undefined | null,
): boolean {
  if (!schedule) return false;
  const interval = Number.parseInt(toTrimmedString(schedule.interval), 10);
  if (!Number.isFinite(interval) || interval < 1 || interval > 999) return false;
  const unit = toTrimmedString(schedule.unit);
  if (unit === "") return false;

  if (unit === CUSTOM_SCHEDULE_UNIT_API.week) {
    return schedule.days_of_week.length > 0;
  }
  if (unit === CUSTOM_SCHEDULE_UNIT_API.month) {
    if (
      schedule.month_week_type === CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week
    ) {
      return schedule.weeks_days.some((entry) => entry.days.length > 0);
    }
    return schedule.days_of_month.length > 0;
  }
  return true;
}

export function serializeCustomSchedule(
  schedule: VisitCustomSchedule | undefined | null,
): string {
  const normalized = normalizeCustomSchedule(schedule);
  const weeks_days = normalized.weeks_days
    .map((entry) => ({
      week: toTrimmedString(entry.week),
      days: [...entry.days].map((d) => toTrimmedString(d)).filter(Boolean).sort(),
    }))
    .filter((entry) => entry.week !== "" && entry.days.length > 0)
    .sort((a, b) => a.week.localeCompare(b.week));
  return JSON.stringify({
    interval: toTrimmedString(normalized.interval),
    unit: toTrimmedString(normalized.unit),
    month_week_type: toTrimmedString(normalized.month_week_type),
    days_of_week: [...normalized.days_of_week].sort(),
    days_of_month: [...normalized.days_of_month].sort(),
    weeks_days,
  });
}

const DAY_VALUE_TO_JS_WEEKDAY: Record<string, number> = {
  "1": 0,
  "2": 1,
  "3": 2,
  "4": 3,
  "5": 4,
  "6": 5,
  "7": 6,
};

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeekSunday(date: Date): Date {
  return addDays(startOfDay(date), -date.getDay());
}

function monthDiff(a: Date, b: Date): number {
  return (a.getFullYear() - b.getFullYear()) * 12 + (a.getMonth() - b.getMonth());
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function parsePositiveInterval(value: unknown): number {
  const parsed = Number.parseInt(toTrimmedString(value), 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 999) return 0;
  return parsed;
}

function normalizeDaySelection(days: string[]): number[] {
  const seen = new Set<number>();
  for (const day of days) {
    const mapped = DAY_VALUE_TO_JS_WEEKDAY[toTrimmedString(day)];
    if (mapped == null) continue;
    seen.add(mapped);
  }
  return [...seen].sort((a, b) => a - b);
}

function isCustomScheduleOccurrenceOnDate(
  normalized: VisitCustomSchedule,
  anchorStartDate: Date,
  candidateDate: Date,
): boolean {
  const interval = parsePositiveInterval(normalized.interval);
  if (interval === 0) return false;

  const start = startOfDay(anchorStartDate);
  const candidate = startOfDay(candidateDate);
  if (candidate < start) return false;

  if (normalized.unit === CUSTOM_SCHEDULE_UNIT_API.day) {
    const dayMs = 24 * 60 * 60 * 1000;
    const dayIndex = Math.floor((candidate.getTime() - start.getTime()) / dayMs);
    return dayIndex % interval === 0;
  }

  if (normalized.unit === CUSTOM_SCHEDULE_UNIT_API.week) {
    const selectedWeekdays = normalizeDaySelection(normalized.days_of_week);
    if (selectedWeekdays.length === 0) return false;
    if (!selectedWeekdays.includes(candidate.getDay())) return false;

    const anchorWeekStart = startOfWeekSunday(start);
    const candidateWeekStart = startOfWeekSunday(candidate);
    const msWeek = 7 * 24 * 60 * 60 * 1000;
    const weekIndex = Math.floor(
      (candidateWeekStart.getTime() - anchorWeekStart.getTime()) / msWeek,
    );
    return weekIndex >= 0 && weekIndex % interval === 0;
  }

  if (normalized.unit === CUSTOM_SCHEDULE_UNIT_API.month) {
    const monthAnchor = new Date(start.getFullYear(), start.getMonth(), 1);
    const candidateMonth = new Date(
      candidate.getFullYear(),
      candidate.getMonth(),
      1,
    );
    const monthIndex = monthDiff(candidateMonth, monthAnchor);
    if (monthIndex < 0 || monthIndex % interval !== 0) return false;

    if (
      normalized.month_week_type === CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week
    ) {
      for (const entry of normalized.weeks_days) {
        const weekOrdinal = Number.parseInt(toTrimmedString(entry.week), 10);
        if (!Number.isFinite(weekOrdinal) || weekOrdinal < 1) continue;
        for (const day of entry.days) {
          const weekday = DAY_VALUE_TO_JS_WEEKDAY[toTrimmedString(day)];
          if (weekday == null) continue;
          const expected = nthWeekdayInMonth(
            candidate.getFullYear(),
            candidate.getMonth(),
            weekday,
            weekOrdinal,
          );
          if (
            expected &&
            expected.getFullYear() === candidate.getFullYear() &&
            expected.getMonth() === candidate.getMonth() &&
            expected.getDate() === candidate.getDate()
          ) {
            return true;
          }
        }
      }
      return false;
    }

    const monthMaxDay = daysInMonth(candidate.getFullYear(), candidate.getMonth());
    for (const day of normalized.days_of_month) {
      const trimmed = toTrimmedString(day);
      if (trimmed === "last" && candidate.getDate() === monthMaxDay) {
        return true;
      }
      const numericDay = Number.parseInt(trimmed, 10);
      if (!Number.isFinite(numericDay) || numericDay < 1 || numericDay > monthMaxDay) {
        continue;
      }
      if (candidate.getDate() === numericDay) return true;
    }
    return false;
  }

  if (normalized.unit === CUSTOM_SCHEDULE_UNIT_API.year) {
    if (
      candidate.getMonth() !== start.getMonth() ||
      candidate.getDate() !== start.getDate()
    ) {
      return false;
    }
    const yearIndex = candidate.getFullYear() - start.getFullYear();
    return yearIndex >= 0 && yearIndex % interval === 0;
  }

  return false;
}

function nthWeekdayInMonth(
  year: number,
  monthIndex: number,
  targetWeekday: number,
  weekOrdinal: number,
): Date | null {
  if (weekOrdinal < 1) return null;
  const firstOfMonth = new Date(year, monthIndex, 1);
  const firstWeekdayOffset =
    (targetWeekday - firstOfMonth.getDay() + 7) % 7 + (weekOrdinal - 1) * 7;
  const dayNumber = 1 + firstWeekdayOffset;
  const monthDays = daysInMonth(year, monthIndex);
  if (dayNumber > monthDays) return null;
  return new Date(year, monthIndex, dayNumber);
}

export interface CustomScheduleDescriptionOptions {
  locale?: string;
  dayLabels: Record<string, string>;
  getUnitLabel: (unit: string, interval: number) => string;
  words?: {
    repeatsEvery?: string;
    on?: string;
    dayOfMonth?: string;
    lastDay?: string;
  };
}

function formatWeekOrdinal(week: string, locale: string): string {
  if (locale.startsWith("ar")) {
    if (week === "1") return "الأول";
    if (week === "2") return "الثاني";
    if (week === "3") return "الثالث";
    if (week === "4") return "الرابع";
    return toTrimmedString(week);
  }
  if (week === "1") return "1st";
  if (week === "2") return "2nd";
  if (week === "3") return "3rd";
  return `${week}th`;
}

export function formatCustomScheduleDescription(
  schedule: VisitCustomSchedule | undefined | null,
  options: CustomScheduleDescriptionOptions,
): string {
  const normalized = normalizeCustomSchedule(schedule);
  if (!hasConfiguredCustomSchedule(normalized)) return "";

  const interval = parsePositiveInterval(normalized.interval);
  if (interval === 0) return "";

  const locale = options.locale ?? "en";
  const repeatsEvery = options.words?.repeatsEvery ?? "Repeats every";
  const on = options.words?.on ?? "on";
  const dayOfMonthWord = options.words?.dayOfMonth ?? "day";
  const lastDayWord = options.words?.lastDay ?? "last day";
  const unitLabel = options.getUnitLabel(normalized.unit, interval);

  if (normalized.unit === CUSTOM_SCHEDULE_UNIT_API.week) {
    const labels = normalized.days_of_week
      .map((day) => options.dayLabels[toTrimmedString(day)] ?? "")
      .filter(Boolean);
    if (labels.length === 0) return "";
    return `${repeatsEvery} ${interval} ${unitLabel} ${on} ${labels.join(", ")}`;
  }

  if (normalized.unit === CUSTOM_SCHEDULE_UNIT_API.month) {
    if (
      normalized.month_week_type === CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week
    ) {
      const entries = normalized.weeks_days
        .flatMap((entry) => {
          const week = toTrimmedString(entry.week);
          const ordinal = formatWeekOrdinal(week, locale);
          return entry.days.map((day) => {
            const label = options.dayLabels[toTrimmedString(day)] ?? "";
            if (!label) return "";
            return `${ordinal} ${label}`;
          });
        })
        .filter(Boolean);
      if (entries.length === 0) return "";
      return `${repeatsEvery} ${interval} ${unitLabel} ${on} ${entries.join(", ")}`;
    }

    const numericDays = normalized.days_of_month
      .filter((day) => day !== "last")
      .map((day) => Number.parseInt(day, 10))
      .filter((day) => Number.isFinite(day) && day > 0)
      .sort((a, b) => a - b)
      .map(String);

    const parts = [...numericDays];
    if (normalized.days_of_month.includes("last")) {
      parts.push(lastDayWord);
    }
    if (parts.length === 0) return "";
    return `${repeatsEvery} ${interval} ${unitLabel} ${on} ${dayOfMonthWord} ${parts.join(", ")}`;
  }

  return `${repeatsEvery} ${interval} ${unitLabel}`;
}

export function countCustomScheduleOccurrences(
  schedule: VisitCustomSchedule | undefined | null,
  startDate: Date,
  endDate: Date,
): number {
  const normalized = normalizeCustomSchedule(schedule);
  if (!hasConfiguredCustomSchedule(normalized)) return 0;

  const start = startOfDay(startDate);
  const end = startOfDay(endDate);
  if (end < start) return 0;
  let count = 0;
  for (let cursor = new Date(start); cursor <= end; cursor = addDays(cursor, 1)) {
    if (isCustomScheduleOccurrenceOnDate(normalized, start, cursor)) {
      count += 1;
    }
  }
  return count;
}

export function findFirstCustomScheduleOccurrence(
  schedule: VisitCustomSchedule | undefined | null,
  startDate: Date,
  endDate?: Date,
): Date | null {
  const normalized = normalizeCustomSchedule(schedule);
  if (!hasConfiguredCustomSchedule(normalized)) return null;

  const start = startOfDay(startDate);
  const end = endDate ? startOfDay(endDate) : addDays(start, 3650);
  if (end < start) return null;

  for (let cursor = new Date(start); cursor <= end; cursor = addDays(cursor, 1)) {
    if (isCustomScheduleOccurrenceOnDate(normalized, start, cursor)) {
      return cursor;
    }
  }

  return null;
}
