import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";

export interface ChipRadioOption {
  value: string;
  label: string;
}

export interface SyncfusionChipRadioProps {
  /** Name for the radio group (same for all options) */
  name: string;
  /** Currently selected value */
  value: string;
  /** Options to display as chips */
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
 * Radio group using Syncfusion RadioButton, styled as chips (no visible circle).
 * Selected chip: #060606 background, white text. Unselected: white background, gray border.
 * Use with react-hook-form Controller. App CSS (.syncfusion-chip-radio-*) hides the radio circle and applies chip styles.
 */
export function SyncfusionChipRadio({
  name,
  value,
  options,
  change,
  onFocus,
  disabled = false,
  className = "",
}: SyncfusionChipRadioProps) {
  return (
    <div
      className={`syncfusion-chip-radio-group flex flex-wrap gap-2  ${className}`}
      onFocus={onFocus}
      role="radiogroup"
    >
      {options.map((option) => (
        <div key={option.value} className="syncfusion-chip-radio-option">
          <RadioButtonComponent
            name={name}
            value={option.value}
            label={option.label}
            checked={value === option.value}
            disabled={disabled}
            change={(e: { value?: string }) =>
              change?.((e as { value?: string })?.value ?? "")
            }
            cssClass="syncfusion-chip-radio-item"
          />
        </div>
      ))}
    </div>
  );
}
