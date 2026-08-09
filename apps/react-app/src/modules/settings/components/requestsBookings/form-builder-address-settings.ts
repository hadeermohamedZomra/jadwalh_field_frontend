/** Backend `address` question `settings.fields` slugs. */
export const AddressFieldKey = {
  ShortAddress: "short_address",
  Street: "street",
  Unit: "unit",
  City: "city",
  Province: "province",
  PostalCode: "postal_code",
} as const;

export type AddressFieldKeyValue =
  (typeof AddressFieldKey)[keyof typeof AddressFieldKey];

const ALL_ADDRESS_FIELDS = new Set<string>(Object.values(AddressFieldKey));

export const DEFAULT_ADDRESS_FIELD_KEYS: AddressFieldKeyValue[] = [
  AddressFieldKey.ShortAddress,
  AddressFieldKey.Street,
  AddressFieldKey.City,
  AddressFieldKey.Province,
];

export function isAddressFieldKey(value: string): value is AddressFieldKeyValue {
  return ALL_ADDRESS_FIELDS.has(value);
}

/** Humanize a backend field slug for display when no `title` is provided. */
export function formatAddressFieldKeyLabel(key: string): string {
  return key
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function resolveAddressFieldKeys(settings: unknown): AddressFieldKeyValue[] {
  return resolveAddressFieldEntries(settings).map((entry) => entry.key);
}

export interface AddressFieldEntry {
  key: AddressFieldKeyValue;
  /** Display title from the API (`title` / `label` / labels map). */
  label: string;
}

function pickAddressFieldKey(obj: Record<string, unknown>): string {
  return String(
    obj.key ?? obj.slug ?? obj.field ?? obj.name ?? obj.type ?? "",
  ).trim();
}

function pickAddressFieldLabel(obj: Record<string, unknown>, key: string): string {
  if (obj.title != null && String(obj.title).trim()) {
    return String(obj.title).trim();
  }
  if (obj.label != null && String(obj.label).trim()) {
    return String(obj.label).trim();
  }
  if (obj.name != null) {
    const name = String(obj.name).trim();
    if (name && name !== key && !isAddressFieldKey(name)) return name;
  }
  return "";
}

function readLabelsMap(settings: Record<string, unknown>): Record<string, string> {
  const raw = settings.labels ?? settings.field_labels ?? settings.titles;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v != null && String(v).trim()) out[k] = String(v).trim();
  }
  return out;
}

function parseFieldsArray(
  raw: unknown[],
  labelsMap: Record<string, string> = {},
): AddressFieldEntry[] {
  const entries: AddressFieldEntry[] = [];
  for (const entry of raw) {
    if (typeof entry === "string") {
      const key = entry.trim();
      if (!isAddressFieldKey(key)) continue;
      entries.push({
        key,
        label: labelsMap[key] ?? formatAddressFieldKeyLabel(key),
      });
      continue;
    }
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const obj = entry as Record<string, unknown>;
      const key = pickAddressFieldKey(obj);
      if (!isAddressFieldKey(key)) continue;
      const fromObj = pickAddressFieldLabel(obj, key);
      entries.push({
        key,
        label: fromObj || labelsMap[key] || formatAddressFieldKeyLabel(key),
      });
    }
  }
  return entries;
}

/**
 * Parse address `settings.fields` from the API.
 * Supports slug strings (`"street"`) and objects with `title`/`label`.
 * Labels always come from backend data (title/label/labels map) or the
 * backend field key itself — not from frontend i18n message ids.
 */
export function resolveAddressFieldEntries(settings: unknown): AddressFieldEntry[] {
  if (Array.isArray(settings)) {
    const entries = parseFieldsArray(settings);
    if (entries.length > 0) return entries;
  }

  if (settings && typeof settings === "object" && !Array.isArray(settings)) {
    const record = settings as Record<string, unknown>;
    const labelsMap = readLabelsMap(record);
    const raw = record.fields ?? record.address_fields;
    if (Array.isArray(raw)) {
      const entries = parseFieldsArray(raw, labelsMap);
      if (entries.length > 0) return entries;
    }
  }

  return DEFAULT_ADDRESS_FIELD_KEYS.map((key) => ({
    key,
    label: formatAddressFieldKeyLabel(key),
  }));
}

export function defaultAddressQuestionSettings(): {
  fields: AddressFieldKeyValue[];
} {
  return { fields: [...DEFAULT_ADDRESS_FIELD_KEYS] };
}
