import type {
  CustomField,
  CustomFieldApiType,
  CustomFieldDefaultValue,
  CustomFieldDropdownOptionEditPayload,
  CustomFieldEditPayload,
  CustomFieldModuleId,
  CustomFieldType,
  DropdownOptionPayload,
} from "./types";

/**
 * Resolves which row is the default: string match on `optionForm` (case-insensitive)
 * after trim, else first non-empty row, else `0` (keeps i === 0 in sync with the UI).
 */
export function pickDropdownDefaultRowIndex(
  rows: string[],
  optionForm: string | number | undefined | null,
): number {
  const trimmed = rows.map((r) => String(r).trim());
  const o = String(optionForm ?? "").trim();
  if (o) {
    const key = o.toLowerCase();
    const idx = trimmed.findIndex(
      (s) => s.length > 0 && s.toLowerCase() === key,
    );
    if (idx >= 0) {
      return idx;
    }
  }
  const first = trimmed.findIndex((s) => s.length > 0);
  return first >= 0 ? first : 0;
}

/** Form `type` matches API names (`number` is both). */
export function formTypeToApiType(t: CustomFieldType): CustomFieldApiType {
  return t as CustomFieldApiType;
}

export function apiTypeToFormType(t: string): CustomFieldType {
  if (
    t === "text" ||
    t === "boolean" ||
    t === "area" ||
    t === "dropdown" ||
    t === "number"
  ) {
    return t as CustomFieldType;
  }
  return "text";
}

function isNumberDefault(
  v: CustomFieldDefaultValue | undefined,
): v is { unit: string; value: number } {
  return (
    v != null &&
    typeof v === "object" &&
    "value" in v &&
    "unit" in v &&
    typeof (v as { value: unknown }).value === "number"
  );
}

function isAreaDefault(
  v: CustomFieldDefaultValue | undefined,
): v is { unit: string; width: number; length: number } {
  return (
    v != null &&
    typeof v === "object" &&
    "width" in v &&
    "length" in v &&
    "unit" in v
  );
}

/**
 * Build the JSON body the backend expects for create/update.
 * `moduleId` is the API `owner_entity_type` (e.g. "client", "job").
 */
export function buildCustomFieldPayload(
  values: {
    title: string;
    is_transferable: boolean;
    type: CustomFieldType;
    default_value: string;
    length: string;
    width: string;
    unit: string;
    booleanDefault: "yes" | "no";
    option: string;
  },
  moduleId: CustomFieldModuleId,
  dropdownOptions: string[],
): CustomField {
  const apiType = formTypeToApiType(values.type);
  const base: CustomField = {
    owner_entity_type: moduleId,
    title: values.title.trim(),
    is_transferable: values.is_transferable,
    type: apiType,
  };

  if (values.type === "text") {
    const s = values.default_value?.trim() ?? "";
    if (s !== "") {
      base.default_value = s;
    }
    return base;
  }

  if (values.type === "number") {
    const numStr = String(
      values.default_value == null ? "" : values.default_value,
    )
      .trim()
      .replace(",", ".");
    const n = numStr === "" ? NaN : parseFloat(numStr);
    base.default_value = {
      unit: values.unit.trim(),
      value: Number.isFinite(n) ? n : 0,
    };
    return base;
  }

  if (values.type === "area") {
    const w = parseFloat(String(values.width).replace(",", "."));
    const l = parseFloat(String(values.length).replace(",", "."));
    base.default_value = {
      unit: values.unit.trim(),
      width: Number.isFinite(w) ? w : 0,
      length: Number.isFinite(l) ? l : 0,
    };
    return base;
  }

  if (values.type === "boolean") {
    base.default_value = values.booleanDefault === "yes" ? 1 : 0;
    return base;
  }

  if (values.type === "dropdown") {
    // Always `String(…)` so Syncfusion may pass numbers and `"0"` still matches row 0.
    const optionStr = String(values.option ?? "").trim();
    const rows = dropdownOptions.map((raw) => String(raw).trim());
    const defaultIdx = pickDropdownDefaultRowIndex(dropdownOptions, optionStr);
    base.options = rows.map((s, i) => ({
      value: s === "" ? null : s,
      is_default: i === defaultIdx,
    }));
  }

  return base;
}

