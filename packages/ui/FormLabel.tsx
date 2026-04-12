import React, { type ReactNode } from "react";

export interface FormLabelProps {
  children?: ReactNode;
  htmlFor?: string;
  className?: string;
}

/**
 * Form field label: Inter 500, 14px (`text-sm`), 20px line-height by default.
 * Pass `className` to override size/color per field.
 */
export function FormLabel({
  children,
  htmlFor,
  className = "",
}: FormLabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-1 block font-medium leading-5 text-label text-sm ${className}`}
    >
      {children}
    </label>
  );
}
