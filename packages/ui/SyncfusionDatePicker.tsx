import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import { DatePickerComponent } from "@syncfusion/ej2-react-calendars";
import type { ChangedEventArgs } from "@syncfusion/ej2-react-calendars";
import { FormLabel } from "./FormLabel";
import { useIntl } from "react-intl";
import "./syncfusionPickerIcons.css";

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
  /** Earliest selectable day (yyyy-mm-dd or `Date`, local calendar day). */
  minDate?: string | Date;
  /** Latest selectable day (yyyy-mm-dd or `Date`, local calendar day). */
  maxDate?: string | Date;
}


function intlLocaleToSyncfusionCulture(locale: string): 'ar' | 'en' {
  return locale.toLowerCase().startsWith('ar') ? 'ar' : 'en'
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
  minDate,
  maxDate,
}: SyncfusionDatePickerProps) {
  const intl = useIntl();
  const pickerRef = useRef<DatePickerComponent>(null);
  const culture = intlLocaleToSyncfusionCulture(intl.locale);
  const generatedId = useId();
  const id = idProp ?? (label != null ? generatedId : undefined);
  const dateValue = value ? new Date(value + "T00:00:00") : undefined;

  const toDayDate = (d: string | Date): Date | undefined => {
    if (d instanceof Date) {
      const x = new Date(d);
      x.setHours(0, 0, 0, 0);
      return x;
    }
    const s = String(d).trim();
    if (!s) return undefined;
    const x = new Date(s + "T00:00:00");
    return Number.isNaN(x.getTime()) ? undefined : x;
  };
  const minD = minDate != null ? toDayDate(minDate) : undefined;
  const maxD = maxDate != null ? toDayDate(maxDate) : undefined;

  function handleChange(args: ChangedEventArgs) {
    const d = args.value as Date | null | undefined;
    if (!d) {
      change?.("");
      return;
    }
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    change?.(iso);
  }

  // Syncfusion does not always refresh the input when `value` changes after mount.
  useEffect(() => {
    const instance = pickerRef.current;
    if (!instance) return;
    const nextValue = value ? new Date(value + "T00:00:00") : null;
    instance.value = nextValue;
    instance.dataBind();
  }, [value]);

  const handleWrapperMouseDownCapture = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest(".e-input-group-icon")) return;

      const instance = pickerRef.current;
      if (!instance || instance.enabled === false) return;

      const container = instance.inputWrapper?.container;
      if (!container || !container.contains(target)) return;

      instance.focusIn();
      instance.show();
    },
    [],
  );

  return (
    <div
      className={`syncfusion-input-wrapper syncfusion-datepicker-wrapper flex flex-col ${error ? "syncfusion-input-has-error" : ""} ${className}`}
      onMouseDownCapture={handleWrapperMouseDownCapture}
    >
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <DatePickerComponent
        ref={pickerRef}
        id={id}
        cssClass="e-outline"
        value={dateValue}
        min={minD}
        max={maxD}
        placeholder={placeholder}
        format={format}
        change={handleChange}
        showClearButton={false}
        enabled={!disabled}
        allowEdit={false}
        openOnFocus={true}
        dayHeaderFormat={culture === 'ar' ? 'Narrow' : 'Short'}
        locale={culture === 'ar' ? 'ar' : 'en'}
        enableRtl={culture === 'ar'}
      />
    </div>
  );
}
