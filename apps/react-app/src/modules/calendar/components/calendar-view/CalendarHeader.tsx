import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiFilter, FiMoreHorizontal, FiEye, FiEyeOff, FiBriefcase } from "react-icons/fi";
import { HiOutlineWrenchScrewdriver } from "react-icons/hi2";
import type { IconType } from "react-icons";
import type { IntlShape } from "react-intl";
import {
  countActiveCalendarFilters,
  type CalendarAppliedFilters,
} from "../../types";
import type { QuickCreateMode } from "../quick-create/types";
import {
  CalendarToolbarButton,
  calendarToolbarButtonClass,
} from "./CalendarToolbarButton";
import { CalendarFilterPopover } from "./CalendarFilterPopover";

interface CalendarHeaderProps {
  formatMessage: IntlShape["formatMessage"];
  showUnscheduled: boolean;
  toggleUnscheduled: () => void;
  toggleLabel: string;
  appliedFilters: CalendarAppliedFilters;
  onApplyFilters: (filters: CalendarAppliedFilters) => void;
  onClearFilters: () => void;
  onCreateClick?: (
    mode: QuickCreateMode,
    anchorLeft: number,
    anchorTop: number,
  ) => void;
}

const CREATE_MENU_WIDTH = 235;

const CREATE_MENU_OPTIONS: Array<{
  mode: QuickCreateMode;
  labelId: string;
  icon: IconType;
}> = [
  { mode: "job", labelId: "sidebar.jobs", icon: HiOutlineWrenchScrewdriver },
  { mode: "request", labelId: "calendar.quickCreate.tabRequest", icon: FiBriefcase },
];

export function CalendarHeader({
  formatMessage,
  showUnscheduled,
  toggleUnscheduled,
  toggleLabel,
  appliedFilters,
  onApplyFilters,
  onClearFilters,
  onCreateClick,
}: CalendarHeaderProps) {
  const moreActionsButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  const activeFilterCount = countActiveCalendarFilters(appliedFilters);

  const toggleFilter = () => {
    setIsFilterOpen((open) => !open);
  };

  const closeCreateMenu = () => {
    setIsCreateMenuOpen(false);
  };

  const toggleCreateMenu = () => {
    setIsCreateMenuOpen((open) => !open);
  };

  const handleCreateOptionClick = (mode: QuickCreateMode) => {
    if (!onCreateClick) return;
    const rect = moreActionsButtonRef.current?.getBoundingClientRect();
    const left = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const top = rect ? rect.bottom : 80;
    closeCreateMenu();
    onCreateClick(mode, left, top);
  };

  useEffect(() => {
    if (!isCreateMenuOpen) return;

    const updatePosition = () => {
      const anchor = moreActionsButtonRef.current;
      if (!anchor) return;

      const rect = anchor.getBoundingClientRect();
      const menuWidth = CREATE_MENU_WIDTH;
      const margin = 8;
      let left = rect.right - menuWidth;
      left = Math.max(margin, Math.min(left, window.innerWidth - menuWidth - margin));

      setMenuPosition({
        top: rect.bottom + margin,
        left,
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isCreateMenuOpen]);

  useEffect(() => {
    if (!isCreateMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (moreActionsButtonRef.current?.contains(target)) return;
      closeCreateMenu();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCreateMenu();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCreateMenuOpen]);

  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h1 className="shrink-0 text-[18px] font-semibold text-foreground">
        {formatMessage({ id: "calendar.title" })}
      </h1>

      <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
        <CalendarToolbarButton
          ref={filterButtonRef}
          variant={activeFilterCount > 0 ? "activeFilter" : "default"}
          aria-expanded={isFilterOpen}
          aria-haspopup="dialog"
          onClick={toggleFilter}
          className="relative shrink-0 px-2.5 sm:px-3 md:min-w-[88px]"
        >
          <FiFilter className="h-[18px] w-[18px] shrink-0" aria-hidden />
          <span className="hidden md:inline">
            {formatMessage({ id: "calendar.toolbar.filter" })}
          </span>
          {activeFilterCount > 0 ? (
            <span className="grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full bg-[#4F46E5] px-1 text-[10px] font-semibold leading-none text-white tabular-nums">
              {activeFilterCount}
            </span>
          ) : null}
        </CalendarToolbarButton>

        <CalendarFilterPopover
          isOpen={isFilterOpen}
          anchorRef={filterButtonRef}
          appliedFilters={appliedFilters}
          formatMessage={formatMessage}
          onClose={() => setIsFilterOpen(false)}
          onApply={onApplyFilters}
          onClear={onClearFilters}
        />

        {onCreateClick ? (
          <CalendarToolbarButton
            ref={moreActionsButtonRef}
            aria-expanded={isCreateMenuOpen}
            aria-haspopup="menu"
            onClick={toggleCreateMenu}
            className="shrink-0 px-2.5 sm:px-3 md:min-w-[139px]"
          >
            <FiMoreHorizontal className="h-[18px] w-[18px] shrink-0" aria-hidden />
            <span className="hidden md:inline">
              {formatMessage({ id: "calendar.toolbar.moreActions" })}
            </span>
          </CalendarToolbarButton>
        ) : (
          <CalendarToolbarButton className="shrink-0 px-2.5 sm:px-3 md:min-w-[139px]">
            <FiMoreHorizontal className="h-[18px] w-[18px] shrink-0" aria-hidden />
            <span className="hidden md:inline">
              {formatMessage({ id: "calendar.toolbar.moreActions" })}
            </span>
          </CalendarToolbarButton>
        )}

        {isCreateMenuOpen && onCreateClick
          ? createPortal(
              <div
                ref={menuRef}
                role="menu"
                aria-label={formatMessage({ id: "calendar.toolbar.createNew" })}
                className="fixed z-[220] w-[235px] overflow-hidden rounded-lg border border-[#D1D5DB] bg-white py-1 shadow-lg"
                style={{ top: menuPosition.top, left: menuPosition.left }}
              >
                <div className="px-4 pb-2 pt-3 text-[14px] text-[#6B7280]">
                  {formatMessage({ id: "calendar.toolbar.createNew" })}
                </div>
                {CREATE_MENU_OPTIONS.map((option) => {
                  const Icon = option.icon;

                  return (
                    <button
                      key={option.mode}
                      type="button"
                      role="menuitem"
                      onClick={() => handleCreateOptionClick(option.mode)}
                      className={calendarToolbarButtonClass.menuItem}
                    >
                      <Icon className="h-[20px] w-[20px] shrink-0" aria-hidden />
                      <span>{formatMessage({ id: option.labelId })}</span>
                    </button>
                  );
                })}
              </div>,
              document.body,
            )
          : null}

        <CalendarToolbarButton onClick={toggleUnscheduled} className="shrink-0">
          {showUnscheduled ? (
            <FiEyeOff className="h-[18px] w-[18px] shrink-0" aria-hidden />
          ) : (
            <FiEye className="h-[18px] w-[18px] shrink-0" aria-hidden />
          )}
          <span className="hidden lg:inline">{toggleLabel}</span>
        </CalendarToolbarButton>
      </div>
    </div>
  );
}