function normalizeOptionText(v: string | null | undefined): string {
  if (v == null) return "";
  return String(v).trim();
}

function optionIdString(id: string | undefined | null): string {
  if (id == null || String(id).trim() === "") return "";
  return String(id).trim();
}

/** Prefer numeric `id` in JSON when the id is a base-10 integer string. */
export function apiOptionIdFromString(
  id: string,
): number | string {
  return /^\d+$/.test(id) ? Number(id) : id;
}

type DropdownOptionRow = {
  id?: string;
  value: string | null;
  is_default: boolean;
};

function buildDropdownRowsFromForm(
  dropdownOptions: string[],
  dropdownOptionIds: (string | undefined)[],
  optionForm: string,
): DropdownOptionRow[] {
  const rows = dropdownOptions.map((raw) => String(raw).trim());
  const defaultIdx = pickDropdownDefaultRowIndex(dropdownOptions, optionForm);
  return rows.map((s, i) => {
    const idRaw = dropdownOptionIds[i];
    const row: DropdownOptionRow = {
      value: s === "" ? null : s,
      is_default: i === defaultIdx,
    };
    const idStr = optionIdString(idRaw ?? undefined);
    if (idStr !== "") {
      row.id = idStr;
    }
    return row;
  });
}

function dropdownOptionsUnchanged(
  original: DropdownOptionPayload[] | undefined,
  next: DropdownOptionRow[],
): boolean {
  const o = original ?? [];
  if (o.length !== next.length) return false;
  for (let i = 0; i < o.length; i++) {
    if (normalizeOptionText(o[i].value) !== normalizeOptionText(next[i].value)) {
      return false;
    }
    if (!!o[i].is_default !== !!next[i].is_default) return false;
    if (optionIdString(o[i].id) !== optionIdString(next[i].id)) return false;
  }
  return true;
}

function rowsToApiOptions(
  rows: DropdownOptionRow[],
): CustomFieldDropdownOptionEditPayload[] {
  return rows.map((r) => {
    const base: CustomFieldDropdownOptionEditPayload = {
      value: r.value,
      is_default: r.is_default,
    };
    if (r.id != null && r.id !== "") {
      return { ...base, id: apiOptionIdFromString(r.id) };
    }
    return base;
  });
}

/**
 * Partial update body for PUT (edit). Dropdown sends `options` only when rows
 * or defaults changed vs. `original`; otherwise only `title`.
 */
export function buildCustomFieldEditPayload(
  original: CustomField,
  values: {
    title: string;
    is_transferable: boolean;
    type: CustomFieldType;
    default_value: string;
    length: string;
    width: string;
    unit: string;
    booleanDefault: "yes" | "no";
    option: string;
  },
  dropdownOptions: string[],
  dropdownOptionIds: (string | undefined)[],
  optionForm: string,
): CustomFieldEditPayload {
  const title = values.title.trim();
  const t = original.type;

  if (t === "text") {
    const s = values.default_value?.trim() ?? "";
    return { title, default_value: s };
  }

  if (t === "number") {
    const numStr = String(
      values.default_value == null ? "" : values.default_value,
    )
      .trim()
      .replace(",", ".");
    const n = numStr === "" ? NaN : parseFloat(numStr);
    return {
      title,
      default_value: {
        unit: values.unit.trim(),
        value: Number.isFinite(n) ? n : 0,
      },
    };
  }

  if (t === "area") {
    const w = parseFloat(String(values.width).replace(",", "."));
    const l = parseFloat(String(values.length).replace(",", "."));
    return {
      title,
      default_value: {
        unit: values.unit.trim(),
        width: Number.isFinite(w) ? w : 0,
        length: Number.isFinite(l) ? l : 0,
      },
    };
  }

  if (t === "boolean") {
    return {
      title,
      default_value: values.booleanDefault === "yes" ? 1 : 0,
    };
  }

  if (t === "dropdown") {
    const rows = buildDropdownRowsFromForm(
      dropdownOptions,
      dropdownOptionIds,
      optionForm,
    );
    if (dropdownOptionsUnchanged(original.options, rows)) {
      return { title };
    }
    return { title, options: rowsToApiOptions(rows) };
  }

  return { title };
}

