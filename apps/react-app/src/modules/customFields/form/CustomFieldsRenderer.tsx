import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { useIntl } from "react-intl";
import {
  FieldErrorMessage,
  SyncfusionCheckbox,
  SyncfusionInput,
  SyncfusionSelect,
} from "@jadwalh-field/ui";
import type {
  CustomFieldFormValue,
  CustomFieldRenderDefinition,
} from "./customFieldFormValues";
import { customFieldFormKey } from "./customFieldFormValues";

const MAX_CUSTOM_NUMBER = 100000;

interface CustomFieldsRendererProps<TFormValues extends FieldValues> {
  control: Control<TFormValues>;
  fields: CustomFieldRenderDefinition[];
}

function parseNumericString(value: string): number | null {
  const normalized = String(value ?? "").trim().replace(",", ".");
  if (normalized === "") return null;
  const numeric = Number(normalized);
  return Number.isFinite(numeric) ? numeric : null;
}

function validateOptionalMax(value: string): true | string {
  const numeric = parseNumericString(value);
  if (numeric == null) return true;
  if (numeric <= MAX_CUSTOM_NUMBER) return true;
  return "jobs.form.customFields.maxNumberValue";
}

function fieldPath<TFormValues extends FieldValues>(id: string): Path<TFormValues> {
  return `custom_fields.${customFieldFormKey(id)}` as Path<TFormValues>;
}

function valueAsText(value: CustomFieldFormValue): string {
  return typeof value === "string" ? value : "";
}

function valueAsBoolean(value: CustomFieldFormValue): boolean {
  return typeof value === "boolean" ? value : false;
}

function valueAsNumberObject(
  value: CustomFieldFormValue,
): { value: string; unit: string } {
  if (value != null && typeof value === "object" && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>;
    if ("value" in rec && "unit" in rec) {
      return {
        value: String(rec.value ?? ""),
        unit: String(rec.unit ?? ""),
      };
    }
  }
  return { value: "", unit: "" };
}

function valueAsAreaObject(
  value: CustomFieldFormValue,
): { length: string; width: string; unit: string } {
  if (value != null && typeof value === "object" && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>;
    if ("length" in rec && "width" in rec && "unit" in rec) {
      return {
        length: String(rec.length ?? ""),
        width: String(rec.width ?? ""),
        unit: String(rec.unit ?? ""),
      };
    }
  }
  return { length: "", width: "", unit: "" };
}

function valueAsDropdownIds(value: CustomFieldFormValue): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => String(v).trim()).filter((v) => v !== "");
}

function normalizeQuestionLabel(title: string): string {
  return String(title ?? "").trim().replace(/\s+([?!؟,.;:])/g, "$1");
}

function textDirectionForLabel(title: string): "ltr" | "rtl" {
  const text = normalizeQuestionLabel(title);
  return /[\u0600-\u06FF]/.test(text) ? "rtl" : "ltr";
}

function UnitAdornedNumberInput({
  id,
  value,
  unit,
  placeholder,
  error,
  isRtl,
  onChange,
}: {
  id: string;
  value: string;
  unit: string;
  placeholder: string;
  error: boolean;
  isRtl: boolean;
  onChange: (value: string) => void;
}) {
  const unitText = unit.trim();
  return (
    <div
      className={`relative flex h-[var(--input-height)] min-h-[var(--input-height)] w-full items-center rounded-sm border bg-[var(--color-bg-input)] ${
        error
          ? "border-red-500"
          : "border-[var(--color-border-subtle)] focus-within:border-[var(--color-border-focus)]"
      }`}
    >
      {unitText !== "" && isRtl ? (
        <span className="pointer-events-none absolute left-3 text-sm text-[var(--color-text-secondary)]">
          {unitText}
        </span>
      ) : null}
      <input
        id={id}
        type="number"
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`h-full min-w-0 flex-1 border-0 bg-transparent px-3 py-0 text-sm text-[var(--color-text-primary)] outline-none [appearance:textfield] placeholder:text-[#9ca3af] focus:ring-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
          unitText !== "" && isRtl ? "pl-14" : ""
        } ${unitText !== "" && !isRtl ? "pr-14" : ""}`}
      />
      {unitText !== "" && !isRtl ? (
        <span className="pointer-events-none absolute right-3 text-sm text-[var(--color-text-secondary)]">
          {unitText}
        </span>
      ) : null}
    </div>
  );
}

function DropdownCustomFieldInput({
  fieldDef,
  value,
  onChange,
}: {
  fieldDef: CustomFieldRenderDefinition;
  value: CustomFieldFormValue;
  onChange: (value: string[]) => void;
}) {
  const { formatMessage } = useIntl();
  const selectedIds = valueAsDropdownIds(value);

  return (
    <SyncfusionSelect
      id={`custom-field-${fieldDef.id}`}
      label={fieldDef.title}
      value={selectedIds[0] ?? ""}
      placeholder={formatMessage({ id: "jobs.form.customFields.dropdownSearch" })}
      dataSource={fieldDef.options.map((option) => ({
        value: option.id,
        text: option.value,
      }))}
      fields={{ value: "value", text: "text" }}
      allowFiltering
      change={(event: { value?: string | number | null }) => {
        const nextValue = event.value == null ? "" : String(event.value);
        onChange(nextValue === "" ? [] : [nextValue]);
      }}
    />
  );
}

