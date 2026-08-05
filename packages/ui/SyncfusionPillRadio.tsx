import { useCallback, useRef } from "react";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";
import type { ChipRadioOption } from "./SyncfusionChipRadio";

export interface SyncfusionPillRadioProps {
  /** Name for the radio group (same for all options) */
  name: string;
  /** Currently selected value */
  value: string;
  /** Options to display as pills */
  options: ChipRadioOption[];
  /** Called when selection changes. Pass the new value to your form. */
  change?: (value: string) => void;
  /** Optional focus handler (e.g. to clear field errors) */
  onFocus?: () => void;
  /** Disabled state */
  disabled?: boolean;
  /** Optional class name for the group wrapper */
  className?: string;
}

/**
 * Radio group using Syncfusion RadioButton, styled as pills (no visible circle).
 * Unselected: light grey background, subtle border, pill shape. Selected: #060606 background, white text.
 * Use with react-hook-form Controller. App CSS (.syncfusion-pill-radio-*) hides the radio circle and applies pill styles.
 */
export function SyncfusionPillRadio({
  name,
  value,
  options,
  change,
  onFocus,
  disabled = false,
  className = "",
}: SyncfusionPillRadioProps) {
  return (
    <div
      className={`syncfusion-pill-radio-group flex flex-wrap gap-2  ${className}`}
      style={{
        display: "flex",
        flexWrap: "wrap",
        minWidth: 0,
        width: "100%",
        maxWidth: "100%",
        boxSizing: "border-box",
      }}
      onFocus={onFocus}
      role="radiogroup"
    >
      {options.map((option) => (
        <PillRadioItem
          key={option.value}
          name={name}
          option={option}
          checked={value === option.value}
          disabled={disabled}
          change={change}
        />
      ))}
    </div>
  );
}

/**
 * The handler passed to RadioButtonComponent must keep a stable identity across
 * renders: Syncfusion rebinds event props through removeEventListener/addEventListener,
 * which crashes when a new function reference arrives on every render
 * ("Cannot convert undefined or null to object" inside Observer.notExist).
 */
function PillRadioItem({
  name,
  option,
  checked,
  disabled,
  change,
}: {
  name: string;
  option: ChipRadioOption;
  checked: boolean;
  disabled: boolean;
  change?: (value: string) => void;
}) {
  const changeRef = useRef(change);
  changeRef.current = change;

  const handleChange = useCallback((e: { value?: string }) => {
    changeRef.current?.((e as { value?: string })?.value ?? "");
  }, []);

  return (
    <div className="syncfusion-pill-radio-option">
      <RadioButtonComponent
        name={name}
        value={option.value}
        label={option.label}
        checked={checked}
        disabled={disabled}
        change={handleChange}
        cssClass="syncfusion-pill-radio-item"
      />
    </div>
  );
}
