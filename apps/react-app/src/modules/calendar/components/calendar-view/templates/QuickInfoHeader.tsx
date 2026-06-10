import { FiEdit, FiInfo } from "react-icons/fi";
import type { ScheduleVisit } from "../../../types";
import { hasEventSubject } from "../../../utils/calendar-events-mapper";

function parseScheduleVisitFromQuickInfo(
  data: Record<string, unknown>,
): ScheduleVisit {
  return data as unknown as ScheduleVisit;
}

export function QuickInfoHeader(data: Record<string, unknown>): JSX.Element {
  const visit = parseScheduleVisitFromQuickInfo(data);

  return (
    <div className="calendar-quick-info-header">
      {hasEventSubject(visit.Subject) ? (
        <div className="calendar-quick-info-header__title">{visit.Subject.trim()}</div>
      ) : null}
      <div className="calendar-quick-info-header__actions">
        <button
          type="button"
          className="calendar-quick-info-header__icon"
          aria-label="Edit"
        >
          <FiEdit className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          className="calendar-quick-info-header__icon"
          aria-label="Info"
        >
          <FiInfo className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