/** Form + dropdown list when hydrating from GET / list item. */
export function splitCustomFieldForForm(
  cf: CustomField,
  appliesMessageKey: string,
): {
  values: {
    owner_entity_type: string;
    is_transferable: boolean;
    title: string;
    type: CustomFieldType;
    default_value: string;
    length: string;
    width: string;
    unit: string;
    booleanDefault: "yes" | "no";
    option: string;
  };
  dropdownOptions: string[];
  /** Parallel to `dropdownOptions`: API option id, or `undefined` for new rows. */
  dropdownOptionIds: (string | undefined)[];
} {
  const type = apiTypeToFormType(cf.type);
  const default_value = "";
  const length = "0";
  const width = "0";
  const unit = "";
  const option = "";

  const base = {
    owner_entity_type: appliesMessageKey,
    is_transferable: cf.is_transferable,
    title: cf.title,
    type,
    default_value,
    length,
    width,
    unit,
    booleanDefault: "yes" as const,
    option,
  };

  const emptyDropdownIds: (string | undefined)[] = [undefined, undefined];

  if (cf.type === "text" && typeof cf.default_value === "string") {
    return {
      values: { ...base, default_value: cf.default_value },
      dropdownOptions: ["", ""],
      dropdownOptionIds: emptyDropdownIds,
    };
  }

  if (cf.type === "number" && isNumberDefault(cf.default_value)) {
    return {
      values: {
        ...base,
        default_value: String(cf.default_value.value),
        unit: cf.default_value.unit,
      },
      dropdownOptions: ["", ""],
      dropdownOptionIds: emptyDropdownIds,
    };
  }

  if (cf.type === "area" && isAreaDefault(cf.default_value)) {
    return {
      values: {
        ...base,
        length: String(cf.default_value.length),
        width: String(cf.default_value.width),
        unit: cf.default_value.unit,
      },
      dropdownOptions: ["", ""],
      dropdownOptionIds: emptyDropdownIds,
    };
  }

  if (cf.type === "boolean") {
    const v = cf.default_value;
    const yes =
      v === 1 || v === true || v === "1" || (typeof v === "string" && v.toLowerCase() === "true");
    return {
      values: {
        ...base,
        booleanDefault: yes ? "yes" : "no",
      },
      dropdownOptions: ["", ""],
      dropdownOptionIds: emptyDropdownIds,
    };
  }

  if (cf.type === "dropdown" && cf.options?.length) {
    const opts = cf.options;
    /** Put the default row first so the first input matches `defaultOption` / `isDefaultRow`. */
    const defaultIdx = opts.findIndex((o) => o.is_default);
    const ordered =
      defaultIdx >= 0
        ? [opts[defaultIdx], ...opts.filter((_, i) => i !== defaultIdx)]
        : [...opts];
    const strings = ordered.map((o) =>
      o.value == null ? "" : String(o.value),
    );
    const idsFromApi = ordered.map((o) => o.id);
    const dropdownOptions =
      strings.length >= 2 ? [...strings] : [...strings, "", ""];
    const dropdownOptionIds: (string | undefined)[] = dropdownOptions.map(
      (_, i) => idsFromApi[i],
    );
    const defaultOpt = ordered.find((o) => o.is_default);
    const defStr =
      defaultOpt && defaultOpt.value != null
        ? String(defaultOpt.value)
        : strings[0] ?? "";
    return {
      values: {
        ...base,
        option: defStr,
      },
      dropdownOptions,
      dropdownOptionIds,
    };
  }

  return {
    values: base,
    dropdownOptions: ["", ""],
    dropdownOptionIds: emptyDropdownIds,
  };
}
