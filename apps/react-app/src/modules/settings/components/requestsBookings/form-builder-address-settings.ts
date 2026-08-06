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

export function resolveAddressFieldKeys(settings: unknown): AddressFieldKeyValue[] {
  return resolveAddressFieldEntries(settings).map((entry) => entry.key);
}

export interface AddressFieldEntry {
  key: AddressFieldKeyValue;
  label: string;
}

/**
 * Parse `settings.fields` entries. Each entry is either a slug string
 * (`"street"`) or an object (`{ key|slug, label }`). Labels come from the
 * backend when present; otherwise they are empty.
 */
export function resolveAddressFieldEntries(settings: unknown): AddressFieldEntry[] {
  if (settings && typeof settings === "object" && !Array.isArray(settings)) {
    const raw = (settings as Record<string, unknown>).fields;
    if (Array.isArray(raw)) {
      const entries: AddressFieldEntry[] = [];
      for (const entry of raw) {
        if (typeof entry === "string") {
          const key = entry.trim();
          if (isAddressFieldKey(key)) entries.push({ key, label: "" });
          continue;
        }
        if (entry && typeof entry === "object" && !Array.isArray(entry)) {
          const obj = entry as Record<string, unknown>;
          const key = String(obj.key ?? obj.slug ?? obj.field ?? "").trim();
          if (!isAddressFieldKey(key)) continue;
          entries.push({
            key,
            label: String(obj.label ?? obj.title ?? obj.name ?? "").trim(),
          });
        }
      }
      if (entries.length > 0) return entries;
    }
  }
  return DEFAULT_ADDRESS_FIELD_KEYS.map((key) => ({ key, label: "" }));
}

export function defaultAddressQuestionSettings(): {
  fields: AddressFieldKeyValue[];
} {
  return { fields: [...DEFAULT_ADDRESS_FIELD_KEYS] };
}
