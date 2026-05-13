import type {
  FieldValues,
  Path,
  PathValue,
  UseFormSetValue,
} from "react-hook-form";
import type { CustomField } from "@/modules/settings/components/customFields/types";

export type CustomFieldFormType =
  | "text"
  | "number"
  | "boolean"
  | "area"
  | "dropdown";

export interface CustomFieldRenderDefinition {
  id: string;
  title: string;
  type: CustomFieldFormType;
  options: Array<{ id: string; value: string }>;
  defaultValue: CustomFieldFormValue;
}

export type CustomFieldFormValue =
  | string
  | boolean
  | { value: string; unit: string }
  | { length: string; width: string; unit: string }
  | string[];

export type CustomFieldsFormMap = Record<string, CustomFieldFormValue>;
export type CustomFieldJsonRow = {
  id: number | string;
  value: string | number | boolean | string[] | Record<string, unknown>;
};

export function customFieldFormKey(fieldId: string): string {
  return `field_${fieldId}`;
}

function normalizeText(v: unknown): string {
  if (v == null) return "";
  return String(v);
}

function toBoolean(v: unknown): boolean {
  if (v === true || v === 1 || v === "1") return true;
  if (typeof v === "string") {
    const x = v.trim().toLowerCase();
    return x === "true" || x === "yes";
  }
  return false;
}

function toNumberFieldValue(v: unknown): { value: string; unit: string } {
  if (v != null && typeof v === "object" && !Array.isArray(v)) {
    const rec = v as Record<string, unknown>;
    return {
      value: normalizeText(rec.value),
      unit: normalizeText(rec.unit),
    };
  }
  if (v != null) {
    return { value: normalizeText(v), unit: "" };
  }
  return { value: "", unit: "" };
}

function toAreaFieldValue(
  v: unknown,
): { length: string; width: string; unit: string } {
  if (v != null && typeof v === "object" && !Array.isArray(v)) {
    const rec = v as Record<string, unknown>;
    return {
      length: normalizeText(rec.length),
      width: normalizeText(rec.width),
      unit: normalizeText(rec.unit),
    };
  }
  return { length: "", width: "", unit: "" };
}

function toDropdownFieldValue(v: unknown): string[] {
  if (Array.isArray(v)) {
    return v
      .map((x) => String(x).trim())
      .filter((x) => x !== "");
  }
  if (v == null || String(v).trim() === "") return [];
  return [String(v).trim()];
}

function normalizeType(v: unknown): CustomFieldFormType | null {
  if (
    v === "text" ||
    v === "number" ||
    v === "boolean" ||
    v === "area" ||
    v === "dropdown"
  ) {
    return v;
  }
  return null;
}

function defaultValueFromDefinition(field: CustomField): CustomFieldFormValue {
  const type = normalizeType(field.type);
  if (type === "text") return normalizeText(field.default_value);
  if (type === "boolean") return toBoolean(field.default_value);
  if (type === "number") return toNumberFieldValue(field.default_value);
  if (type === "area") return toAreaFieldValue(field.default_value);
  if (type === "dropdown") {
    return (field.options ?? [])
      .filter((o) => o.is_default && o.id != null && o.id !== "")
      .map((o) => String(o.id).trim())
      .filter((id) => id !== "");
  }
  return "";
}

export function buildCustomFieldRenderDefinitions(
  fields: CustomField[] | undefined,
): CustomFieldRenderDefinition[] {
  if (!Array.isArray(fields)) return [];
  return fields
    .filter((field) => {
      if (field.archived) return false;
      if (field.id == null || String(field.id).trim() === "") return false;
      return normalizeType(field.type) != null;
    })
    .map((field) => {
      const type = normalizeType(field.type) as CustomFieldFormType;
      const options =
        type === "dropdown"
          ? (field.options ?? [])
              .filter((option) => option.id != null && option.id !== "")
              .map((option) => ({
                id: String(option.id).trim(),
                value: normalizeText(option.value).trim(),
              }))
          : [];
      return {
        id: String(field.id).trim(),
        title: field.title,
        type,
        options,
        defaultValue: defaultValueFromDefinition(field),
      };
    });
}

