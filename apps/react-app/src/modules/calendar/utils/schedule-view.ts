import type { DayViewOrientation } from "../types";

export type ScheduleView = "Day" | "Week" | "Month" | "List";

export function isScheduleView(value: string | undefined): value is ScheduleView {
  return value === "Day" || value === "Week" || value === "Month" || value === "List";
}

export function normalizeScheduleView(view: string | undefined): ScheduleView | undefined {
  if (view === "TimelineDay") return "Day";
  if (view === "Agenda") return "List";
  if (isScheduleView(view)) return view;
  return undefined;
}

export function usesTimelineDayView(
  dayViewOrientation: DayViewOrientation,
): boolean {
  return dayViewOrientation === "vertical";
}

export function toSyncfusionView(
  view: ScheduleView,
  dayViewOrientation: DayViewOrientation,
): string {
  if (view === "Day" && usesTimelineDayView(dayViewOrientation)) {
    return "TimelineDay";
  }
  if (view === "List") {
    return "Agenda";
  }
  return view;
}
