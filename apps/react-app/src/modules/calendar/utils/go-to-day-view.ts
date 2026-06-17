import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import type { DayViewOrientation } from "../types";
import { startOfDay } from "./date-helpers";
import { toSyncfusionView, type ScheduleView } from "./schedule-view";

export function goToDayView(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
  setCurrentView: (view: ScheduleView) => void,
  setSelectedDate: (date: Date) => void,
  dayViewOrientation: DayViewOrientation,
  syncVisibleRange: () => void,
  date: Date,
): void {
  const targetDay = startOfDay(date);
  setSelectedDate(targetDay);
  setCurrentView("Day");

  const schedule = scheduleRef.current;
  if (!schedule) {
    requestAnimationFrame(() => syncVisibleRange());
    return;
  }

  const dayView = toSyncfusionView("Day", dayViewOrientation);
  schedule.changeView(dayView);
  schedule.changeDate(targetDay);
  requestAnimationFrame(() => syncVisibleRange());
}
