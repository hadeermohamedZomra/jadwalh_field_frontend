import React, { useCallback, useId, useRef, type ReactNode } from "react";
import { TimePickerComponent } from "@syncfusion/ej2-react-calendars";
import type { ChangedEventArgs } from "@syncfusion/ej2-react-calendars";
import { FormLabel } from "./FormLabel";
import "./syncfusionPickerIcons.css";

export interface SyncfusionTimePickerProps {
  id?: string;
  label?: ReactNode;
  /** Value as time string (HH:mm). Empty string for no selection. */
  value?: string;
  /** Called with time string (HH:mm) or "" when cleared. */
  change?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  className?: string;
  /** Time format for display (default: HH:mm). */
  format?: string;
  /**
   * Interval in minutes between options in the dropdown.
   * Default: 30. Override when using the component, e.g. step={15} or step={60}.
   */
  step?: number;
}

function parseTimeToDate(timeStr: string): Date | undefined {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return undefined;
  const [h, m] = timeStr.split(":").map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return undefined;
  const d = new Date(1970, 0, 1, h, m, 0, 0);
  return d;
}

function formatDateToTime(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/**
 * Form-style TimePicker using Syncfusion TimePickerComponent.
 * Uses same wrapper as SyncfusionInput so app CSS (syncfusion-input-wrapper) applies.
 * Value/change use string (HH:mm) for form compatibility.
 */
export function SyncfusionTimePicker({
  id: idProp,
  label,
  value = "",
  change,
  placeholder,
  disabled = false,
  error = false,
  className = "",
  format = "HH:mm",
  step = 30,
}: SyncfusionTimePickerProps) {
  const generatedId = useId();
  const id = idProp ?? (label != null ? generatedId : undefined);
  const timeValue = value ? parseTimeToDate(value) : undefined;
  const pickerRef = useRef<TimePickerComponent>(null);

  /**
   * On mobile, closing the popup without selecting often leaves the input focused.
   * openOnFocus only runs on focus-in, so the next tap does nothing until focus moves
   * elsewhere. Blur after close so the user can tap to focus and open again.
   */
  const handlePopupClose = useCallback(() => {
    queueMicrotask(() => {
      pickerRef.current?.focusOut();
    });
  }, []);

  /**
   * The handler passed to TimePickerComponent must keep a stable identity across
   * renders: Syncfusion rebinds event props through removeEventListener/addEventListener,
   * which crashes when a new function reference arrives on every render
   * ("Cannot convert undefined or null to object" inside Observer.notExist).
   */
  const changeRef = useRef(change);
  changeRef.current = change;

  const handleChange = useCallback((args: ChangedEventArgs) => {
    const d = args.value as Date | null | undefined;
    if (!d) {
      changeRef.current?.("");
      return;
    }
    changeRef.current?.(formatDateToTime(d));
  }, []);

  return (
    <div
      className={`syncfusion-input-wrapper syncfusion-timepicker-wrapper flex flex-col ${error ? "syncfusion-input-has-error" : ""} ${className}`}
    >
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <TimePickerComponent
        ref={pickerRef}
        id={id}
        cssClass="e-outline"
        value={timeValue}
        placeholder={placeholder}
        format={format}
        step={step}
        change={handleChange}
        close={handlePopupClose}
        showClearButton={false}
        enabled={!disabled}
        openOnFocus
        allowEdit={false}
      />
    </div>
  );
}
