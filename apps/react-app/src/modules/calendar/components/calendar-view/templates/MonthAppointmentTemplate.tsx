import type { ScheduleVisit } from "../../../types";
import { hasEventSubject } from "../../../utils/calendar-events-mapper";
import { formatEventCardSecondaryLine } from "../../../utils/appointment-dom";
import { isInvoiceReminderVisit } from "../../../types";
import type { IntlShape } from "react-intl";

export function createMonthAppointmentTemplate(
  formatDate: IntlShape["formatDate"],
): (data: Record<string, unknown>) => JSX.Element {
  return (data: Record<string, unknown>) => {
    const visit = data as unknown as ScheduleVisit;

    if (isInvoiceReminderVisit(visit)) {
      const jobNumber = visit.Reminder?.jobNumber;
      const title = hasEventSubject(visit.Subject)
        ? visit.Subject.trim()
        : jobNumber
          ? `Invoice #${jobNumber}`
          : "Invoice reminder";

      return (
        <div className="calendar-month-appointment__content calendar-month-invoice-reminder__content">
          <div className="calendar-month-appointment__line">{title}</div>
          {visit.RequesterName ? (
            <div className="calendar-month-appointment__line">{visit.RequesterName}</div>
          ) : null}
        </div>
      );
    }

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
