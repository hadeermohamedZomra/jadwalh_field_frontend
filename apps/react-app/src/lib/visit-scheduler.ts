import dayjs, { type Dayjs } from "dayjs";
import {
  CUSTOM_SCHEDULE_MONTH_WEEK_TYPE,
  CUSTOM_SCHEDULE_UNIT_API,
  normalizeCustomSchedule,
} from "@/modules/jobs/components/addJob/customScheduleHelpers";
import type { VisitCustomSchedule } from "@/modules/jobs/components/addJob/constants";

export const DEFAULT_MAX_OCCURRENCES = 52;

export const VISIT_REPEAT_TYPE_API = {
  does_not_repeat: "1",
  daily: "2",
  weekly: "3",
  biweekly: "4",
  monthly: "5",
  as_needed: "6",
  custom: "7",
} as const;

export interface VisitInput {
  start_date: string;
  end_date?: string | null;
  is_schedule_later?: boolean;
  repeat_type?: string | number;
  end_after?: string | number | null;
  end_after_unit?: string | number | null;
  custom_schedule?: VisitCustomSchedule | null;
}

export interface VisitSchedule {
  totalVisits: number;
  firstDate: Dayjs | null;
  endDate: Dayjs | null;
  isRecurring: boolean;
  dates: Dayjs[];
}

function asString(value: unknown): string {
  return String(value ?? "").trim();
}

function asInt(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.trunc(parsed);
}

function toDayjsDow(apiValue: string): number | null {
  const parsed = asInt(apiValue, 0);
  if (parsed < 1 || parsed > 7) return null;
  return parsed - 1;
}

function uniqDayjs(items: Dayjs[]): Dayjs[] {
  const map = new Map<number, Dayjs>();
  for (const item of items) {
    map.set(item.startOf("day").valueOf(), item.startOf("day"));
  }
  return [...map.values()].sort((a, b) => a.valueOf() - b.valueOf());
}

function calculateEndDate(start: Dayjs, input: VisitInput): Dayjs | null {
  const explicitEnd = asString(input.end_date);
  if (explicitEnd !== "") {
    const parsed = dayjs(explicitEnd).startOf("day");
    return parsed.isValid() ? parsed : null;
  }

  const amount = asInt(input.end_after, 0);
  const unit = asString(input.end_after_unit);
  if (amount <= 0 || unit === "") return null;

  if (unit === "1") return start.add(amount, "day").subtract(1, "day");
  if (unit === "2") return start.add(amount, "week").subtract(1, "day");
  if (unit === "3") return start.add(amount, "month").subtract(1, "day");
  if (unit === "4") return start.add(amount, "year").subtract(1, "day");
  return null;
}

function getNthDayOfWeekInMonth(
  year: number,
  month: number,
  dayOfWeek: number,
  nth: number,
): Dayjs | null {
  const first = dayjs().year(year).month(month).date(1).startOf("day");
  const offset = (dayOfWeek - first.day() + 7) % 7;
  const candidate = first.add(offset + (nth - 1) * 7, "day");
  if (candidate.month() !== month) return null;
  return candidate;
}

function getNextMonthlyOnDate(current: Dayjs, anchorDay: number): Dayjs | null {
  const nextMonth = current.add(1, "month").startOf("month");
  if (anchorDay > nextMonth.daysInMonth()) return null;
  return nextMonth.date(anchorDay).startOf("day");
}

function generateBuiltInVisits(
  start: Dayjs,
  endDate: Dayjs | null,
  repeatType: string,
): Dayjs[] {
  const output: Dayjs[] = [start];
  if (!endDate) return output;

  let cursor = start;
  const anchorDay = start.date();

  while (true) {
    let next: Dayjs | null = null;

    if (repeatType === VISIT_REPEAT_TYPE_API.daily) {
      next = cursor.add(1, "day").startOf("day");
    } else if (repeatType === VISIT_REPEAT_TYPE_API.weekly) {
      next = cursor.add(1, "week").startOf("day");
    } else if (repeatType === VISIT_REPEAT_TYPE_API.biweekly) {
      next = cursor.add(2, "week").startOf("day");
    } else if (repeatType === VISIT_REPEAT_TYPE_API.monthly) {
      next = getNextMonthlyOnDate(cursor, anchorDay);
      if (!next) {
        // Skip missing-day month (e.g. anchor 30 in February) and continue.
        cursor = cursor.add(1, "month").startOf("month");
        continue;
      }
    }

    if (!next) break;
    if (next.isAfter(endDate, "day")) break;
    output.push(next);
    cursor = next;
  }

  return output;
}

