import React, { useRef, useState, useEffect, useMemo } from "react";
import { FormLabel } from "./FormLabel";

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
}: SearchableSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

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

  const filteredFlat = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return displayOptions;
    return displayOptions.filter((o) =>
      o.text.toLowerCase().includes(q) ||
      (o.description && o.description.toLowerCase().includes(q))
    );
  }, [displayOptions, search]);

  const filteredGroups = useMemo(() => {
    if (!groupedOptions) return null;
    const q = search.trim().toLowerCase();
    return groupedOptions
      .map((g) => ({
        group: g.group,
        options: q
          ? g.options.filter((o) => o.text.toLowerCase().includes(q))
          : g.options,
      }))
      .filter((g) => g.options.length > 0);
  }, [groupedOptions, search]);

  // Native click on trigger — works inside Syncfusion dialogs where React
  // synthetic events don't fire (dialog DOM is outside #root).
  useEffect(() => {
    const btn = triggerRef.current;
    if (!btn || disabled) return;
    const toggle = () => setOpen((prev) => !prev);
    btn.addEventListener("click", toggle);
    return () => btn.removeEventListener("click", toggle);
  }, [disabled]);

  // Native input on search field
  useEffect(() => {
    const input = searchRef.current;
    if (!input) return;
    const onInput = () => setSearch(input.value);
    input.addEventListener("input", onInput);
    return () => input.removeEventListener("input", onInput);
  }, [open]);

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
        return;
      }
      const addBtn = target.closest<HTMLElement>("[data-add-new]");
      if (addBtn && onAddNewRef.current) {
        onAddNewRef.current();
        setOpen(false);
      }
    };
    panel.addEventListener("click", handleClick);
    return () => panel.removeEventListener("click", handleClick);
  }, [open]);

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

  const hasList = filteredGroups
    ? filteredGroups.some((g) => g.options.length > 0)
    : filteredFlat.length > 0;

  return (
    <div
      ref={containerRef}
      className={`request-select-wrapper relative w-full ${error ? "request-select-has-error" : ""} ${className}`}
    >
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <button
        ref={triggerRef}
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-disabled={disabled}
        aria-label={typeof label === "string" ? label : placeholder}
        disabled={disabled}
        className={`request-select-trigger w-full flex items-center justify-between gap-2 min-h-[34px] h-[34px] px-3 border rounded bg-[#f9fafb] text-left text-sm leading-5 text-[#374151] outline-none box-border ${disabled ? "cursor-not-allowed opacity-60" : "hover:border-[#9ca3af] focus:border-[#060606] focus:bg-[#f9fafb]"} ${error ? "border-[#f87171]" : "border-[#d1d5db]"}`}
      >
        <span className={selectedText ? "" : "text-[#9ca3af]"}>
          {selectedText || placeholder}
        </span>
        <svg
          className={`shrink-0 w-4 h-4 text-[#6b7280] transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && !disabled && (
        <div
          ref={panelRef}
          className="request-select-panel absolute z-50 mt-1 w-full min-w-[200px] max-h-[280px] flex flex-col rounded-lg bg-white border border-[#e5e7eb] shadow-lg overflow-hidden"
          role="listbox"
        >
          <div className={`p-2 space-y-2 ${addNewLabel != null && onAddNew != null ? "" : "border-b border-[#f3f4f6]"}`}>
            <div className="relative">
              <span className="absolute start-3 top-1/2 -translate-y-1/2 text-[#9ca3af] pointer-events-none">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </span>
              <input
                ref={searchRef}
                type="text"
                defaultValue={search}
                placeholder={searchPlaceholder}
                className="w-full h-8 ps-9 pe-3 rounded-[4px] border border-[#D1D5DB] bg-white text-sm text-[#374151] placeholder:text-[#9ca3af] outline-none shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] focus:border-[#060606] focus:bg-white focus:shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]"
                autoFocus
                aria-label={searchPlaceholder}
              />
            </div>
            {addNewLabel != null && onAddNew != null && (
              <button
                type="button"
                data-add-new
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm font-medium text-[#2563eb] hover:bg-[#eff6ff] text-left"
              >
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                {addNewLabel}
              </button>
            )}
          </div>
          <div className="overflow-y-auto flex-1 py-1">
            {!hasList ? (
              <div className="px-3 py-4 text-sm text-[#6b7280] text-center">
                No items
              </div>
            ) : filteredGroups ? (
              filteredGroups.map(({ group, options: groupItems }) => (
                <div key={group} className="py-1">
                  <div className="px-3 py-1 text-xs font-semibold text-[#374151] uppercase tracking-wide">
                    {group}
                  </div>
                  {groupItems.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={value === opt.value}
                      data-option-value={opt.value}
                      className={`w-full px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#f3f4f6] ${value === opt.value ? "bg-[#f3f4f6]" : ""}`}
                    >
                      <div>{opt.text}</div>
                      {opt.description && (
                        <div className="text-xs text-[#6b7280] mt-0.5 line-clamp-2">{opt.description}</div>
                      )}
                    </button>
                  ))}
                </div>
              ))
            ) : (
              filteredFlat.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={value === opt.value}
                  data-option-value={opt.value}
                  className={`w-full px-3 py-2 text-left text-sm text-[#374151] hover:bg-[#f3f4f6] ${value === opt.value ? "bg-[#f3f4f6]" : ""}`}
                >
                  <div>{opt.text}</div>
                  {opt.description && (
                    <div className="text-xs text-[#6b7280] mt-0.5 line-clamp-2">{opt.description}</div>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
