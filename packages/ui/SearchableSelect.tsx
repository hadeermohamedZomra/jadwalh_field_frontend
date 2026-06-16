import React, {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import { FormLabel } from "./FormLabel";
import { AddActionPlusIcon } from "./AddActionPlusIcon";
import { useIntl } from "react-intl";

export interface SearchableSelectOption {
  value: string;
  text: string;
  /** Optional description shown below the text in the dropdown */
  description?: string;
}

export interface SearchableSelectGroup {
  group: string;
  options: SearchableSelectOption[];
}

export interface SearchableSelectProps {
  id?: string;
  label?: React.ReactNode;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  /** Flat list of options (use when groupedOptions is not provided) */
  options?: SearchableSelectOption[];
  /** Grouped options (e.g. Work / Home for properties). When provided, options is ignored for display. */
  groupedOptions?: SearchableSelectGroup[];
  searchPlaceholder?: string;
  addNewLabel?: React.ReactNode;
  onAddNew?: () => void;
  error?: boolean;
  className?: string;
  /** Optional: get display text for selected value (for grouped data, value might not be in options) */
  getSelectedText?: (value: string) => string | undefined;
  /** When true, the trigger is non-interactive and styled as disabled */
  disabled?: boolean;
  /**
   * `combobox`: filter text is typed in the main field (add-request product picker design);
   * options use bold title + muted description rows and #E5E7EB hover.
   */
  variant?: "default" | "combobox";
  /**
   * `portal` (default): list is fixed under `document.body` (avoids clipping in overflow containers).
   * `inline`: list is absolutely positioned under the trigger (reliable inside nested scroll layouts).
   */
  dropdownPlacement?: "portal" | "inline";
}

const PANEL_GAP_PX = 0;
const PANEL_MARGIN_PX = 8;
const PANEL_MAX_HEIGHT_PX = 280;
const PANEL_Z_INDEX = 10_000_000;

const inlinePanelClassName =
  "request-select-panel absolute start-0 top-full z-[1001] mt-0 flex min-w-[200px] w-full flex-col overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-lg";

function isScrollableElement(element: HTMLElement) {
  const style = getComputedStyle(element);
  return /(auto|scroll|overlay)/.test(
    `${style.overflow}${style.overflowY}${style.overflowX}`,
  );
}

function getScrollableAncestors(element: HTMLElement | null): HTMLElement[] {
  const ancestors: HTMLElement[] = [];
  let current = element?.parentElement ?? null;
  while (current) {
    if (isScrollableElement(current)) {
      ancestors.push(current);
    }
    current = current.parentElement;
  }
  return ancestors;
}

function isAnchorRectUsable(rect: DOMRect): boolean {
  return rect.width > 0 || rect.height > 0;
}

/**
 * On iOS Safari, auto-focusing an input inside a position:fixed portal
 * triggers the virtual keyboard which causes Safari to scroll-jump the page,
 * displacing the fixed panel. Skip autoFocus on touch devices to avoid this.
 */
const isTouchDevice = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(pointer: coarse)").matches;

const defaultGetSelectedText = (
  value: string,
  options: SearchableSelectOption[],
  groupedOptions?: SearchableSelectGroup[]
): string | undefined => {
  if (groupedOptions) {
    for (const g of groupedOptions) {
      const found = g.options.find((o) => o.value === value);
      if (found) return found.text;
    }
    return undefined;
  }
  return options.find((o) => o.value === value)?.text;
};

/**
 * Searchable dropdown with optional "Add new" link and optional grouped list.
 * Trigger and panel styled to match Syncfusion select (same height, border, radius, panel shadow).
 */
export function SearchableSelect({
  id,
  label,
  placeholder,
  value,
  onChange,
  options = [],
  groupedOptions,
  searchPlaceholder = "Search…",
  addNewLabel,
  onAddNew,
  error = false,
  className = "",
  getSelectedText: getSelectedTextProp,
  disabled = false,
  variant = "default",
  dropdownPlacement = "portal",
}: SearchableSelectProps) {
  const usePortal = dropdownPlacement === "portal";
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonTriggerRef = useRef<HTMLButtonElement>(null);
  const comboboxInputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterQuery, setFilterQuery] = useState("");
  const { formatMessage } = useIntl();
  /** Viewport position for the portaled listbox panel. */
  const [panelRect, setPanelRect] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onAddNewRef = useRef(onAddNew);
  onAddNewRef.current = onAddNew;

  const displayOptions = groupedOptions
    ? groupedOptions.flatMap((g) => g.options)
    : options;
  const selectedText =
    getSelectedTextProp?.(value) ??
    defaultGetSelectedText(value, displayOptions, groupedOptions);

  const activeFilter = variant === "combobox" ? filterQuery : search;

  const filteredFlat = useMemo(() => {
    const q = activeFilter.trim().toLowerCase();
    if (!q) return displayOptions;
    return displayOptions.filter(
      (o) =>
        o.text.toLowerCase().includes(q) ||
        (o.description && o.description.toLowerCase().includes(q))
    );
  }, [displayOptions, activeFilter]);

  const filteredGroups = useMemo(() => {
    if (!groupedOptions) return null;
    const q = activeFilter.trim().toLowerCase();
    return groupedOptions
      .map((g) => ({
        group: g.group,
        options: q
          ? g.options.filter(
              (o) =>
                o.text.toLowerCase().includes(q) ||
                (o.description && o.description.toLowerCase().includes(q))
            )
          : g.options,
      }))
      .filter((g) => g.options.length > 0);
  }, [groupedOptions, activeFilter]);

  const isCombobox = variant === "combobox";

  const itemRowClasses = isCombobox
    ? "hover:bg-[#E5E7EB]"
    : "hover:bg-[#f3f4f6]";
  const itemSelectedBg = isCombobox ? "bg-[#E5E7EB]" : "bg-[#f3f4f6]";
  const titleClass = isCombobox
    ? "font-semibold text-[#111827]"
    : "text-sm font-normal text-[#111827]";
  const descClass =
    "text-[12px] font-normal leading-[18px] text-[#374151] mt-0.5 whitespace-normal";

  const openComboboxFromClosed = () => {
    setFilterQuery(selectedText ?? "");
    setOpen(true);
  };

  const getAnchorElement = useCallback((): HTMLElement | null => {
    if (isCombobox) {
      return comboboxInputRef.current?.parentElement ?? comboboxInputRef.current;
    }
    return buttonTriggerRef.current;
  }, [isCombobox]);

  const updatePanelRect = useCallback(() => {
    const el = getAnchorElement();
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!isAnchorRectUsable(r)) return;
    const vv = window.visualViewport;
    const viewportOffsetLeft = Math.round(vv?.offsetLeft ?? 0);
    const viewportOffsetTop = Math.round(vv?.offsetTop ?? 0);
    const viewportWidth = Math.round(vv?.width ?? window.innerWidth);
    const viewportHeight = Math.round(vv?.height ?? window.innerHeight);
    const width = Math.min(
      Math.max(r.width, 200),
      Math.max(0, viewportWidth - PANEL_MARGIN_PX * 2),
    );
    const rtl = getComputedStyle(el).direction === "rtl";
    const left = rtl
      ? Math.max(
          viewportOffsetLeft + PANEL_MARGIN_PX,
          Math.min(
            viewportOffsetLeft + r.right - width,
            viewportOffsetLeft + viewportWidth - width - PANEL_MARGIN_PX,
          ),
        )
      : Math.max(
          viewportOffsetLeft + PANEL_MARGIN_PX,
          Math.min(
            viewportOffsetLeft + r.left,
            viewportOffsetLeft + viewportWidth - width - PANEL_MARGIN_PX,
          ),
        );
    const spaceBelow = viewportHeight - r.bottom - PANEL_GAP_PX - PANEL_MARGIN_PX;
    const spaceAbove = r.top - PANEL_GAP_PX - PANEL_MARGIN_PX;
    const openAbove = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      120,
      Math.min(
        PANEL_MAX_HEIGHT_PX,
        Math.max(openAbove ? spaceAbove : spaceBelow, 120),
      ),
    );
    const top = openAbove
      ? Math.max(
          viewportOffsetTop + PANEL_MARGIN_PX,
          viewportOffsetTop + r.top - PANEL_GAP_PX - maxHeight,
        )
      : Math.min(
          viewportOffsetTop + r.bottom + PANEL_GAP_PX,
          viewportOffsetTop + viewportHeight - PANEL_MARGIN_PX - maxHeight,
        );

    setPanelRect({
      top,
      left,
      width,
      maxHeight,
    });
  }, [getAnchorElement]);

  const schedulePanelRectUpdate = useCallback(() => {
    updatePanelRect();
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      updatePanelRect();
      raf2 = requestAnimationFrame(() => {
        updatePanelRect();
      });
    });
    const t0 = window.setTimeout(() => updatePanelRect(), 0);
    const t50 = window.setTimeout(() => updatePanelRect(), 100);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.clearTimeout(t0);
      window.clearTimeout(t50);
    };
  }, [updatePanelRect]);

  useLayoutEffect(() => {
    if (!open || !usePortal) {
      setPanelRect(null);
      return;
    }
    return schedulePanelRectUpdate();
  }, [open, schedulePanelRectUpdate, usePortal]);

  useEffect(() => {
    if (!open || !usePortal) return;
    const anchor = getAnchorElement();
    if (!anchor) return;

    const onReposition = () => updatePanelRect();
    const scrollParents = getScrollableAncestors(anchor);

    window.addEventListener("resize", onReposition);
    scrollParents.forEach((parent) => {
      parent.addEventListener("scroll", onReposition, { passive: true });
    });

    const vv = window.visualViewport;
    vv?.addEventListener("resize", onReposition);
    vv?.addEventListener("scroll", onReposition);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        updatePanelRect();
      });
      ro.observe(anchor);
    }

    let rafId = 0;
    let lastRect = anchor.getBoundingClientRect();
    const trackAnchorMovement = () => {
      const nextRect = anchor.getBoundingClientRect();
      const moved =
        Math.abs(nextRect.left - lastRect.left) > 0.5 ||
        Math.abs(nextRect.top - lastRect.top) > 0.5 ||
        Math.abs(nextRect.width - lastRect.width) > 0.5 ||
        Math.abs(nextRect.height - lastRect.height) > 0.5;
      if (moved) {
        lastRect = nextRect;
        updatePanelRect();
      }
      rafId = window.requestAnimationFrame(trackAnchorMovement);
    };
    rafId = window.requestAnimationFrame(trackAnchorMovement);

    return () => {
      window.removeEventListener("resize", onReposition);
      scrollParents.forEach((parent) => {
        parent.removeEventListener("scroll", onReposition);
      });
      vv?.removeEventListener("resize", onReposition);
      vv?.removeEventListener("scroll", onReposition);
      ro?.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [open, getAnchorElement, updatePanelRect, usePortal]);

  // Native click on button trigger — works inside Syncfusion dialogs where React
  // synthetic events don't fire (dialog DOM is outside #root).
  useEffect(() => {
    if (isCombobox) return;
    const btn = buttonTriggerRef.current;
    if (!btn || disabled) return;
    const toggle = () => setOpen((prev) => !prev);
    btn.addEventListener("click", toggle);
    return () => btn.removeEventListener("click", toggle);
  }, [disabled, isCombobox]);

  const closePanel = useCallback(() => {
    setOpen(false);
    setSearch("");
    setFilterQuery("");
    setPanelRect(null);
  }, []);

  const handleOptionSelect = useCallback(
    (nextValue: string) => {
      onChangeRef.current(nextValue);
      closePanel();
    },
    [closePanel],
  );

  const handleAddNewClick = useCallback(() => {
    onAddNewRef.current?.();
    closePanel();
  }, [closePanel]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const t = e.target as Node;
      if (containerRef.current?.contains(t)) return;
      if (panelRef.current?.contains(t)) return;
      if (open) {
        closePanel();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [closePanel, open]);

  const hasList = filteredGroups
    ? filteredGroups.some((g) => g.options.length > 0)
    : filteredFlat.length > 0;

  const showInnerSearch = !isCombobox;

  const comboboxInputValue = isCombobox
    ? open
      ? filterQuery
      : (selectedText ?? "")
    : "";

  const renderOptionButton = (opt: SearchableSelectOption) => (
    <button
      key={opt.value}
      type="button"
      role="option"
      aria-selected={value === opt.value}
      data-option-value={opt.value}
      onClick={() => handleOptionSelect(opt.value)}
      className={`w-full px-3 py-2.5 text-left ${itemRowClasses} ${
        value === opt.value ? itemSelectedBg : ""
      }`}
    >
      <div className={titleClass}>{opt.text}</div>
      {opt.description ? (
        <div className={descClass}>{opt.description}</div>
      ) : null}
    </button>
  );

  const listboxBody = (
    <>
      {showInnerSearch && (
        <div
          className={`space-y-2 p-2 ${addNewLabel != null && onAddNew != null ? "" : "border-b border-[#f3f4f6]"}`}
        >
          <div className="relative">
            <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[#9ca3af]">
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-lg border border-[#D1D5DB] bg-white ps-9 pe-3 text-sm text-[#374151] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none placeholder:text-[#9ca3af] focus:border-[#060606] focus:bg-white focus:shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]"
              autoFocus={!isTouchDevice()}
              aria-label={searchPlaceholder}
            />
          </div>
          {addNewLabel != null && onAddNew != null && (
            <button
              type="button"
              data-add-new
              onClick={handleAddNewClick}
              className="flex w-full cursor-pointer items-center gap-2 rounded bg-transparent px-2 py-1.5 text-left text-[14px] leading-5 font-light text-[#4F46E5] hover:bg-[#EEF2FF]"
            >
              <AddActionPlusIcon />
              <span className="block">{addNewLabel}</span>
            </button>
          )}
        </div>
      )}
      {!showInnerSearch && addNewLabel != null && onAddNew != null && (
        <div className="border-b border-[#f3f4f6] p-2">
          <button
            type="button"
            data-add-new
            onClick={handleAddNewClick}
            className="flex w-full cursor-pointer items-center gap-2 rounded bg-transparent px-2 py-1.5 text-left text-[14px] leading-5 font-light text-[#4F46E5] hover:bg-[#EEF2FF]"
          >
            <AddActionPlusIcon />
            <span className="block">{addNewLabel}</span>
          </button>
        </div>
      )}
      <div className="flex-1 overflow-y-auto py-1">
        {!hasList ? (
          <div className="px-3 py-4 text-center text-sm text-[#6b7280]">
            {formatMessage({ id: "noItems" })}
          </div>
        ) : filteredGroups ? (
          filteredGroups.map(({ group, options: groupItems }) => (
            <div key={group} className="py-1">
              <div className="px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#374151]">
                {group}
              </div>
              {groupItems.map((opt) => renderOptionButton(opt))}
            </div>
          ))
        ) : (
          filteredFlat.map((opt) => renderOptionButton(opt))
        )}
      </div>
    </>
  );

  return (
    <div
      ref={containerRef}
      className={`request-select-wrapper relative w-full ${error ? "request-select-has-error" : ""} ${className}`}
    >
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      {isCombobox ? (
        <div
          className={`relative flex h-[38px] min-h-[38px] w-full items-center rounded-lg border bg-[#F9FAFB] ${
            error ? "border-[#f87171]" : "border-[#D1D5DB]"
          } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <input
            ref={comboboxInputRef}
            id={id}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-autocomplete="list"
            aria-disabled={disabled}
            disabled={disabled}
            placeholder={placeholder}
            value={comboboxInputValue}
            onChange={(e) => {
              setFilterQuery(e.target.value);
              if (!open) setOpen(true);
            }}
            onFocus={() => {
              if (disabled) return;
              if (!open) openComboboxFromClosed();
            }}
            className="h-full min-h-0 w-full min-w-0 flex-1 rounded-lg border-0 bg-transparent py-0 ps-3 pe-9 text-sm leading-[38px] text-[#374151] outline-none placeholder:text-[#9ca3af] focus:ring-0"
          />
          <button
            type="button"
            tabIndex={-1}
            aria-label={open ? "Close options" : "Open options"}
            disabled={disabled}
            className="absolute end-1.5 top-1/2 flex h-7 w-7 shrink-0 -translate-y-1/2 items-center justify-center rounded text-[#6b7280] hover:bg-[#f3f4f6]"
            onMouseDown={(e) => {
              e.preventDefault();
              if (disabled) return;
              setOpen((wasOpen) => {
                if (!wasOpen) {
                  setFilterQuery(selectedText ?? "");
                }
                return !wasOpen;
              });
            }}
          >
            <svg
              className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        </div>
      ) : (
        <button
          ref={buttonTriggerRef}
          type="button"
          id={id}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-disabled={disabled}
          aria-label={typeof label === "string" ? label : placeholder}
          disabled={disabled}
          className={`request-select-trigger box-border flex h-[38px] min-h-[38px] w-full items-center justify-between gap-2 rounded-sm border bg-[#f9fafb] px-3 text-left text-sm leading-5 text-[#374151] outline-none ${disabled ? "cursor-not-allowed opacity-60" : "hover:border-[#9ca3af] focus:border-[#060606] focus:bg-[#f9fafb]"} ${error ? "border-[#f87171]" : "border-[#d1d5db]"}`}
        >
          <span className={selectedText ? "" : "text-[#9ca3af]"}>
            {selectedText || placeholder}
          </span>
          <svg
            className={`h-4 w-4 shrink-0 text-[#6b7280] transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>
      )}

      {open && !disabled && !usePortal ? (
        <div
          ref={panelRef}
          className={inlinePanelClassName}
          style={{ maxHeight: PANEL_MAX_HEIGHT_PX }}
          role="listbox"
        >
          {listboxBody}
        </div>
      ) : null}

      {open &&
        !disabled &&
        usePortal &&
        panelRect != null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            className="request-select-panel flex min-w-[200px] flex-col overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-lg"
            style={{
              position: "fixed",
              top: panelRect.top,
              left: panelRect.left,
              width: panelRect.width,
              maxHeight: panelRect.maxHeight,
              zIndex: PANEL_Z_INDEX,
            }}
            role="listbox"
          >
            {listboxBody}
          </div>,
          document.body,
        )}
    </div>
  );
}
