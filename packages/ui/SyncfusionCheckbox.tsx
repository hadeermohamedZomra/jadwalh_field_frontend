import { CheckBoxComponent } from "@syncfusion/ej2-react-buttons";

export interface SyncfusionCheckboxProps {
  /** Checked state */
  checked?: boolean;
  /** Called when checked state changes */
  change?: (checked: boolean) => void;
  /** Label text (optional) */
  label?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Value for form submission */
  value?: string;
  /** Name for form submission */
  name?: string;
  /** Optional class name for the wrapper */
  className?: string;
  /** Optional id for the input */
  id?: string;
  /** Enable RTL mode */
  enableRtl?: boolean;
}

/**
 * Syncfusion CheckBox wrapper. Use for a single checkbox with optional label.
 * Style overrides can be applied via app CSS targeting .syncfusion-checkbox-wrapper.
 */
export function SyncfusionCheckbox({
  checked = false,
  change,
  label = "",
  disabled = false,
  value,
  name,
  className = "",
  id,
  enableRtl = false,
}: SyncfusionCheckboxProps) {
  return (
    <div className={`syncfusion-checkbox-wrapper  ${className}`}>
      <CheckBoxComponent
        id={id}
        name={name}
        value={value}
        label={label}
        checked={checked}
        disabled={disabled}
        enableRtl={enableRtl}
        change={(e: { checked?: boolean }) =>
          change?.((e as { checked?: boolean })?.checked ?? false)
        }
        cssClass="syncfusion-checkbox-item"
      />
    </div>
  );
}
