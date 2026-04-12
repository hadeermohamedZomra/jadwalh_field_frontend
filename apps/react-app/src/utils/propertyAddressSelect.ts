import type { PropertyAddressApi } from "@/services/types";
import type { SearchableSelectOption } from "@jadwalh-field/ui";

/** Street, city, province (comma-separated), or `short_address` when those are empty. */
export function propertyAddressToSelectOption(
  p: PropertyAddressApi,
): SearchableSelectOption {
  const parts = [p.street, p.city, p.province]
    .map((s) => (s == null ? "" : String(s).trim()))
    .filter(Boolean);
  const description =
    parts.length > 0
      ? parts.join(", ")
      : (p.short_address?.trim() || undefined);

  return {
    value: String(p.id),
    text: p.title,
    ...(description ? { description } : {}),
  };
}
