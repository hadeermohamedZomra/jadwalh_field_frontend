import { useEffect } from "react";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import { scheduleMonthDayEventCountSync } from "../utils/month-day-badge";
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

    scheduleMonthDayEventCountSync(schedule, eventCountByDay, isRtl);
  }, [currentView, eventCountByDay, isRtl, selectedDate, syncfusionLocale, scheduleRef]);
}
