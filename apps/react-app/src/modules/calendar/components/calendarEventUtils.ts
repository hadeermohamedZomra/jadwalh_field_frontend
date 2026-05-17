import type { CalendarEvent } from "../types";

export function isCompletedCalendarEvent(event: CalendarEvent): boolean {
  const status = String(event.status_value ?? "").trim().toLowerCase();
  return (
    event.status_key === 5 ||
    status.includes("completed") ||
    status.includes("complete") ||
    status.includes("مكتمل")
  );
}

export function eventDayKey(event: CalendarEvent): string {
  return String(event.start_date ?? "").slice(0, 10);
}

export function eventMinutesFromMidnight(time: string | null): number | null {
  if (!time) return null;
  const [hourRaw, minuteRaw] = time.split(":");
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  return hour * 60 + minute;
}
