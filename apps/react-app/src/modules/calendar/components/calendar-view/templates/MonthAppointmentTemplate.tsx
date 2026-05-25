import type { ScheduleVisit } from "../../../types";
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
    });

    return (
      <div className="calendar-month-appointment__content">
        <div className="calendar-month-appointment__line">{visit.Subject}</div>
        <div className="calendar-month-appointment__line">
          {formatEventCardSecondaryLine(timeLabel, visit.RequesterName)}
        </div>
      </div>
    );
  };
}
