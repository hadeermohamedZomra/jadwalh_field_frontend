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
 */
export function SyncfusionSwitch({
  checked = false,
  change,
  id,
  cssClass,
  disabled = false,
}: SyncfusionSwitchProps) {
  const handleChange = useCallback(() => {
    change?.();
    requestAnimationFrame(() => {
      (document.activeElement as HTMLElement)?.blur();
    });
  }, [change]);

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
