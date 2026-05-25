import { FiFilter, FiMoreHorizontal, FiEye, FiEyeOff } from "react-icons/fi";
import type { IntlShape } from "react-intl";

interface CalendarHeaderProps {
  formatMessage: IntlShape["formatMessage"];
  showUnscheduled: boolean;
  toggleUnscheduled: () => void;
  toggleLabel: string;
}

export function CalendarHeader({
  formatMessage,
  showUnscheduled,
  toggleUnscheduled,
  toggleLabel,
}: CalendarHeaderProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h1 className="text-xl font-semibold text-[#111827]">
        {formatMessage({ id: "calendar.title" })}
      </h1>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="flex h-8 items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] shadow-sm"
        >
          <FiFilter className="h-4 w-4 shrink-0" aria-hidden />
          {formatMessage({ id: "calendar.toolbar.filter" })}
        </button>
        <button
          type="button"
          className="flex h-8 items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] shadow-sm"
        >
          <FiMoreHorizontal className="h-4 w-4 shrink-0" aria-hidden />
          {formatMessage({ id: "calendar.toolbar.moreActions" })}
        </button>
        <button
          type="button"
          className="flex h-8 items-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#111827] shadow-sm"
          onClick={toggleUnscheduled}
        >
          {showUnscheduled ? (
            <FiEyeOff className="h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <FiEye className="h-4 w-4 shrink-0" aria-hidden />
          )}
          {toggleLabel}
        </button>
      </div>
    </div>
  );
}
