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
  if (settings && typeof settings === "object" && !Array.isArray(settings)) {
    const raw = (settings as Record<string, unknown>).fields;
    if (Array.isArray(raw) && raw.length > 0) {
      const keys = raw
        .map((entry) => String(entry).trim())
        .filter(isAddressFieldKey);
      if (keys.length > 0) return keys;
    }
  }
  return [...DEFAULT_ADDRESS_FIELD_KEYS];
}

export function defaultAddressQuestionSettings(): {
  fields: AddressFieldKeyValue[];
} {
  return { fields: [...DEFAULT_ADDRESS_FIELD_KEYS] };
}
