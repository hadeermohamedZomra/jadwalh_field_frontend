import { useEffect, useRef } from "react";
import { OtpInputComponent } from "@syncfusion/ej2-react-inputs";

export interface SyncfusionOtpInputProps {
  /** Number of digits */
  length?: number;
  /** Current value (string of digits) */
  value: string;
  /** Called when value changes */
  onChange: (value: string) => void;
  /** Placeholder character for empty digit (single char used for all) */
  placeholder?: string;
  /** Wrapper class name */
  className?: string;
  /** Accessible label for the group */
  "aria-label"?: string;
  /** When true, shows error border (red). Use with form validation. */
  error?: boolean;
  /** Called when any OTP digit receives focus (e.g. to clear field error). */
  onFocus?: () => void;
}

/**
 * Syncfusion OTP Input: multiple digit boxes with outline style.
 * Uses Syncfusion's OtpInputComponent; styles via .syncfusion-otp-wrapper in app CSS.
 * Direction is always LTR so digits flow left-to-right in both English and Arabic.
 */
export function SyncfusionOtpInput({
  length = 3,
  value,
  onChange,
  placeholder = "_",
  className = "",
  "aria-label": ariaLabel = "Verification code",
  error = false,
  onFocus,
}: SyncfusionOtpInputProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const ariaLabels = Array.from({ length }, (_, i) => `${ariaLabel} ${i + 1}`);

  useEffect(() => {
    wrapperRef.current?.querySelectorAll<HTMLInputElement>("input").forEach((input) => {
      input.setAttribute("inputmode", "numeric");
      input.setAttribute("pattern", "[0-9]*");
    });
  }, []);

  return (
    <div
      ref={wrapperRef}
      className={`syncfusion-otp-wrapper flex flex-col gap-1  ${error ? "syncfusion-otp-has-error" : ""} ${className}`}
      dir="ltr"
    >
      <OtpInputComponent
        length={length}
        value={value}
        placeholder={placeholder}
        stylingMode="Outlined"
        type="Number"
        valueChanged={(e: { value?: string | number }) => {
          const v = e?.value;
          onChange(String(v ?? ""));
        }}
        input={(e: { value?: string | number }) => {
          const v = e?.value;
          onChange(String(v ?? ""));
        }}
        focus={onFocus}
        cssClass="e-outline"
        ariaLabels={ariaLabels}
      />
    </div>
  );
}