function generateCustomDaily(start: Dayjs, endDate: Dayjs, interval: number): Dayjs[] {
  const output: Dayjs[] = [];
  let cursor = start;
  while (
    (cursor.isBefore(endDate, "day") || cursor.isSame(endDate, "day")) &&
    output.length < DEFAULT_MAX_OCCURRENCES
  ) {
    output.push(cursor);
    cursor = cursor.add(interval, "day").startOf("day");
  }
  return output;
}

function generateCustomWeekly(
  start: Dayjs,
  endDate: Dayjs,
  interval: number,
  daysOfWeek: string[],
): Dayjs[] {
  const output: Dayjs[] = [];
  const mapped = daysOfWeek
    .map((x) => toDayjsDow(x))
    .filter((x): x is number => x != null)
    .sort((a, b) => a - b);
  if (mapped.length === 0) return output;

  let weekStart = start.startOf("week");
  while (
    (weekStart.isBefore(endDate, "day") || weekStart.isSame(endDate, "day")) &&
    output.length < DEFAULT_MAX_OCCURRENCES
  ) {
    for (const dayOfWeek of mapped) {
      const candidate = weekStart.add(dayOfWeek, "day").startOf("day");
      if (candidate.isBefore(start, "day")) continue;
      if (candidate.isAfter(endDate, "day")) continue;
      output.push(candidate);
      if (output.length >= DEFAULT_MAX_OCCURRENCES) break;
    }
    weekStart = weekStart.add(interval, "week");
  }

  return uniqDayjs(output);
}

function generateCustomMonthlyDayOfMonth(
  start: Dayjs,
  endDate: Dayjs,
  interval: number,
  daysOfMonth: string[],
): Dayjs[] {
  const output: Dayjs[] = [];
  let monthCursor = start.startOf("month");

  while (
    (monthCursor.isBefore(endDate, "day") || monthCursor.isSame(endDate, "day")) &&
    output.length < DEFAULT_MAX_OCCURRENCES
  ) {
    const dim = monthCursor.daysInMonth();
    const candidates: Dayjs[] = [];

    for (const raw of daysOfMonth) {
      const s = asString(raw).toLowerCase();
      if (s === "") continue;
      if (s === "last") {
        candidates.push(monthCursor.date(dim).startOf("day"));
        continue;
      }

      const numericDay = asInt(s, 0);
      if (numericDay <= 0) continue;
      const clamped = Math.min(numericDay, dim);
      candidates.push(monthCursor.date(clamped).startOf("day"));
    }

    for (const candidate of uniqDayjs(candidates)) {
      if (candidate.isBefore(start, "day")) continue;
      if (candidate.isAfter(endDate, "day")) continue;
      output.push(candidate);
      if (output.length >= DEFAULT_MAX_OCCURRENCES) break;
    }

    monthCursor = monthCursor.add(interval, "month");
  }

  return uniqDayjs(output);
}

function generateCustomMonthlyDayOfWeek(
  start: Dayjs,
  endDate: Dayjs,
  interval: number,
  weeksDays: Array<{ week: string; days: string[] }>,
): Dayjs[] {
  const output: Dayjs[] = [];
  let monthCursor = start.startOf("month");

  while (
    (monthCursor.isBefore(endDate, "day") || monthCursor.isSame(endDate, "day")) &&
    output.length < DEFAULT_MAX_OCCURRENCES
  ) {
    for (const row of weeksDays) {
      const nth = asInt(row.week, 0);
      if (nth <= 0) continue;

      for (const dayValue of row.days) {
        const dow = toDayjsDow(dayValue);
        if (dow == null) continue;

        const candidate = getNthDayOfWeekInMonth(
          monthCursor.year(),
          monthCursor.month(),
          dow,
          nth,
        );
        if (!candidate) continue;
        if (candidate.isBefore(start, "day")) continue;
        if (candidate.isAfter(endDate, "day")) continue;
        output.push(candidate.startOf("day"));
        if (output.length >= DEFAULT_MAX_OCCURRENCES) break;
      }

      if (output.length >= DEFAULT_MAX_OCCURRENCES) break;
    }

    monthCursor = monthCursor.add(interval, "month");
  }

  return uniqDayjs(output);
}

