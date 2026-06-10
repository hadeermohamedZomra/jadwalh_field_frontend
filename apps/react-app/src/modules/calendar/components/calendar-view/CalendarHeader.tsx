import { useRef, useState } from "react";
import { FiFilter, FiMoreHorizontal, FiEye, FiEyeOff, FiPlus } from "react-icons/fi";
import type { IntlShape } from "react-intl";
import {
  countActiveCalendarFilters,
  type CalendarAppliedFilters,
} from "../../types";
import { CalendarFilterPopover } from "./CalendarFilterPopover";

interface CalendarHeaderProps {
  formatMessage: IntlShape["formatMessage"];
  showUnscheduled: boolean;
  toggleUnscheduled: () => void;
  toggleLabel: string;
  appliedFilters: CalendarAppliedFilters;
  onApplyFilters: (filters: CalendarAppliedFilters) => void;
  onClearFilters: () => void;
  onAddClick?: (anchorLeft: number, anchorTop: number) => void;
}

export function CalendarHeader({
  formatMessage,
  showUnscheduled,
  toggleUnscheduled,
  toggleLabel,
  appliedFilters,
  onApplyFilters,
  onClearFilters,
  onAddClick,
}: CalendarHeaderProps) {
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const activeFilterCount = countActiveCalendarFilters(appliedFilters);

  const handleAddClick = () => {
    if (!onAddClick) return;
    const rect = addButtonRef.current?.getBoundingClientRect();
    const left = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const top = rect ? rect.bottom : 80;
    onAddClick(left, top);
  };

  const toggleFilter = () => {
    setIsFilterOpen((open) => !open);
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
          ref={filterButtonRef}
          type="button"
          aria-expanded={isFilterOpen}
          aria-haspopup="dialog"
          onClick={toggleFilter}
          className={`relative flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium shadow-sm transition-colors ${
            activeFilterCount > 0
              ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]"
              : "border-[#D1D5DB] bg-white text-foreground hover:bg-[#F9FAFB]"
          }`}
        >
          <FiFilter className="h-4 w-4 shrink-0" aria-hidden />
          <span className="hidden md:inline">
            {formatMessage({ id: "calendar.toolbar.filter" })}
          </span>
          {activeFilterCount > 0 ? (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1D4ED8] px-1 text-[10px] font-semibold leading-none text-white">
              {activeFilterCount}
            </span>
          ) : null}
        </button>

        <CalendarFilterPopover
          isOpen={isFilterOpen}
          anchorRef={filterButtonRef}
          appliedFilters={appliedFilters}
          formatMessage={formatMessage}
          onClose={() => setIsFilterOpen(false)}
          onApply={onApplyFilters}
          onClear={onClearFilters}
        />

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
