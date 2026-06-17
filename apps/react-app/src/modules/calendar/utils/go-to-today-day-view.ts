import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import type { DayViewOrientation } from "../types";
import { startOfDay } from "./date-helpers";
import { type ScheduleView } from "./schedule-view";
import { goToDayView } from "./go-to-day-view";

export function goToTodayDayView(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
  setCurrentView: (view: ScheduleView) => void,
  setSelectedDate: (date: Date) => void,
  dayViewOrientation: DayViewOrientation,
  syncVisibleRange: () => void,
): void {
  goToDayView(
    scheduleRef,
    setCurrentView,
    setSelectedDate,
    dayViewOrientation,
    syncVisibleRange,
    startOfDay(new Date()),
  );
}
