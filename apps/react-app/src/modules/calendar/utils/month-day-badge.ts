import type { ScheduleComponent } from "@syncfusion/ej2-react-schedule";
import type { ScheduleVisit } from "../types";
import { addDays, startOfDay, visitDayKey } from "./date-helpers";

export function buildEventCountByDay(visits: ScheduleVisit[]): Map<string, number> {
  const counts = new Map<string, number>();

  visits.forEach((visit) => {
    const key = visitDayKey(new Date(visit.StartTime));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });

  return counts;
}

export function appendMonthDayEventCount(
  dateHeader: Element,
  count: number,
  isRtl: boolean,
): void {
  dateHeader.querySelector(".calendar-day-event-count")?.remove();

  if (count <= 0) return;

  const visitLabel = isRtl
    ? count === 1
      ? "زيارة"
      : "زيارات"
    : count === 1
      ? "visit"
      : "visits";

  const badge = document.createElement("span");
  badge.className = "calendar-day-event-count";
  badge.setAttribute("aria-hidden", "true");

  const countValue = document.createElement("span");
  countValue.className = "calendar-day-event-count__value";
  countValue.textContent = String(count);

  const countLabel = document.createElement("span");
  countLabel.className = "calendar-day-event-count__label";
  countLabel.textContent = visitLabel;

  badge.append(countValue, countLabel);
  dateHeader.appendChild(badge);
}

export function resolveMonthDayEventCount(
  schedule: ScheduleComponent | null | undefined,
  eventCountByDay: Map<string, number>,
  date: Date,
): number {
  const dayStart = startOfDay(date);
  const dayKey = visitDayKey(dayStart);

  if (schedule) {
    try {
      const events = schedule.getEvents(dayStart, addDays(dayStart, 1)) as ScheduleVisit[];
      return events.filter((event) => visitDayKey(new Date(event.StartTime)) === dayKey).length;
    } catch {
      // Fall back to the React data snapshot when Syncfusion is between render passes.
    }
  }

  return eventCountByDay.get(dayKey) ?? 0;
}

export function syncMonthDayEventCounts(
  schedule: ScheduleComponent | null | undefined,
  eventCountByDay: Map<string, number>,
  isRtl: boolean,
): void {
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

      const count = resolveMonthDayEventCount(
        schedule,
        eventCountByDay,
        new Date(cellDetails.startTime),
      );
      appendMonthDayEventCount(dateHeader, count, isRtl);
    });
}

export function scheduleMonthDayEventCountSync(
  schedule: ScheduleComponent | null | undefined,
  eventCountByDay: Map<string, number>,
  isRtl: boolean,
): void {
  const run = () => syncMonthDayEventCounts(schedule, eventCountByDay, isRtl);

  run();
  window.requestAnimationFrame(run);
  window.setTimeout(run, 0);
  window.setTimeout(run, 50);
  window.setTimeout(run, 150);
}
