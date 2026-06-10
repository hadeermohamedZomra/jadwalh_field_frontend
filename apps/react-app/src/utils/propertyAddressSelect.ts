import type { PropertyAddressApi } from "@/services/types";
import type { SearchableSelectOption } from "@jadwalh-field/ui";

/** Client card / invoice property line: city, province, street; else title. */
export function formatPropertyAddressCardLine(
  address: Pick<
    PropertyAddressApi,
    "city" | "province" | "street" | "short_address" | "title"
  >,
): string {
  const parts = [address.city, address.province, address.street]
    .map((s) => (s == null ? "" : String(s).trim()))
    .filter(Boolean);
  if (parts.length > 0) return parts.join(", ");
  const short = address.short_address?.trim();
  if (short) return short;
  return address.title?.trim() || "";
}

/** Dropdown option — title + address line (city, province, street). */
export function propertyAddressToSelectOption(
  p: PropertyAddressApi,
): SearchableSelectOption {
  const description = formatPropertyAddressCardLine(p);
  const title = p.title?.trim() || "";

  return {
    value: String(p.id),
    text: title,
    ...(description && description !== title ? { description } : {}),
  };
}
