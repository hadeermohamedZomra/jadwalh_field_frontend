import { useId, type ReactNode } from "react";
import { DatePickerComponent } from "@syncfusion/ej2-react-calendars";
import type { ChangedEventArgs } from "@syncfusion/ej2-react-calendars";
import { FormLabel } from "./FormLabel";

export interface SyncfusionDatePickerProps {
  id?: string;
  label?: ReactNode;
  /** Value as ISO date string (yyyy-mm-dd). Empty string for no selection. */
  value?: string;
  /** Called with ISO date string (yyyy-mm-dd) or "" when cleared. */
  change?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  className?: string;
  /** Date format for display (default: dd/MM/yyyy). */
  format?: string;
}

/**
 * Form-style DatePicker using Syncfusion DatePickerComponent.
 * Uses same wrapper as SyncfusionInput so app CSS (syncfusion-input-wrapper) applies.
 * Value/change use string (yyyy-mm-dd) for form compatibility.
 */
export function SyncfusionDatePicker({
  id: idProp,
  label,
  value = "",
  change,
  placeholder,
  disabled = false,
  error = false,
  className = "",
  format = "dd/MM/yyyy",
}: SyncfusionDatePickerProps) {
  const generatedId = useId();
  const id = idProp ?? (label != null ? generatedId : undefined);
  const dateValue = value ? new Date(value + "T00:00:00") : undefined;

  function handleChange(args: ChangedEventArgs) {
    const d = args.value as Date | null | undefined;
    if (!d) {
      change?.("");
      return;
    }
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    change?.(iso);
  }

  return (
    <div
      className={`syncfusion-input-wrapper syncfusion-datepicker-wrapper flex flex-col ${error ? "syncfusion-input-has-error" : ""} ${className}`}
    >
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <DatePickerComponent
        id={id}
        cssClass="e-outline"
        value={dateValue}
        placeholder={placeholder}
        format={format}
        change={handleChange}
        showClearButton={false}
        enabled={!disabled}
      />
    </div>
  );
}