function parseEditValueByType(
  type: CustomFieldFormType,
  value: unknown,
): CustomFieldFormValue {
  if (type === "text") return normalizeText(value);
  if (type === "boolean") return toBoolean(value);
  if (type === "number") return toNumberFieldValue(value);
  if (type === "area") return toAreaFieldValue(value);
  return toDropdownFieldValue(value);
}

function readEditCustomFieldRows(
  raw: unknown,
  definitionIds: ReadonlySet<string>,
): Array<{
  id?: string;
  value: unknown;
}> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ id?: string; value: unknown }> = [];
  for (const row of raw) {
    if (row == null || typeof row !== "object" || Array.isArray(row)) continue;
    const rec = row as Record<string, unknown>;
    const nestedCustomField =
      rec.custom_field != null &&
      typeof rec.custom_field === "object" &&
      !Array.isArray(rec.custom_field)
        ? (rec.custom_field as Record<string, unknown>)
        : null;
    const directId =
      rec.custom_field_id ?? rec.customFieldId ?? nestedCustomField?.id;
    const fallbackId = rec.id;
    const fallbackIdText =
      fallbackId == null ? "" : String(fallbackId).trim();
    const idRaw =
      directId ??
      (fallbackIdText !== "" && definitionIds.has(fallbackIdText)
        ? fallbackId
        : undefined);
    const id = idRaw == null ? "" : String(idRaw).trim();
    out.push({
      ...(id !== "" ? { id } : {}),
      value: rec.value,
    });
  }
  return out;
}

