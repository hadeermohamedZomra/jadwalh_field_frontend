import { useEffect } from "react";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import type { DayViewOrientation } from "../types";
import type { ScheduleView } from "../utils/schedule-view";
import { goToTodayDayView } from "../utils/go-to-today-day-view";

export function useCalendarTodayButton(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
  {
    setCurrentView,
    setSelectedDate,
    dayViewOrientation,
    syncVisibleRange,
    layoutDependency,
  }: {
    setCurrentView: (view: ScheduleView) => void;
    setSelectedDate: (date: Date) => void;
    dayViewOrientation: DayViewOrientation;
    syncVisibleRange: () => void;
    layoutDependency?: unknown;
  },
) {
  useEffect(() => {
    const scheduleElement = scheduleRef.current?.element;
    if (!scheduleElement) {
      return;
    }

    const handleTodayClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest(".e-today")) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      goToTodayDayView(
        scheduleRef,
        setCurrentView,
        setSelectedDate,
        dayViewOrientation,
        syncVisibleRange,
      );
    };

    scheduleElement.addEventListener("click", handleTodayClick, true);

    return () => {
      scheduleElement.removeEventListener("click", handleTodayClick, true);
    };
  }, [
    scheduleRef,
    setCurrentView,
    setSelectedDate,
    dayViewOrientation,
    syncVisibleRange,
    layoutDependency,
  ]);
}
