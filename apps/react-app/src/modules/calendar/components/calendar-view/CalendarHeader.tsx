import { useRef } from "react";
import { FiFilter, FiMoreHorizontal, FiEye, FiEyeOff, FiPlus } from "react-icons/fi";
import type { IntlShape } from "react-intl";

interface CalendarHeaderProps {
  formatMessage: IntlShape["formatMessage"];
  showUnscheduled: boolean;
  toggleUnscheduled: () => void;
  toggleLabel: string;
  onAddClick?: (anchorLeft: number, anchorTop: number) => void;
}

export function CalendarHeader({
  formatMessage,
  showUnscheduled,
  toggleUnscheduled,
  toggleLabel,
  onAddClick,
}: CalendarHeaderProps) {
  const addButtonRef = useRef<HTMLButtonElement>(null);

  const handleAddClick = () => {
    if (!onAddClick) return;
    const rect = addButtonRef.current?.getBoundingClientRect();
    const left = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const top = rect ? rect.bottom : 80;
    onAddClick(left, top);
  };

  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h1 className="shrink-0 text-xl font-semibold text-foreground">
        {formatMessage({ id: "calendar.title" })}
      </h1>

      <div className="flex items-center gap-2">
        {/* Add button */}
        {onAddClick && (
          <button
            ref={addButtonRef}
            type="button"
            onClick={handleAddClick}
            aria-label={formatMessage({ id: "calendar.quickCreate.addButton" })}
            className="app-btn-focus-ring-primary flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground shadow-sm hover:opacity-90 transition-opacity"
          >
            <FiPlus className="h-4 w-4 shrink-0" aria-hidden />
            <span className="hidden sm:inline">
              {formatMessage({ id: "calendar.quickCreate.addButton" })}
            </span>
          </button>
        )}

        {/* Filter */}
        <button
          type="button"
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-foreground shadow-sm hover:bg-[#F9FAFB] transition-colors"
        >
          <FiFilter className="h-4 w-4 shrink-0" aria-hidden />
          <span className="hidden md:inline">
            {formatMessage({ id: "calendar.toolbar.filter" })}
          </span>
        </button>

        {/* More Actions */}
        <button
          type="button"
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-foreground shadow-sm hover:bg-[#F9FAFB] transition-colors"
        >
          <FiMoreHorizontal className="h-4 w-4 shrink-0" aria-hidden />
          <span className="hidden md:inline">
            {formatMessage({ id: "calendar.toolbar.moreActions" })}
          </span>
        </button>

        {/* Toggle Unscheduled */}
        <button
          type="button"
          onClick={toggleUnscheduled}
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-foreground shadow-sm hover:bg-[#F9FAFB] transition-colors"
        >
          {showUnscheduled ? (
            <FiEyeOff className="h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <FiEye className="h-4 w-4 shrink-0" aria-hidden />
          )}
          <span className="hidden lg:inline">{toggleLabel}</span>
        </button>
      </div>
    </div>
  );
}
