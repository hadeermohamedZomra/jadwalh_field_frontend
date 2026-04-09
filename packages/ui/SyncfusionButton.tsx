import type { MouseEvent, ReactNode } from "react";
import { ButtonComponent } from "@syncfusion/ej2-react-buttons";
import type { ButtonModel } from "@syncfusion/ej2-buttons";

export type SyncfusionButtonVariant = "primary" | "outline" | "secondary";

export interface SyncfusionButtonProps extends Omit<
  ButtonModel,
  "content" | "cssClass"
> {
  children?: ReactNode;
  variant?: SyncfusionButtonVariant;
  fullWidth?: boolean;
  disabled?: boolean;
  onClick?: (e: unknown) => void;
  type?: "button" | "submit" | "reset";
  className?: string;
  style?: React.CSSProperties;
  onMouseDown?: (e: MouseEvent<HTMLSpanElement>) => void;
}

/**
 * Syncfusion Button styled with Tailwind: Primary (#060606) and Secondary (white + border).
 * Height 34px, radius 8px, padding 5px 14px, Inter. Overrides in app CSS via .syncfusion-btn-wrapper.
 */
export function SyncfusionButton({
  children,
  variant = "primary",
  fullWidth = false,
  disabled = false,
  onClick,
  type = "button",
  className = "",
  style,
  onMouseDown,
  ...rest
}: SyncfusionButtonProps) {
  const cssClass =
    variant === "primary"
      ? "e-primary"
      : variant === "secondary"
        ? "e-secondary"
        : "e-outline";

  return (
    <span
      className={`syncfusion-btn-wrapper inline-block  ${fullWidth ? "w-full" : ""} ${className}`}
      onMouseDown={onMouseDown}
    >
      <ButtonComponent
        {...rest}
        type={type}
        disabled={disabled}
        cssClass={cssClass}
        onClick={onClick}
        style={{ width: "100%", minWidth: "100%", ...style, ...(fullWidth ? { width: "100%" } : {}) }}
      >
        {children}
      </ButtonComponent>
    </span>
  );
}
