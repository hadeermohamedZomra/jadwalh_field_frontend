import { FiUser, FiMoreHorizontal } from "react-icons/fi";
import type { UnscheduledVisit } from "../../../types";
import { hasEventSubject } from "../../../utils/calendar-events-mapper";
import type { IntlShape } from "react-intl";

export function createUnscheduledVisitTemplate(
  formatMessage: IntlShape["formatMessage"],
  onItemClick?: (visit: UnscheduledVisit, event?: React.MouseEvent) => void,
): (data: Record<string, unknown>) => JSX.Element {
  return (data: Record<string, unknown>) => {
    const visit = data as unknown as UnscheduledVisit;

    return (
      <div
        className="calendar-unscheduled-card"
        role="button"
        tabIndex={0}
        onClick={(event) => onItemClick?.(visit, event)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onItemClick?.(visit);
          }
        }}
      >
        <div className="min-w-0 flex-1">
          {hasEventSubject(visit.Subject) ? (
            <div className="truncate text-xs font-medium text-[#111827]">
              {visit.Subject.trim()}
            </div>
          ) : null}
          <div className="mt-1 flex items-center gap-1 text-[10px] font-normal text-[#6B7280]">
            <FiUser className="h-3 w-3 shrink-0" aria-hidden />
            <span className="truncate">{visit.AssigneeName}</span>
          </div>
        </div>
        <button
          type="button"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#111827] hover:bg-[#F3F4F6]"
          aria-label={formatMessage({ id: "calendar.toolbar.moreActions" })}
          onClick={(event) => {
            event.stopPropagation();
            onItemClick?.(visit, event);
          }}
        >
          <FiMoreHorizontal className="h-4 w-4" aria-hidden />
        </button>
      </div>
    );
  };
}
