import { useCallback, useRef } from "react";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";

export interface SyncfusionFieldRadioProps {
  /** Group name; must match other radios in the same group. */
  name: string;
  /** Value submitted when this option is selected. */
  value: string;
  /** Label shown next to the radio. */
  label: string;
  /** Whether this option is currently selected. */
  checked: boolean;
  change?: (value: string) => void;
  disabled?: boolean;
  className?: string;
  id?: string;
  enableRtl?: boolean;
  /** Syncfusion label position relative to the radio circle. */
  labelPosition?: "Before" | "After";
}

/**
 * Single radio with visible Syncfusion radio circle and label (form-field style).
 * For chip/pill-styled options use `SyncfusionChipRadio` or `SyncfusionPillRadio`.
 * Global styles: `.syncfusion-field-radio-wrapper` in app `index.css`.
 */
export function SyncfusionFieldRadio({
  name,
  value,
  label,
  checked,
  change,
  disabled = false,
  className = "",
  id,
  enableRtl = false,
  labelPosition = "After",
}: SyncfusionFieldRadioProps) {
  const changeRef = useRef(change);
  changeRef.current = change;

  /**
   * The handler passed to RadioButtonComponent must keep a stable identity across
   * renders: Syncfusion rebinds event props through removeEventListener/addEventListener,
   * which crashes when a new function reference arrives on every render
   * ("Cannot convert undefined or null to object" inside Observer.notExist).
   */
  const handleChange = useCallback((e: { value?: string }) => {
    const v = (e as { value?: string })?.value;
    if (v != null) changeRef.current?.(v);
  }, []);

  return (
    <div className={`syncfusion-field-radio-wrapper ${className}`.trim()}>
      <RadioButtonComponent
        id={id}
        name={name}
        value={value}
        label={label}
        labelPosition={labelPosition}
        checked={checked}
        disabled={disabled}
        enableRtl={enableRtl}
        change={handleChange}
        cssClass="syncfusion-field-radio-item"
      />
    </div>
  );
}
