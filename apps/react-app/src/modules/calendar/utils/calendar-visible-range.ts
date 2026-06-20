import type { CalendarVisibleRange } from "../types";

type ScheduleView = "Day" | "Week" | "Month" | "List";

function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeek(date: Date, firstDayOfWeek = 0): Date {
  const dayStart = startOfDay(date);
  const day = dayStart.getDay();
  const diff = (day - firstDayOfWeek + 7) % 7;
  return addDays(dayStart, -diff);
}

function endOfWeek(date: Date, firstDayOfWeek = 0): Date {
  return addDays(startOfWeek(date, firstDayOfWeek), 6);
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function buildVisibleRange(
  view: ScheduleView,
  selectedDate: Date,
  firstDayOfWeek = 0,
): CalendarVisibleRange {
  const day = startOfDay(selectedDate);

  switch (view) {
    case "Day":
      return {
        start_date: formatDateKey(day),
        end_date: formatDateKey(day),
      };
    case "Week": {
      const start = startOfWeek(day, firstDayOfWeek);
      const end = endOfWeek(day, firstDayOfWeek);
      return {
        start_date: formatDateKey(start),
        end_date: formatDateKey(end),
      };
    }
    case "Month": {
      const monthStart = startOfMonth(day);
      const monthEnd = endOfMonth(day);
      const gridStart = startOfWeek(monthStart, firstDayOfWeek);
      let gridEnd = endOfWeek(monthEnd, firstDayOfWeek);
      const daysInGrid =
        Math.floor((gridEnd.getTime() - gridStart.getTime()) / 86_400_000) + 1;

      if (daysInGrid < 42) {
        gridEnd = addDays(gridEnd, 7);
      }

      return {
        start_date: formatDateKey(gridStart),
        end_date: formatDateKey(gridEnd),
      };
    }
    case "List": {
      const end = addDays(day, 30);
      return {
        start_date: formatDateKey(day),
        end_date: formatDateKey(end),
      };
    }
    default:
      return {
        start_date: formatDateKey(day),
        end_date: formatDateKey(day),
      };
  }
}

export function resolveVisibleRangeFromSchedule(
  view: ScheduleView,
  selectedDate: Date,
  viewDates?: Date[] | null,
  firstDayOfWeek = 0,
): CalendarVisibleRange {
  if (viewDates?.length) {
    return {
      start_date: formatDateKey(viewDates[0]),
      end_date: formatDateKey(viewDates[viewDates.length - 1]),
    };
  }

  return buildVisibleRange(view, selectedDate, firstDayOfWeek);
}
