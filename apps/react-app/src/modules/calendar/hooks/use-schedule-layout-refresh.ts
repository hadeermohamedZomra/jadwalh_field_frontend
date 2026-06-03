import { useEffect, useRef } from "react";
import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";

/**
 * Re-renders schedule events when the schedule host resizes (e.g. unscheduled panel
 * toggled). Syncfusion month view sets inline appointment widths from cellWidth at
 * render time; without a refresh, events keep the old width after layout changes.
 */
export function useScheduleLayoutRefresh(
  scheduleRef: React.RefObject<ScheduleComponent | null>,
  layoutDependency?: unknown,
) {
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const schedule = scheduleRef.current;
    if (!schedule) return;

    const host = schedule.element?.closest(
      ".calendar-schedule-host",
    ) as HTMLElement | null;
    if (!host) return;

    const refresh = () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = window.setTimeout(() => {
        scheduleRef.current?.refreshEvents();
        refreshTimerRef.current = null;
      }, 50);
    };

    const observer = new ResizeObserver(refresh);
    observer.observe(host);
    refresh();

    return () => {
      observer.disconnect();
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, [scheduleRef, layoutDependency]);
}
