import { useCallback, useEffect, useRef, useState } from "react";
import { preserveScrollAroundAnchor } from "./preserveScrollAroundAnchor";
import type { MouseEvent as ReactMouseEvent } from "react";
import { FiChevronDown, FiX } from "react-icons/fi";
import { useIntl } from "react-intl";
import { FilterDatePicker } from "./FilterDatePicker";
import { getDisplayLocale } from "@jadwalh-field/utils";
import type { FilterSelectOption } from "./FilterSelect";
import { isInsideSyncfusionDatePickerPopup } from "./syncfusionDatePickerPopup";
import {
  parseMinWidthPx,
  useFilterDropdownFixedStyle,
  FILTER_DROPDOWN_MAX_HEIGHT,
} from "./useFilterDropdownPosition";

/** Room for preset list + custom start/end pickers without resizing the open menu. */
const CUSTOM_PANEL_RESERVE_PX = 200;
const MENU_MAX_HEIGHT_PX =
  FILTER_DROPDOWN_MAX_HEIGHT + CUSTOM_PANEL_RESERVE_PX;
const OPTIONS_LIST_MAX_HEIGHT_PX = FILTER_DROPDOWN_MAX_HEIGHT;

export interface DatePeriodFilterValue {
  /** Preset key; empty string means “All”. */
  period: string;
  /** ISO yyyy-mm-dd when `period` is `custom`. */
  from?: string;
  to?: string;
}

export interface FilterDatePeriodSelectProps {
  options: FilterSelectOption[];
  value: DatePeriodFilterValue;
  onChange: (value: DatePeriodFilterValue) => void;
  placeholder?: string;
  /** Preset value that enables the custom start/end pickers in the popover. */
  customPeriodValue?: string;
  className?: string;
  dropdownMinWidth?: string;
}

