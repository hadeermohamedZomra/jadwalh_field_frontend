import { CheckBoxComponent } from "@syncfusion/ej2-react-buttons";
import { HiCheck } from "react-icons/hi2";
import type { ChipRadioOption } from "./SyncfusionChipRadio";

export interface SyncfusionPillCheckboxProps {
  /** Currently selected values (option.value) */
  value: string[];
  /** Options to display as pills (multi-select) */
  options: ChipRadioOption[];
  /** Called when selection changes. Pass the new array of selected values. */
  change?: (value: string[]) => void;
  /** Optional focus handler (e.g. to clear field errors) */
  onFocus?: () => void;
  /** Disabled state */
  disabled?: boolean;
  /** Optional class name for the group wrapper */
  className?: string;
}

/**
 * Multi-select checkbox group using Syncfusion CheckBox, styled as pills.
 * Unselected: white bg, light gray border. Selected: light green bg, green border, checkmark on the right.
 * App CSS (.syncfusion-pill-checkbox-*) hides the checkbox box and applies pill + checkmark styles.
 */
export function SyncfusionPillCheckbox({
  value,
  options,
  change,
  onFocus,
  disabled = false,
  className = "",
}: SyncfusionPillCheckboxProps) {
  const toggle = (optionValue: string, checked: boolean) => {
    const next = checked
      ? [...value, optionValue]
      : value.filter((v) => v !== optionValue);
    change?.(next);
  };

  return (
    <div
      className={`syncfusion-pill-checkbox-group flex flex-wrap gap-2  ${className}`}
      style={{
        display: "flex",
        flexWrap: "wrap",
        minWidth: 0,
        width: "100%",
        maxWidth: "100%",
        boxSizing: "border-box",
      }}
      onFocus={onFocus}
      role="group"
      aria-label="Select all that apply"
    >
      {options.map((option) => {
        const isChecked = value.includes(option.value);
        return (
          <div key={option.value} className="syncfusion-pill-checkbox-option">
            <CheckBoxComponent
              value={option.value}
              label={option.label}
              checked={isChecked}
              disabled={disabled}
              change={(e: { checked?: boolean }) =>
                toggle(
                  option.value,
                  (e as { checked?: boolean })?.checked ?? false,
                )
              }
              cssClass="syncfusion-pill-checkbox-item"
            />
            {isChecked && (
              <span
                className="syncfusion-pill-checkbox-check-icon"
                aria-hidden
              >
                <HiCheck className="syncfusion-pill-checkbox-check-icon-svg" />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
