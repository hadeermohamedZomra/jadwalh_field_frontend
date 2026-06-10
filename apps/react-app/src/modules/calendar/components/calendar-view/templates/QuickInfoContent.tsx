import { FiUser } from "react-icons/fi";
import { SyncfusionCheckbox } from "@jadwalh-field/ui";
import type { ScheduleVisit } from "../../../types";
import type { IntlShape } from "react-intl";

function parseScheduleVisitFromQuickInfo(
  data: Record<string, unknown>,
): ScheduleVisit {
  return data as unknown as ScheduleVisit;
}

function formatQuickInfoDateTime(
  date: Date,
  formatDate: (value: Date, opts: Intl.DateTimeFormatOptions) => string,
): string {
  return formatDate(date, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    numberingSystem: "latn",
  });
}

export function createQuickInfoContent(
  formatDate: IntlShape["formatDate"],
  isRtl: boolean,
): (data: Record<string, unknown>) => JSX.Element {
  return (data: Record<string, unknown>) => {
    const visit = parseScheduleVisitFromQuickInfo(data);

    return (
      <div className="calendar-quick-info-content">
        <div className="calendar-quick-info-completed">
          <SyncfusionCheckbox
            checked={Boolean(visit.IsCompleted)}
            label="Completed"
            className="calendar-quick-info-completed-checkbox"
            enableRtl={isRtl}
          />
        </div>

        <div className="calendar-quick-info-section">
          <div className="calendar-quick-info-section-label">Details</div>
          {visit.RequesterName ? (
            <div className="calendar-quick-info-section-value calendar-quick-info-section-value--strong">
              {visit.RequesterName}
            </div>
          ) : null}
          {visit.DetailsMessage ? (
            <div className="calendar-quick-info-section-value">
              {visit.DetailsMessage}
            </div>
          ) : null}
        </div>

        <div className="calendar-quick-info-section">
          <div className="calendar-quick-info-section-label">Starts</div>
          <div className="calendar-quick-info-section-value">
            {formatQuickInfoDateTime(visit.StartTime, formatDate)}
          </div>
        </div>

        <div className="calendar-quick-info-section">
          <div className="calendar-quick-info-section-label">Ends</div>
          <div className="calendar-quick-info-section-value">
            {formatQuickInfoDateTime(visit.EndTime, formatDate)}
          </div>
        </div>

        {visit.Assignees?.length ? (
          <div className="calendar-quick-info-section">
            <div className="calendar-quick-info-section-label">Assigned to</div>
            {visit.Assignees.map((assignee) => (
              <div key={assignee} className="calendar-quick-info-assignee">
                <FiUser className="h-4 w-4 shrink-0" aria-hidden />
                <span>{assignee}</span>
              </div>
            ))}
          </div>
        ) : null}

        {visit.Location ? (
          <div className="calendar-quick-info-section">
            <div className="calendar-quick-info-section-label">Location</div>
            <div className="calendar-quick-info-section-value">{visit.Location}</div>
          </div>
        ) : null}
      </div>
    );
  };
}

// QuickInfoFooter component removed to satisfy fast refresh - inlined in CalendarScheduleSurface