function isCustomFieldsFormMap(value: unknown): value is CustomFieldsFormMap {
  if (value == null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const keys = Object.keys(value as Record<string, unknown>);
  if (keys.length === 0) return false;
  return keys.every((k) => k.startsWith("field_"));
}

/**
 * Global rule: render every definition from the custom-fields endpoint.
 * For each definition, prefer the item's value (matched by custom-field id)
 * and only fall back to the definition's `default_value` when the item has no
 * row for that id. Item values are honored even when they are 0, "", null,
 * empty objects, or empty arrays.
 *
 * Accepts either raw API rows (`[{ id, value }]`) or an already-parsed
 * `CustomFieldsFormMap` so callers can pass whichever shape they have.
 */
export function buildInitialCustomFieldFormValues(
  definitions: CustomFieldRenderDefinition[],
  entityCustomFieldsRaw?: unknown,
): CustomFieldsFormMap {
  const definitionIds = new Set(definitions.map((field) => field.id));
  const preParsed = isCustomFieldsFormMap(entityCustomFieldsRaw)
    ? entityCustomFieldsRaw
    : null;
  const editRows = preParsed
    ? []
    : readEditCustomFieldRows(entityCustomFieldsRaw, definitionIds);
  const editValuesById = editRows.reduce<Record<string, unknown>>(
    (acc, row) => {
      if (row.id != null && row.id !== "") {
        acc[row.id] = row.value;
      }
      return acc;
    },
    {},
  );
  return definitions.reduce<CustomFieldsFormMap>((acc, field) => {
    const formKey = customFieldFormKey(field.id);
    if (preParsed && Object.prototype.hasOwnProperty.call(preParsed, formKey)) {
      acc[formKey] = preParsed[formKey];
      return acc;
    }
    const hasIdMatch = Object.prototype.hasOwnProperty.call(
      editValuesById,
      field.id,
    );
    acc[formKey] = hasIdMatch
      ? parseEditValueByType(field.type, editValuesById[field.id])
      : field.defaultValue;
    return acc;
  }, {});
}

/**
 * Apply a hydrated `CustomFieldsFormMap` to a react-hook-form instance.
 *
 * Setting only the parent `custom_fields` object via `setValue` does NOT
 * always propagate to already-mounted Controllers at `custom_fields.field_X`.
 * Iterating each definition and writing the sub-path keeps mounted inputs
 * in sync after async hydration (e.g. when the item endpoint resolves after
 * the modal has already opened with definitions visible).
 */
export function applyCustomFieldFormValues<TFormValues extends FieldValues>(
  setValue: UseFormSetValue<TFormValues>,
  parentPath: Path<TFormValues>,
  definitions: CustomFieldRenderDefinition[],
  values: CustomFieldsFormMap,
): void {
  setValue(
    parentPath,
    values as PathValue<TFormValues, Path<TFormValues>>,
    { shouldDirty: false, shouldTouch: false, shouldValidate: false },
  );
  definitions.forEach((field) => {
    const key = customFieldFormKey(field.id);
    if (!Object.prototype.hasOwnProperty.call(values, key)) return;
    setValue(
      `${parentPath}.${key}` as Path<TFormValues>,
      values[key] as PathValue<TFormValues, Path<TFormValues>>,
      { shouldDirty: false, shouldTouch: false, shouldValidate: false },
    );
  });
}

function appendTextValue(formData: FormData, key: string, value: unknown) {
  formData.append(key, normalizeText(value));
}

function appendBooleanValue(formData: FormData, key: string, value: unknown) {
  formData.append(key, toBoolean(value) ? "1" : "0");
}

function emptyNumericToZero(value: string): string {
  return value.trim() === "" ? "0" : value;
}

function appendNumberValue(formData: FormData, keyPrefix: string, value: unknown) {
  const normalized = toNumberFieldValue(value);
  formData.append(`${keyPrefix}[value]`, emptyNumericToZero(normalized.value));
  formData.append(`${keyPrefix}[unit]`, normalized.unit);
}

function appendAreaValue(formData: FormData, keyPrefix: string, value: unknown) {
  const normalized = toAreaFieldValue(value);
  formData.append(`${keyPrefix}[length]`, emptyNumericToZero(normalized.length));
  formData.append(`${keyPrefix}[width]`, emptyNumericToZero(normalized.width));
  formData.append(`${keyPrefix}[unit]`, normalized.unit);
}

function appendDropdownValue(formData: FormData, keyPrefix: string, value: unknown) {
  const values = toDropdownFieldValue(value);
  if (values.length === 0) {
    formData.append(keyPrefix, "");
    return;
  }
  values.forEach((id, idx) => {
    formData.append(`${keyPrefix}[${idx}]`, id);
  });
}

export function appendCustomFieldsToFormData(
  formData: FormData,
  definitions: CustomFieldRenderDefinition[],
  valuesById: CustomFieldsFormMap | undefined,
) {
  definitions.forEach((field, index) => {
    const rowPrefix = `custom_fields[${index}]`;
    const value = valuesById?.[customFieldFormKey(field.id)] ?? field.defaultValue;
    formData.append(`${rowPrefix}[id]`, field.id);
    if (field.type === "text") {
      appendTextValue(formData, `${rowPrefix}[value]`, value);
      return;
    }
    if (field.type === "boolean") {
      appendBooleanValue(formData, `${rowPrefix}[value]`, value);
      return;
    }
    if (field.type === "number") {
      appendNumberValue(formData, `${rowPrefix}[value]`, value);
      return;
    }
    if (field.type === "area") {
      appendAreaValue(formData, `${rowPrefix}[value]`, value);
      return;
    }
    appendDropdownValue(formData, `${rowPrefix}[value]`, value);
  });
}

function customFieldIdToApi(id: string): number | string {
  return /^\d+$/.test(id) ? Number(id) : id;
}

function toJsonRowValue(
  type: CustomFieldFormType,
  value: CustomFieldFormValue,
): CustomFieldJsonRow["value"] {
  if (type === "text") return normalizeText(value);
  if (type === "boolean") return toBoolean(value) ? 1 : 0;
  if (type === "number") {
    const normalized = toNumberFieldValue(value);
    return {
      ...normalized,
      value: emptyNumericToZero(normalized.value),
    };
  }
  if (type === "area") {
    const normalized = toAreaFieldValue(value);
    return {
      ...normalized,
      length: emptyNumericToZero(normalized.length),
      width: emptyNumericToZero(normalized.width),
    };
  }
  return toDropdownFieldValue(value);
}

export function buildCustomFieldsJsonPayload(
  definitions: CustomFieldRenderDefinition[],
  valuesById: CustomFieldsFormMap | undefined,
): CustomFieldJsonRow[] {
  return definitions.map((field) => {
    const value = valuesById?.[customFieldFormKey(field.id)] ?? field.defaultValue;
    return {
      id: customFieldIdToApi(field.id),
      value: toJsonRowValue(field.type, value),
    };
  });
}
