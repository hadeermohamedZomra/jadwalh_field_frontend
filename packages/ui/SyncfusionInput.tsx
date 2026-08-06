import { useId, useCallback, useRef, type ReactNode } from "react";
import { TextBoxComponent } from "@syncfusion/ej2-react-inputs";
import type { TextBoxModel } from "@syncfusion/ej2-inputs";
import { FormLabel } from "./FormLabel";

interface SyncfusionInputProps extends Omit<
  TextBoxModel,
  "value" | "placeholder" | "floatLabelType" | "change" | "enabled"
> {
  className?: string;
  fullWidth?: boolean;
  placeholder?: string;
  value?: string | number;
  floatLabelType?: "Auto" | "Always" | "Never";
  type?:
    | "text"
    | "password"
    | "email"
    | "number"
    | "tel"
    | "url"
    | "search"
    | "date"
    | "time"
    | "datetime-local"
    | "month"
    | "week"
    | "color"
    | "file"
    | "range"
    | "textarea"
    | "select"
    | "checkbox"
    | "radio"
    | "submit"
    | "reset"
    | "button"
    | "image"
    | "hidden"
    | "datetime"
    | "email"
    | "month"
    | "number"
    | "password"
    | "search"
    | "tel"
    | "text"
    | "time"
    | "url"
    | "week";
  change?: (args: any) => void;
  disabled?: boolean;
  /** When true, shows error border (red). Use with form validation. */
  error?: boolean;
  /** Input id for accessibility. When label is set, used for FormLabel htmlFor; auto-generated if not provided. */
  id?: string;
  /** Optional label rendered above the input (uses FormLabel). When set, id is used for label association. */
  label?: ReactNode;
  /** Extra classes on the label (FormLabel). */
  labelClassName?: string;
  /** Optional control rendered on the same row as the label (e.g. drag handle). */
  labelEndAdornment?: ReactNode;
  /** Min length for display/hints only. Validation should use react-hook-form rules so errors appear below input. */
  minLength?: number;
  /** Max length for display/hints only. Validation should use react-hook-form rules so errors appear below input. */
  maxLength?: number;
  /** When true, renders a Syncfusion multiline TextBox (textarea). */
  multiline?: boolean;
  /** Visible rows for multiline TextBox. */
  rows?: number;
}

/**
 * Syncfusion Text Input styled with Tailwind: 38px height, 8px radius, white bg, gray border, focus ring.
 * Overrides in app CSS via .syncfusion-input-wrapper.
 */
export function SyncfusionInput({
  className = "",
  fullWidth = true,
  type = "text",
  disabled = false,
  error = false,
  id: idProp,
  label,
  labelClassName,
  labelEndAdornment,
  minLength,
  maxLength,
  multiline = false,
  rows,
  change,
  ...props
}: SyncfusionInputProps) {
  const generatedId = useId();
  const id = idProp ?? (label != null ? generatedId : undefined);
  const changeRef = useRef(change);
  changeRef.current = change;
  const handleChange = useCallback((args: unknown) => {
    changeRef.current?.(args);
  }, []);
  /** Syncfusion `htmlAttributes` is `{ [key: string]: string }`; coerce numbers (e.g. maxLength). */
  const htmlAttrs: Record<string, string> = {};
  if (props.htmlAttributes) {
    for (const [k, v] of Object.entries(props.htmlAttributes)) {
      htmlAttrs[k] = String(v);
    }
  }
  if (id) htmlAttrs.id = id;
  if (maxLength != null) htmlAttrs.maxLength = String(maxLength);
  if (rows != null) htmlAttrs.rows = String(rows);

  const labelNode =
    label != null ? (
      <FormLabel
        htmlFor={id}
        className={`break-words ${labelEndAdornment ? "mb-0 flex-1" : ""} ${labelClassName}`}
      >
        {label}
      </FormLabel>
    ) : null;

  return (
    <div
      className={`syncfusion-input-wrapper flex flex-col ${multiline ? "syncfusion-input-multiline" : ""} ${fullWidth ? "w-full" : ""} ${error ? "syncfusion-input-has-error" : ""} ${className}`}
    >
      {labelNode != null && labelEndAdornment != null ? (
        <div className="mb-1 flex flex-row items-center gap-2">
          {labelNode}
          {labelEndAdornment}
        </div>
      ) : (
        labelNode
      )}
      <TextBoxComponent
        {...props}
        cssClass="e-outline"
        type={multiline ? "text" : type}
        multiline={multiline}
        enabled={!disabled}
        change={handleChange}
        htmlAttributes={
          Object.keys(htmlAttrs).length > 0 ? htmlAttrs : undefined
        }
      />
    </div>
  );
}
