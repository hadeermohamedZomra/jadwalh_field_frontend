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
}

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
}: SearchableSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonTriggerRef = useRef<HTMLButtonElement>(null);
  const comboboxInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterQuery, setFilterQuery] = useState("");
  const { formatMessage } = useIntl();
  /** Viewport position for combobox list (portaled outside Syncfusion dialog to avoid clip/stack bugs). */
  const [comboboxPanelRect, setComboboxPanelRect] = useState<{
    top: number;
    left: number;
    width: number;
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
    ? "font-semibold text-[#374151]"
    : "text-sm text-[#374151]";
  const descClass = "text-xs text-[#6B7280] mt-0.5 line-clamp-2 leading-snug";

  const openComboboxFromClosed = () => {
    setFilterQuery(selectedText ?? "");
    setOpen(true);
  };

  const updateComboboxPanelRect = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setComboboxPanelRect({
      top: r.bottom + 4,
      left: r.left,
      width: r.width,
    });
  }, []);

  useLayoutEffect(() => {
    if (!isCombobox) return;
    if (!open) {
      setComboboxPanelRect(null);
      return;
    }
    updateComboboxPanelRect();
    const onReposition = () => updateComboboxPanelRect();
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
  }, [isCombobox, open, updateComboboxPanelRect]);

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

  // Native input on search field (default variant panel)
  useEffect(() => {
    const input = searchRef.current;
    if (!input) return;
    const onInput = () => setSearch(input.value);
    input.addEventListener("input", onInput);
    return () => input.removeEventListener("input", onInput);
  }, [open, isCombobox]);

  // Native click delegation on the dropdown panel for option & add-new buttons
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const optBtn = target.closest<HTMLElement>("[data-option-value]");
      if (optBtn) {
        onChangeRef.current(optBtn.dataset.optionValue!);
        setOpen(false);
        setSearch("");
        setFilterQuery("");
        setComboboxPanelRect(null);
        return;
      }
      const addBtn = target.closest<HTMLElement>("[data-add-new]");
      if (addBtn && onAddNewRef.current) {
        onAddNewRef.current();
        setOpen(false);
        setComboboxPanelRect(null);
      }
    };
    panel.addEventListener("click", handleClick);
    return () => panel.removeEventListener("click", handleClick);
  }, [open]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const t = e.target as Node;
      if (containerRef.current?.contains(t)) return;
      if (panelRef.current?.contains(t)) return;
      if (open) {
        setOpen(false);
        setSearch("");
        setFilterQuery("");
        setComboboxPanelRect(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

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
              ref={searchRef}
              type="text"
              defaultValue={search}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-[4px] border border-[#D1D5DB] bg-white ps-9 pe-3 text-sm text-[#374151] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none placeholder:text-[#9ca3af] focus:border-[#060606] focus:bg-white focus:shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]"
              autoFocus
              aria-label={searchPlaceholder}
            />
          </div>
          {addNewLabel != null && onAddNew != null && (
            <button
              type="button"
              data-add-new
              className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm font-medium text-[#2563eb] hover:bg-[#eff6ff]"
            >
              <svg
                className="h-4 w-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4v16m8-8H4"
                />
              </svg>
              {addNewLabel}
            </button>
          )}
        </div>
      )}
      {!showInnerSearch && addNewLabel != null && onAddNew != null && (
        <div className="border-b border-[#f3f4f6] p-2">
          <button
            type="button"
            data-add-new
            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm font-medium text-[#2563eb] hover:bg-[#eff6ff]"
          >
            <svg
              className="h-4 w-4 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4v16m8-8H4"
              />
            </svg>
            {addNewLabel}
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
          className={`request-select-trigger box-border flex h-[38px] min-h-[38px] w-full items-center justify-between gap-2 rounded border bg-[#f9fafb] px-3 text-left text-sm leading-5 text-[#374151] outline-none ${disabled ? "cursor-not-allowed opacity-60" : "hover:border-[#9ca3af] focus:border-[#060606] focus:bg-[#f9fafb]"} ${error ? "border-[#f87171]" : "border-[#d1d5db]"}`}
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

      {open &&
        !disabled &&
        (!isCombobox || comboboxPanelRect != null) &&
        (isCombobox && typeof document !== "undefined"
          ? createPortal(
              <div
                ref={panelRef}
                className="request-select-panel flex max-h-[280px] min-w-[200px] flex-col overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-lg"
                style={{
                  position: "fixed",
                  top: comboboxPanelRect!.top,
                  left: comboboxPanelRect!.left,
                  width: comboboxPanelRect!.width,
                  zIndex: 10_000_000,
                }}
                role="listbox"
              >
                {listboxBody}
              </div>,
              document.body,
            )
          : (
              <div
                ref={panelRef}
                className="request-select-panel absolute z-50 mt-1 flex w-full min-w-[200px] max-h-[280px] flex-col overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-lg"
                role="listbox"
              >
                {listboxBody}
              </div>
            ))}
    </div>
  );
}
