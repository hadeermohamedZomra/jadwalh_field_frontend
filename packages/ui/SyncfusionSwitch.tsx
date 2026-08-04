import { SwitchComponent } from "@syncfusion/ej2-react-buttons";
import { useCallback, useRef } from "react";

export interface SyncfusionSwitchProps {
  checked?: boolean;
  change?: () => void;
  id?: string;
  cssClass?: string;
  disabled?: boolean;
}

/**
 * Syncfusion Switch wrapper that prevents the mobile keyboard from opening
 * by blurring the underlying input after the toggle fires.
 *
 * NOTE: Syncfusion SwitchComponent fires the `change` event both on user
 * interaction AND when the `checked` prop changes programmatically.
 * We guard against programmatic changes by checking `args.event` —
 * it is `null` for programmatic changes and a real Event for user clicks.
 *
 * The handler passed to SwitchComponent must keep a stable identity across
 * renders: Syncfusion rebinds event props through removeEventListener/addEventListener,
 * which crashes when a new function reference arrives on every render
 * ("Cannot convert undefined or null to object" inside Observer.notExist).
 */
export function SyncfusionSwitch({
  checked = false,
  change,
  id,
  cssClass,
  disabled = false,
}: SyncfusionSwitchProps) {
  const changeRef = useRef(change);
  changeRef.current = change;

  const handleChange = useCallback(
    (args: { checked: boolean; event: Event | null }) => {
      // Ignore programmatic changes — only respond to actual user interaction
      if (!args?.event) return;
      changeRef.current?.();
      requestAnimationFrame(() => {
        (document.activeElement as HTMLElement)?.blur();
      });
    },
    [],
  );

  return (
    <SwitchComponent
      id={id}
      checked={checked}
      change={handleChange}
      cssClass={cssClass}
      disabled={disabled}
    />
  );
}
