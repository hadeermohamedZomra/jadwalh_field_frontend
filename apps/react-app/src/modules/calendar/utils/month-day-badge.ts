import type { ScheduleVisit } from "../types";
import { visitDayKey } from "./date-helpers";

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
