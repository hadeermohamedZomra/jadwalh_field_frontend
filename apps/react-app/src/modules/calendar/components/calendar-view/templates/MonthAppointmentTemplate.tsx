import type { ScheduleVisit } from "../../../types";
import { hasEventSubject } from "../../../utils/calendar-events-mapper";
import { formatEventCardSecondaryLine } from "../../../utils/appointment-dom";
import type { IntlShape } from "react-intl";

export function createMonthAppointmentTemplate(
  formatDate: IntlShape["formatDate"],
): (data: Record<string, unknown>) => JSX.Element {
  return (data: Record<string, unknown>) => {
    const visit = data as unknown as ScheduleVisit;
    const timeLabel = formatDate(visit.StartTime, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      numberingSystem: "latn",
    });

    return (
      <div className="calendar-month-appointment__content">
        {hasEventSubject(visit.Subject) ? (
          <div className="calendar-month-appointment__line">{visit.Subject.trim()}</div>
        ) : null}
        <div className="calendar-month-appointment__line">
          {formatEventCardSecondaryLine(timeLabel, visit.RequesterName)}
        </div>
      </div>
    );
  };
}
