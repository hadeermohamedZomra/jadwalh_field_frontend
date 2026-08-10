import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { FiChevronDown, FiX } from "react-icons/fi";
import {
  getAnchoredDropdownStyle,
  useAnchoredDropdownPosition,
} from "@jadwalh-field/ui";
import type { FormQuestionOption } from "./form-builder-question-options";
import { formatSelectedOptionLabels } from "./form-builder-question-options";

export function CollapsedSelectField({
  placeholder,
  summary,
}: {
  placeholder: string;
  summary?: string;
}) {
  const display = summary?.trim() ? summary : placeholder;
  const isPlaceholder = !summary?.trim();

  return (
    <div
      className="flex h-[38px] w-full items-center justify-between gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm"
      aria-hidden
    >
      <span className={isPlaceholder ? "text-[#64748B]" : "text-[#1E293B] truncate"}>
        {display}
      </span>
      <FiChevronDown className="size-4 shrink-0 text-[#475569]" aria-hidden />
    </div>
  );
}

export function ChoiceOptionsEditor({
  options,
  variant,
  onOptionLabelChange,
  onRemoveOption,
  onAddOption,
  editable,
  allowRemoveAnyOption = false,
}: {
  options: FormQuestionOption[];
  variant: "numbered" | "checkbox" | "radio";
  onOptionLabelChange: (optionId: string, label: string) => void;
  onRemoveOption: (optionId: string) => void;
  onAddOption: () => void;
  editable: boolean;
  allowRemoveAnyOption?: boolean;
}) {
  const intl = useIntl();

  return (
    <div className="flex flex-col gap-2">
      {options.map((opt, index) => (
        <div key={opt.id} className="flex items-center gap-2">
          {variant === "checkbox" ? (
            <span
              className="flex h-4 w-4 shrink-0 rounded border border-[#D1D5DB] bg-[#F3F4F6]"
              aria-hidden
            />
          ) : variant === "radio" ? (
            <span
              className="flex h-4 w-4 shrink-0 rounded-full border border-[#D1D5DB] bg-white"
              aria-hidden
            />
          ) : (
            <span className="w-5 shrink-0 text-sm text-[#6B7280] tabular-nums">
              {index + 1}.
            </span>
          )}
          <input
            type="text"
            value={opt.label}
            disabled={!editable}
            onChange={(e) => onOptionLabelChange(opt.id, e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#4F46E5] disabled:bg-[#F9FAFB]"
          />
          {editable &&
          (allowRemoveAnyOption ? options.length > 0 : options.length > 1) ? (
            <button
              type="button"
              onClick={() => onRemoveOption(opt.id)}
              className="flex h-8 w-8 shrink-0 items-center justify-center text-red-500 hover:bg-red-50 rounded-md cursor-pointer border-0 bg-transparent"
              aria-label={intl.formatMessage({
                id: "settings.requestsBookings.removeOption",
              })}
            >
              <FiX size={16} />
            </button>
          ) : (
            <span className="w-8 shrink-0" aria-hidden />
          )}
        </div>
      ))}
      {editable ? (
        <button
          type="button"
          onClick={onAddOption}
          className="mt-1 w-fit rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
        >
          {intl.formatMessage({ id: "settings.requestsBookings.addOption" })}
        </button>
      ) : null}
    </div>
  );
}

export function LiveDropdownSingleField({
  options,
  placeholder,
  value: controlledValue,
  onChange,
}: {
  options: FormQuestionOption[];
  placeholder: string;
  value?: string | undefined;
  onChange?: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [internalValue, setInternalValue] = useState<string | undefined>();
  const anchorRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openedAtRef = useRef(0);
  const listId = useMemo(
    () => `form-builder-single-${Math.random().toString(36).slice(2, 9)}`,
    [],
  );

  const value = onChange ? controlledValue : internalValue;
  const commitValue = (id: string) => {
    if (onChange) onChange(id);
    else setInternalValue(id);
  };
  const selectedLabel = options.find((o) => o.id === value)?.label;
  const panelRect = useAnchoredDropdownPosition({
    enabled: open,
    anchorRef,
    panelRef,
    minHeight: 72,
    deps: [options.length, value],
  });

  useEffect(() => {
    if (!open) return;
    openedAtRef.current = Date.now();
    const onPointerDown = (event: MouseEvent) => {
      if (Date.now() - openedAtRef.current < MULTI_DROPDOWN_OUTSIDE_GUARD_MS) {
        return;
      }
      const target = event.target as Node;
      if (anchorRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown, true);
    return () => document.removeEventListener("mousedown", onPointerDown, true);
  }, [open]);

  const panel =
    open && panelRect
      ? createPortal(
          <div
            ref={panelRef}
            id={listId}
            role="listbox"
            className="overflow-y-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
            style={{
              ...getAnchoredDropdownStyle(panelRect),
              zIndex: 2147483000,
            }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            {options.map((opt) => {
              const selected = opt.id === value;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    commitValue(opt.id);
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center px-3 py-2 text-start text-sm border-0 bg-transparent hover:bg-[#F3F4F6] ${
                    selected ? "text-[#1E3A5F] font-medium" : "text-[#1E293B]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="relative w-full">
      <button
        ref={anchorRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-[38px] w-full items-center justify-between gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-start cursor-pointer hover:border-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/30"
      >
        <span
          className={`min-w-0 truncate ${
            selectedLabel ? "text-[#1E293B]" : "text-[#64748B]"
          }`}
        >
          {selectedLabel || placeholder}
        </span>
        <FiChevronDown
          className={`size-4 shrink-0 text-[#475569] transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>
      {panel}
    </div>
  );
}

const MULTI_DROPDOWN_OUTSIDE_GUARD_MS = 200;

export function LiveDropdownMultiField({
  options,
  placeholder,
  value: controlledValue,
  onChange,
}: {
  options: FormQuestionOption[];
  placeholder: string;
  value?: string[];
  onChange?: (ids: string[]) => void;
}) {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>([]);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openedAtRef = useRef(0);
  const listId = useMemo(
    () => `form-builder-multi-${Math.random().toString(36).slice(2, 9)}`,
    [],
  );

  const selectedIds = onChange ? controlledValue ?? [] : internalSelectedIds;
  const commitSelectedIds = (ids: string[]) => {
    if (onChange) onChange(ids);
    else setInternalSelectedIds(ids);
  };
  const allOptionsLabel = intl.formatMessage({
    id: "settings.requestsBookings.preview.allOptions",
  });
  const summary = formatSelectedOptionLabels(
    options,
    selectedIds,
    allOptionsLabel,
  );

  const panelRect = useAnchoredDropdownPosition({
    enabled: open,
    anchorRef,
    panelRef,
    minHeight: 72,
    deps: [options.length, selectedIds.length],
  });

  useEffect(() => {
    if (!open) return;
    openedAtRef.current = Date.now();
    const onPointerDown = (event: MouseEvent) => {
      if (Date.now() - openedAtRef.current < MULTI_DROPDOWN_OUTSIDE_GUARD_MS) {
        return;
      }
      const target = event.target as Node;
      if (anchorRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown, true);
    return () => document.removeEventListener("mousedown", onPointerDown, true);
  }, [open]);

  const setOptionChecked = (optionId: string, checked: boolean) => {
    commitSelectedIds(
      checked
        ? selectedIds.includes(optionId)
          ? selectedIds
          : [...selectedIds, optionId]
        : selectedIds.filter((id) => id !== optionId),
    );
  };

  const panel =
    open && panelRect
      ? createPortal(
          <div
            ref={panelRef}
            id={listId}
            role="listbox"
            aria-multiselectable
            className="overflow-y-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
            style={{
              ...getAnchoredDropdownStyle(panelRect),
              zIndex: 2147483000,
            }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            {options.map((opt) => {
              const checked = selectedIds.includes(opt.id);
              const inputId = `${listId}-${opt.id}`;
              return (
                <label
                  key={opt.id}
                  htmlFor={inputId}
                  role="option"
                  aria-selected={checked}
                  className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm text-[#1E293B] hover:bg-[#F3F4F6]"
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={checked}
                    onChange={(event) =>
                      setOptionChecked(opt.id, event.target.checked)
                    }
                    className="size-4 shrink-0 rounded border-[#CBD5E1] text-[#1E3A5F] focus:ring-[#4F46E5]/30"
                  />
                  <span className="min-w-0 flex-1">{opt.label}</span>
                </label>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="relative w-full">
      <button
        ref={anchorRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-[38px] w-full items-center justify-between gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-start cursor-pointer hover:border-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/30"
      >
        <span
          className={`min-w-0 truncate ${
            summary ? "text-[#1E293B]" : "text-[#64748B]"
          }`}
        >
          {summary || placeholder}
        </span>
        <FiChevronDown
          className={`size-4 shrink-0 text-[#475569] transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>
      {panel}
    </div>
  );
}