export function CustomFieldsRenderer<TFormValues extends FieldValues>({
  control,
  fields,
}: CustomFieldsRendererProps<TFormValues>) {
  const { formatMessage, locale } = useIntl();
  const isRtl = locale === "ar";
  if (fields.length === 0) return null;

  return (
    <>
      {fields.map((customField) => (
        <Controller
          key={customField.id}
          name={fieldPath<TFormValues>(customField.id)}
          control={control}
          rules={{
            validate:
              customField.type === "text"
                ? (value) => {
                    if (String(value ?? "").length <= 50) return true;
                    return "jobs.form.customFields.textMaxLength";
                  }
                : customField.type === "number"
                  ? (value) => {
                      const v = valueAsNumberObject(
                        value as CustomFieldFormValue,
                      );
                      const valueCheck = validateOptionalMax(v.value);
                      if (valueCheck !== true) return valueCheck;
                      return true;
                    }
                  : customField.type === "area"
                    ? (value) => {
                        const v = valueAsAreaObject(
                          value as CustomFieldFormValue,
                        );
                        const lengthCheck = validateOptionalMax(v.length);
                        if (lengthCheck !== true) return lengthCheck;
                        const widthCheck = validateOptionalMax(v.width);
                        if (widthCheck !== true) return widthCheck;
                        return true;
                      }
                    : undefined,
          }}
          render={({ field, fieldState }) => {
            const currentValue =
              (field.value as CustomFieldFormValue | undefined) ??
              customField.defaultValue;
            if (customField.type === "text") {
              return (
                <div className="w-full">
                  <SyncfusionInput
                    id={`custom-field-${customField.id}`}
                    label={customField.title}
                    value={valueAsText(currentValue)}
                    maxLength={50}
                    change={(e: { value?: string }) =>
                      field.onChange((e as { value?: string })?.value ?? "")
                    }
                    error={!!fieldState.error}
                  />
                  {fieldState.error?.message ? (
                    <FieldErrorMessage
                      className="mt-1"
                      message={formatMessage({
                        id: String(fieldState.error.message),
                      })}
                    />
                  ) : null}
                </div>
              );
            }

            if (customField.type === "boolean") {
              const checkboxId = `custom-field-${customField.id}`;
              const labelText = normalizeQuestionLabel(customField.title);
              return (
                <div
                  dir={isRtl ? "rtl" : "ltr"}
                  className="flex w-full items-center justify-start gap-2"
                >
                  <SyncfusionCheckbox
                    id={checkboxId}
                    checked={valueAsBoolean(currentValue)}
                    change={(checked) => field.onChange(Boolean(checked))}
                    label=""
                    enableRtl={isRtl}
                  />
                  <label
                    htmlFor={checkboxId}
                    dir={textDirectionForLabel(labelText)}
                    className="cursor-pointer text-sm font-medium text-[#374151] [unicode-bidi:plaintext]"
                  >
                    {labelText}
                  </label>
                </div>
              );
            }

            if (customField.type === "number") {
              const normalized = valueAsNumberObject(currentValue);
              return (
                <div className="w-full">
                  <label className="mb-2 block text-sm font-medium text-[#374151]">
                    {customField.title}
                  </label>
                  <UnitAdornedNumberInput
                    id={`custom-field-${customField.id}-value`}
                    value={normalized.value}
                    unit={normalized.unit}
                    placeholder={formatMessage({
                      id: "jobs.form.customFields.valuePlaceholder",
                    })}
                    error={!!fieldState.error}
                    isRtl={isRtl}
                    onChange={(nextValue) =>
                      field.onChange({
                        ...normalized,
                        value: nextValue,
                      })
                    }
                  />
                  {fieldState.error?.message ? (
                    <FieldErrorMessage
                      className="mt-1"
                      message={formatMessage({
                        id: String(fieldState.error.message),
                        defaultMessage: String(fieldState.error.message),
                      })}
                    />
                  ) : null}
                </div>
              );
            }

            if (customField.type === "area") {
              const normalized = valueAsAreaObject(currentValue);
              return (
                <div className="w-full">
                  <label className="mb-2 block text-sm font-medium text-[#374151]">
                    {customField.title}
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <UnitAdornedNumberInput
                      id={`custom-field-${customField.id}-length`}
                      value={normalized.length}
                      unit={normalized.unit}
                      placeholder={formatMessage({
                        id: "jobs.form.customFields.lengthPlaceholder",
                      })}
                      error={!!fieldState.error}
                      isRtl={isRtl}
                      onChange={(nextValue) =>
                        field.onChange({
                          ...normalized,
                          length: nextValue,
                        })
                      }
                    />
                    <UnitAdornedNumberInput
                      id={`custom-field-${customField.id}-width`}
                      value={normalized.width}
                      unit={normalized.unit}
                      placeholder={formatMessage({
                        id: "jobs.form.customFields.widthPlaceholder",
                      })}
                      error={!!fieldState.error}
                      isRtl={isRtl}
                      onChange={(nextValue) =>
                        field.onChange({
                          ...normalized,
                          width: nextValue,
                        })
                      }
                    />
                  </div>
                  {fieldState.error?.message ? (
                    <FieldErrorMessage
                      className="mt-1"
                      message={formatMessage({
                        id: String(fieldState.error.message),
                        defaultMessage: String(fieldState.error.message),
                      })}
                    />
                  ) : null}
                </div>
              );
            }

            return (
              <DropdownCustomFieldInput
                fieldDef={customField}
                value={currentValue}
                onChange={(next) => field.onChange(next)}
              />
            );
          }}
        />
      ))}
    </>
  );
}
