import React, { type ReactNode } from "react";

export interface FormLabelProps {
  children?: ReactNode;
  htmlFor?: string;
  className?: string;
}

/**
 * Form field label: Text-Small/Medium (Inter 500, 14px, 20px line-height).
 * Has 4px space below to separate from the input.
 */
export function FormLabel({
  children,
  htmlFor,
  className = "",
}: FormLabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={`block font-sans font-medium leading-5 text-[#111827] mb-1  ${className}`}
      style={{ fontSize: 14 }}
    >
      {children}
    </label>
  );
}
