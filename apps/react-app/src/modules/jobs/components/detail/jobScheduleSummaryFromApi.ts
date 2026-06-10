import {
  endAfterUnitKeyFromApi,
  parseYmdToDate,
  repeatKeyFromApiValue,
  type JobEndAfterUnitKey,
  type JobRepeatTypeKey,
} from "../addJob/jobScheduleHelpers";
import { getDisplayLocale } from "@jadwalh-field/utils";

function pickString(
  obj: Record<string, unknown> | null | undefined,
  keys: string[],
): string | null {
  if (!obj) return null;
  for (const k of keys) {
    const v = obj[k];
    if (v == null) continue;
    const s = String(v).trim();
    if (s !== "") return s;
  }
  return null;
}

function pickNumber(
  obj: Record<string, unknown> | null | undefined,
  keys: string[],
): number | null {
  if (!obj) return null;
  for (const k of keys) {
    const v = obj[k];
    if (v == null) continue;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function getVisitObject(
  rec: Record<string, unknown>,
): Record<string, unknown> | null {
  const v = rec.visit;
  if (v && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  const fv = rec.first_visit;
  if (fv && typeof fv === "object" && !Array.isArray(fv)) {
    return fv as Record<string, unknown>;
  }
  return null;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d.getTime());
  x.setDate(x.getDate() + n);
  return x;
}

function toYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function countStepOccurrences(
  start: Date,
  end: Date,
  stepDays: number,
): number {
  if (end < start) return 0;
  let c = 0;
  const d = new Date(start.getTime());
  while (d <= end) {
    c += 1;
    d.setDate(d.getDate() + stepDays);
  }
  return c;
}

function countOccurrencesBetween(
  start: Date,
  end: Date,
  repeat: JobRepeatTypeKey,
): number {
  if (end < start) return 0;
  const dayMs = 86400000;
  const diff =
    Math.floor((end.getTime() - start.getTime()) / dayMs) + 1;
  switch (repeat) {
    case "does_not_repeat":
    case "as_needed":
      return 1;
    case "daily":
      return diff;
    case "weekly":
      return countStepOccurrences(start, end, 7);
    case "biweekly":
      return countStepOccurrences(start, end, 14);
    case "monthly": {
      let c = 0;
      const d = new Date(start.getTime());
      while (d <= end) {
        c += 1;
        d.setMonth(d.getMonth() + 1);
      }
      return c;
    }
    case "custom":
    default:
      return Math.max(1, diff);
  }
}

function computeEndYmdFromDuration(
  startYmd: string,
  amount: number,
  unit: JobEndAfterUnitKey,
): string | null {
  if (amount < 1) return null;
  const start = parseYmdToDate(startYmd);
  if (!start) return null;

  switch (unit) {
    case "day":
      return toYmd(addDays(start, amount - 1));
    case "week":
      return toYmd(addDays(start, amount * 7 - 1));
    case "month": {
      const end = new Date(start.getTime());
      end.setMonth(end.getMonth() + amount);
      end.setDate(end.getDate() - 1);
      return toYmd(end);
    }
    case "year": {
      const end = new Date(start.getTime());
      end.setFullYear(end.getFullYear() + amount);
      end.setDate(end.getDate() - 1);
      return toYmd(end);
    }
    default:
      return startYmd;
  }
}

export type JobScheduleHeaderSummary =
  | { kind: "single"; dateYmd: string }
  | {
      kind: "range";
      totalVisits: number;
      startYmd: string;
      endYmd: string;
    };

/**
 * Schedule summary for the job card header — **computed entirely on the client**
 * from embedded `visit` / `first_visit` schedule fields (start, repeat, ends_on, end_after, end_date).
 * No pre-computed visit totals are read from the API.
 */
export function computeJobScheduleHeaderSummary(
  rec: Record<string, unknown>,
): JobScheduleHeaderSummary | null {
  const visit = getVisitObject(rec) ?? {};

  const startYmd =
    pickString(visit, ["start_date", "startDate"]) ??
    pickString(rec, ["start_date", "startDate"]);
  if (!startYmd) return null;

  const repeat = repeatKeyFromApiValue(
    visit.repeat_type ?? visit.repeatType ?? rec.repeat_type,
  );

  const endsOnYmd =
    pickString(visit, [
      "ends_on",
      "ends_at",
      "end_on",
      "recurrence_end_date",
    ]) ?? pickString(rec, ["ends_on", "ends_at"]);
  const endAfter = pickNumber(visit, ["end_after", "endAfter"]);
  const endAfterUnit = endAfterUnitKeyFromApi(
    visit.end_after_unit ?? visit.endAfterUnit ?? rec.end_after_unit,
  );

  let scheduleEndYmd: string | null = endsOnYmd;
  if (!scheduleEndYmd && endAfter != null && endAfter > 0) {
    scheduleEndYmd = computeEndYmdFromDuration(
      startYmd,
      Math.floor(endAfter),
      endAfterUnit,
    );
  }

  if (!scheduleEndYmd) {
    return { kind: "single", dateYmd: startYmd };
  }

  const start = parseYmdToDate(startYmd);
  const end = parseYmdToDate(scheduleEndYmd);
  const totalVisits =
    start && end ? Math.max(1, countOccurrencesBetween(start, end, repeat)) : 1;

  return {
    kind: "range",
    totalVisits,
    startYmd,
    endYmd: scheduleEndYmd,
  };
}

export function formatYmdForScheduleSummary(
  ymd: string,
  locale: string,
): string {
  const d = parseYmdToDate(ymd);
  if (!d) return ymd;
  return new Intl.DateTimeFormat(getDisplayLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}