function generateCustomYearly(start: Dayjs, endDate: Dayjs, interval: number): Dayjs[] {
  const output: Dayjs[] = [];
  let cursor = start;
  while (
    (cursor.isBefore(endDate, "day") || cursor.isSame(endDate, "day")) &&
    output.length < DEFAULT_MAX_OCCURRENCES
  ) {
    output.push(cursor);
    cursor = cursor.add(interval, "year").startOf("day");
  }
  return output;
}

function generateCustomVisits(
  start: Dayjs,
  endDate: Dayjs | null,
  customSchedule: VisitCustomSchedule,
): Dayjs[] {
  const interval = Math.max(1, asInt(customSchedule.interval, 1));
  const unit = asString(customSchedule.unit);
  const monthWeekType = asString(customSchedule.month_week_type);
  const fallbackEnd =
    unit === CUSTOM_SCHEDULE_UNIT_API.year
      ? start.add(10, "year").startOf("day")
      : start.add(1, "year").startOf("day");
  const resolvedEnd = (endDate ?? fallbackEnd).startOf("day");

  if (unit === CUSTOM_SCHEDULE_UNIT_API.day) {
    return generateCustomDaily(start, resolvedEnd, interval);
  }
  if (unit === CUSTOM_SCHEDULE_UNIT_API.week) {
    return generateCustomWeekly(start, resolvedEnd, interval, customSchedule.days_of_week);
  }
  if (unit === CUSTOM_SCHEDULE_UNIT_API.month) {
    if (monthWeekType === CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week) {
      return generateCustomMonthlyDayOfWeek(
        start,
        resolvedEnd,
        interval,
        customSchedule.weeks_days,
      );
    }
    return generateCustomMonthlyDayOfMonth(
      start,
      resolvedEnd,
      interval,
      customSchedule.days_of_month,
    );
  }
  if (unit === CUSTOM_SCHEDULE_UNIT_API.year) {
    return generateCustomYearly(start, resolvedEnd, interval);
  }
  return [];
}

export function calculateVisitSchedule(input: VisitInput): VisitSchedule {
  const start = dayjs(asString(input.start_date)).startOf("day");
  if (!start.isValid()) {
    return {
      totalVisits: 0,
      firstDate: null,
      endDate: null,
      isRecurring: false,
      dates: [],
    };
  }

  const repeatType = asString(input.repeat_type || VISIT_REPEAT_TYPE_API.does_not_repeat);
  const endDate = calculateEndDate(start, input);

  if (input.is_schedule_later) {
    return {
      totalVisits: 0,
      firstDate: null,
      endDate,
      isRecurring: false,
      dates: [],
    };
  }

  if (
    repeatType === VISIT_REPEAT_TYPE_API.does_not_repeat ||
    repeatType === VISIT_REPEAT_TYPE_API.as_needed
  ) {
    return {
      totalVisits: 1,
      firstDate: start,
      endDate,
      isRecurring: false,
      dates: [start],
    };
  }

  let dates: Dayjs[] = [];
  if (repeatType === VISIT_REPEAT_TYPE_API.custom) {
    dates = generateCustomVisits(start, endDate, normalizeCustomSchedule(input.custom_schedule));
  } else {
    dates = generateBuiltInVisits(start, endDate, repeatType);
  }

  return {
    totalVisits: dates.length,
    firstDate: dates[0] ?? null,
    endDate,
    isRecurring: true,
    dates,
  };
}
