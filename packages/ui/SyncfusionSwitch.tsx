import { SwitchComponent } from "@syncfusion/ej2-react-buttons";
import { useCallback } from "react";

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
 */
export function SyncfusionSwitch({
  checked = false,
  change,
  id,
  cssClass,
  disabled = false,
}: SyncfusionSwitchProps) {
  const handleChange = useCallback(
    (args: { checked: boolean; event: Event | null }) => {
      // Ignore programmatic changes — only respond to actual user interaction
      if (!args?.event) return;
      change?.();
      requestAnimationFrame(() => {
        (document.activeElement as HTMLElement)?.blur();
      });
    },
    [change],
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
