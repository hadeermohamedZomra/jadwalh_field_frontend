import { useEffect } from "react";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import type { DayViewOrientation } from "../types";
import type { ScheduleView } from "../utils/schedule-view";
import { goToDayView } from "../utils/go-to-day-view";

const WEEK_HEADER_SELECTOR = ".e-week-view .e-date-header-wrap .e-header-cells";

export function useWeekHeaderDayNavigation(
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

    const handleHeaderClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const headerCell = target?.closest(WEEK_HEADER_SELECTOR);
      if (!headerCell) {
        return;
      }

      const schedule = scheduleRef.current;
      if (!schedule) {
        return;
      }

      const cellDetails = schedule.getCellDetails(headerCell as HTMLElement);
      if (!cellDetails?.startTime) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      goToDayView(
        scheduleRef,
        setCurrentView,
        setSelectedDate,
        dayViewOrientation,
        syncVisibleRange,
        new Date(cellDetails.startTime),
      );
    };

    scheduleElement.addEventListener("click", handleHeaderClick, true);

    return () => {
      scheduleElement.removeEventListener("click", handleHeaderClick, true);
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