function isoDateToday(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatIsoForDisplay(iso: string, locale: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso.trim())) return iso;
  const d = new Date(`${iso.trim()}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(getDisplayLocale(locale), {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function FilterDatePeriodSelect({
  options,
  value,
  onChange,
  placeholder = "Date",
  customPeriodValue = "custom",
  className = "",
  dropdownMinWidth,
}: FilterDatePeriodSelectProps) {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const nestedDatePopupDepthRef = useRef(0);
  const minMenuPx = parseMinWidthPx(dropdownMinWidth);
  const isCustom = (value.period ?? "") === customPeriodValue;
  const menuMinWidthPx = Math.max(minMenuPx, 280);
  const menuFixedStyle = useFilterDropdownFixedStyle(
    open,
    anchorRef,
    menuMinWidthPx,
    {
      maxHeight: MENU_MAX_HEIGHT_PX,
      flipHeight: OPTIONS_LIST_MAX_HEIGHT_PX,
      menuRef: menuPanelRef,
      layoutDeps: [isCustom],
    },
  );

  const period = value.period ?? "";
  const today = isoDateToday();
  const fromIso = (isCustom ? value.from : "")?.trim() || today;
  const toIso = (isCustom ? value.to : "")?.trim() || today;

  /** Empty period = no filter; do not match the “All” option (also `value: ""`). */
  const selected =
    period !== "" ? options.find((o) => o.value === period) : undefined;
  const displayText = (() => {
    if (!selected) return placeholder;
    if (isCustom) {
      return `${formatIsoForDisplay(fromIso, intl.locale)} – ${formatIsoForDisplay(toIso, intl.locale)}`;
    }
    return selected.triggerLabel ?? selected.label;
  })();

  const hasValue = period !== "";
  const isPlaceholderDisplay = !hasValue;

  const applyPreset = (preset: string) => {
    if (preset === customPeriodValue) {
      onChange({ period: preset, from: today, to: today });
      return;
    }
    onChange({ period: preset, from: "", to: "" });
  };

  const clearSelection = (e: ReactMouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    preserveScrollAroundAnchor(containerRef.current, () => {
      onChange({ period: "", from: "", to: "" });
      setOpen(false);
    });
    requestAnimationFrame(() => {
      triggerRef.current?.focus({ preventScroll: true });
    });
  };

  const toggleOpen = () => setOpen((prev) => !prev);

  const handleNestedDatePopupOpenChange = useCallback((popupOpen: boolean) => {
    nestedDatePopupDepthRef.current = Math.max(
      0,
      nestedDatePopupDepthRef.current + (popupOpen ? 1 : -1),
    );
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (containerRef.current?.contains(target)) return;
      if (menuPanelRef.current?.contains(target)) return;
      if (nestedDatePopupDepthRef.current > 0) return;
      if (isInsideSyncfusionDatePickerPopup(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) nestedDatePopupDepthRef.current = 0;
  }, [open]);

  const startLabel = intl.formatMessage({
    id: "invoices.filter.datePeriod.startDate",
  });
  const endLabel = intl.formatMessage({
    id: "invoices.filter.datePeriod.endDate",
  });

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <div
        ref={anchorRef}
        className="relative flex h-[30px] w-full max-w-full items-stretch rounded-lg border border-border bg-background shadow-sm transition-colors hover:border-gray-400"
      >
        <button
          ref={triggerRef}
          type="button"
          onClick={toggleOpen}
          className="flex min-h-0 min-w-0 flex-1 items-center gap-1.5 ps-3 pe-1 text-sm text-label outline-none"
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <span
            className={`min-w-0 flex-1 truncate text-start ${isPlaceholderDisplay ? "opacity-60" : ""}`}
          >
            {displayText}
          </span>
        </button>
        {hasValue && (
          <button
            type="button"
            onClick={clearSelection}
            aria-label={intl.formatMessage({ id: "addRequest.clearSelection" })}
            className="flex h-full w-5 shrink-0 cursor-pointer items-center justify-center rounded-none text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <FiX size={10} aria-hidden />
          </button>
        )}
        <span
          role="presentation"
          onClick={toggleOpen}
          className="flex h-full shrink-0 cursor-pointer items-center pe-2 ps-0 text-gray-400 hover:text-gray-600"
        >
          <FiChevronDown
            size={16}
            className={`shrink-0 ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </span>
      </div>

      {open && menuFixedStyle ? (
        <div
          ref={menuPanelRef}
          className="fixed flex min-h-0 min-w-0 flex-col overflow-hidden border border-border bg-background shadow-md rounded-lg overscroll-contain"
          style={menuFixedStyle}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <ul
            role="listbox"
            className={`min-h-0 list-none overflow-x-hidden overflow-y-auto overscroll-contain py-1 ${
              isCustom ? "flex-1 shrink" : "shrink-0"
            }`}
            style={
              isCustom ? undefined : { maxHeight: OPTIONS_LIST_MAX_HEIGHT_PX }
            }
          >
            {options.map((option) => {
              const isSelected = option.value === period;
              return (
                <li
                  key={option.value === "" ? "__all__" : option.value}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    preserveScrollAroundAnchor(containerRef.current, () => {
                      applyPreset(option.value);
                      if (option.value !== customPeriodValue) {
                        setOpen(false);
                      }
                    });
                    requestAnimationFrame(() => {
                      triggerRef.current?.focus({ preventScroll: true });
                    });
                  }}
                  className={`px-3 py-1.5 text-sm cursor-pointer select-none hover:bg-gray-50 ${
                    isSelected ? "font-medium text-gray-900" : "text-label"
                  }`}
                >
                  {option.label}
                </li>
              );
            })}
          </ul>

          {isCustom && (
            <div className="shrink-0 border-t border-border px-3 py-2 flex flex-col gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted">{startLabel}</span>
                <FilterDatePicker
                  key="date-period-start"
                  value={fromIso}
                  maxDate={toIso}
                  clearable={false}
                  fullWidth
                  onPopupOpenChange={handleNestedDatePopupOpenChange}
                  onChange={(nextFrom) => {
                    if (!nextFrom) return;
                    const nextTo =
                      nextFrom > toIso ? nextFrom : toIso;
                    onChange({
                      period: customPeriodValue,
                      from: nextFrom,
                      to: nextTo,
                    });
                  }}
                  className="w-full"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted">{endLabel}</span>
                <FilterDatePicker
                  key="date-period-end"
                  value={toIso}
                  minDate={fromIso}
                  clearable={false}
                  fullWidth
                  onPopupOpenChange={handleNestedDatePopupOpenChange}
                  onChange={(nextTo) => {
                    if (!nextTo) return;
                    const nextFrom =
                      nextTo < fromIso ? nextTo : fromIso;
                    onChange({
                      period: customPeriodValue,
                      from: nextFrom,
                      to: nextTo,
                    });
                  }}
                  className="w-full"
                />
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
