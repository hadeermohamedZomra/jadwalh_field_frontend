import { CheckBoxComponent } from "@syncfusion/ej2-react-buttons";
import { useCallback, useRef } from "react";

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
  /** Syncfusion label position relative to the checkbox box */
  labelPosition?: "Before" | "After";
  /** Prevent focus on pointer down (avoids scroll jump in scrollable modals). */
  preventFocusOnPointerDown?: boolean;
}

/**
 * Syncfusion CheckBox wrapper. Use for a single checkbox with optional label.
 * Style overrides can be applied via app CSS targeting .syncfusion-checkbox-wrapper.
 *
 * The handler passed to CheckBoxComponent must keep a stable identity across
 * renders: Syncfusion rebinds event props through removeEventListener/addEventListener,
 * which crashes when a new function reference arrives on every render
 * ("Cannot convert undefined or null to object" inside Observer.notExist).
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
  labelPosition,
  preventFocusOnPointerDown = false,
}: SyncfusionCheckboxProps) {
  const changeRef = useRef(change);
  changeRef.current = change;

  const handleChange = useCallback((e: { checked?: boolean }) => {
    changeRef.current?.((e as { checked?: boolean })?.checked ?? false);
  }, []);

  return (
    <div
      className={`syncfusion-checkbox-wrapper  ${className}`}
      onMouseDown={
        preventFocusOnPointerDown ? (event) => event.preventDefault() : undefined
      }
    >
      <CheckBoxComponent
        id={id}
        name={name}
        value={value}
        label={label}
        labelPosition={labelPosition}
        checked={checked}
        disabled={disabled}
        enableRtl={enableRtl}
        change={handleChange}
        cssClass="syncfusion-checkbox-item"
      />
    </div>
  );
}
