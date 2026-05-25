import { useEffect } from "react";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import { appendMonthDayEventCount } from "../utils/month-day-badge";
import { visitDayKey } from "../utils/date-helpers";
import type { ScheduleView } from "../utils/schedule-view";

export function useMonthDayBadges(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
  {
    currentView,
    eventCountByDay,
    isRtl,
    selectedDate,
    syncfusionLocale,
  }: {
    currentView: ScheduleView;
    eventCountByDay: Map<string, number>;
    isRtl: boolean;
    selectedDate: Date;
    syncfusionLocale: string;
  },
) {
  useEffect(() => {
    if (currentView !== "Month") return;

    const schedule = scheduleRef.current;
    const scheduleElement = schedule?.element;
    if (!schedule || !scheduleElement) return;

    scheduleElement
      .querySelectorAll(".e-month-view .e-work-cells .e-date-header")
      .forEach((dateHeader) => {
        const cell = dateHeader.closest(".e-work-cells") as HTMLElement | null;
        if (!cell) return;

        const cellDetails = schedule.getCellDetails(cell);
        if (!cellDetails?.startTime) {
          appendMonthDayEventCount(dateHeader, 0, isRtl);
          return;
        }

        const count = eventCountByDay.get(visitDayKey(new Date(cellDetails.startTime))) ?? 0;
        appendMonthDayEventCount(dateHeader, count, isRtl);
      });
  }, [currentView, eventCountByDay, isRtl, selectedDate, syncfusionLocale, scheduleRef]);
}
