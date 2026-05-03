import { useState, useRef, useEffect } from "react";
import { preserveScrollAroundAnchor } from "./preserveScrollAroundAnchor";
import type { MouseEvent as ReactMouseEvent } from "react";
import { FiChevronDown, FiX } from "react-icons/fi";
import { useIntl } from "react-intl";
import {
  parseMinWidthPx,
  useFilterDropdownFixedStyle,
} from "./useFilterDropdownPosition";

export interface FilterSelectOption {
  value: string;
  /** Shown in the dropdown list */
  label: string;
  /** If set, shown in the closed trigger when this option is selected (defaults to `label`) */
  triggerLabel?: string;
  /**
   * When set with `triggerLabel`, the list row lays out name + count in document order
   * (LTR: name then count; RTL: name at inline-end, count toward inline-start).
   */
  count?: number;
  /** When true, the row is visible but not selectable (e.g. placeholder label). */
  disabled?: boolean;
}

export interface FilterSelectProps {
  options: FilterSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /**
   * When false, hides the trailing clear (X) control.
   * Use for filters where empty string is a real choice (e.g. “All”) rather than “no selection”.
   */
  clearable?: boolean;
  className?: string;
  /** Min width of the dropdown list (e.g. "200px"). Lets the trigger be narrower than the list. */
  dropdownMinWidth?: string;
  /** When true, shows a search field in the dropdown and filters options by label. */
  searchable?: boolean;
  /** Placeholder for the in-dropdown search input (only when `searchable`). */
  searchInputPlaceholder?: string;
  /** Shown when there are no options, or search yields no matches (only when `searchable` or list is empty). */
  emptyListMessage?: string;
}

/**
 * Lightweight filter dropdown with content-hugging width.
 * Styled for filter toolbars: 30px height, 8px radius, border #D1D5DB, shadow-sm.
 */
function optionMatchesQuery(
  option: FilterSelectOption,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (q === "") return true;
  const label = (option.label ?? "").toLowerCase();
  const trigger = (option.triggerLabel ?? "").toLowerCase();
  return label.includes(q) || trigger.includes(q);
}

export function FilterSelect({
  options,
  value,
  onChange,
  placeholder = "Select",
  clearable = true,
  className = "",
  dropdownMinWidth,
  searchable = false,
  searchInputPlaceholder = "",
  emptyListMessage,
}: FilterSelectProps) {
  const [open, setOpen] = useState(false);
  const [listSearch, setListSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listSearchInputRef = useRef<HTMLInputElement>(null);
  const intl = useIntl();
  const minMenuPx = parseMinWidthPx(dropdownMinWidth);
  const menuFixedStyle = useFilterDropdownFixedStyle(
    open,
    containerRef,
    minMenuPx,
  );

  const selected = options.find((o) => o.value === value);
  const displayText =
    selected != null ? (selected.triggerLabel ?? selected.label) : placeholder;
  const normalizedValue = value == null ? "" : String(value);
  const hasValue = clearable && normalizedValue !== "";
  const isPlaceholderDisplay = !selected;

  const clearSelection = (e: ReactMouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    preserveScrollAroundAnchor(containerRef.current, () => {
      onChange("");
      setOpen(false);
    });
    requestAnimationFrame(() => {
      triggerRef.current?.focus({ preventScroll: true });
    });
  };

  const toggleOpen = () => setOpen((prev) => !prev);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) {
      setListSearch("");
      return;
    }
    if (searchable) {
      requestAnimationFrame(() => {
        listSearchInputRef.current?.focus({ preventScroll: true });
      });
    }
  }, [open, searchable]);

  const selectableOptions = searchable
    ? options.filter((o) => optionMatchesQuery(o, listSearch))
    : options;

  const renderOptionRows = (opts: FilterSelectOption[]) =>
    opts.map((option) => {
      const isDisabled = option.disabled === true;
      return (
        <li
          key={option.value}
          role="option"
          aria-selected={option.value === value}
          aria-disabled={isDisabled}
          onClick={() => {
            if (isDisabled) return;
            preserveScrollAroundAnchor(containerRef.current, () => {
              onChange(option.value);
              setOpen(false);
            });
            requestAnimationFrame(() => {
              triggerRef.current?.focus({ preventScroll: true });
            });
          }}
          className={`px-3 py-1.5 text-sm select-none min-w-0 ${
            isDisabled
              ? "cursor-not-allowed text-gray-400 bg-gray-50/80"
              : `cursor-pointer hover:bg-gray-50 ${
                  option.value === value
                    ? "font-medium text-gray-900"
                    : "text-label"
                }`
          }`}
        >
          {typeof option.count === "number" &&
          option.triggerLabel !== undefined ? (
            <span className="flex min-w-0 w-full items-center justify-start gap-1.5">
              <span className="min-w-0 shrink truncate" dir="auto">
                {option.triggerLabel}
              </span>
              <span className="shrink-0 tabular-nums" dir="ltr">{`(${option.count})`}</span>
            </span>
          ) : (
            option.label
          )}
        </li>
      );
    });

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <div className="relative flex h-[30px] w-full max-w-full items-stretch rounded-lg border border-border bg-background shadow-sm transition-colors hover:border-gray-400">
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
          onClick={() => {
            toggleOpen();
          }}
          className="flex h-full shrink-0 cursor-pointer items-center pe-2 ps-0 text-gray-400 hover:text-gray-600"
        >
          <FiChevronDown
            size={16}
            className={`shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </span>
      </div>

      {open && searchable && (
        <div
          className="fixed flex min-w-0 flex-col overflow-hidden border border-border bg-background shadow-md rounded-lg overscroll-contain"
          style={menuFixedStyle}
        >
          <div className="shrink-0 border-b border-border px-2 py-2">
            <input
              ref={listSearchInputRef}
              type="search"
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setOpen(false);
                  requestAnimationFrame(() => {
                    triggerRef.current?.focus({ preventScroll: true });
                  });
                }
              }}
              placeholder={searchInputPlaceholder}
              className="h-[30px] w-full rounded-md border border-border bg-background px-2.5 text-sm text-label placeholder:text-gray-400 outline-none focus:border-gray-400"
              aria-label={searchInputPlaceholder || placeholder}
            />
          </div>
          {selectableOptions.length === 0 ? (
            <div className="px-3 py-4 text-center text-sm text-gray-500">
              {emptyListMessage ?? ""}
            </div>
          ) : (
            <ul
              role="listbox"
              className="min-h-0 flex-1 list-none overflow-x-hidden overflow-y-auto py-1"
            >
              {renderOptionRows(selectableOptions)}
            </ul>
          )}
        </div>
      )}

      {open && !searchable && (
        <ul
          role="listbox"
          className="fixed min-w-0 bg-background border border-border rounded-lg shadow-md py-1 overflow-x-hidden overflow-y-auto overscroll-contain"
          style={menuFixedStyle}
        >
          {renderOptionRows(selectableOptions)}
        </ul>
      )}
    </div>
  );
}
