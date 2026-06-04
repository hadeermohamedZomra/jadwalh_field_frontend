import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import type { DayViewOrientation } from "../types";
import { startOfDay } from "./date-helpers";
import { toSyncfusionView, type ScheduleView } from "./schedule-view";

export function goToTodayDayView(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
  setCurrentView: (view: ScheduleView) => void,
  setSelectedDate: (date: Date) => void,
  dayViewOrientation: DayViewOrientation,
  syncVisibleRange: () => void,
): void {
  const today = startOfDay(new Date());
  setSelectedDate(today);
  setCurrentView("Day");

  const schedule = scheduleRef.current;
  if (!schedule) {
    requestAnimationFrame(() => syncVisibleRange());
    return;
  }

  const dayView = toSyncfusionView("Day", dayViewOrientation);
  schedule.changeView(dayView);
  schedule.changeDate(today);
  requestAnimationFrame(() => syncVisibleRange());
}
