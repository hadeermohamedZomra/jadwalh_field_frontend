/**
 * Backend expects numeric `item_type` on private product lines: 1 = product, 2 = service.
 * FormData values are strings; callers should use `String(...)` when appending.
 */
export type PrivateLineItemTypeApi = 1 | 2;

export function resolvePrivateLineItemType(
  value: unknown,
  fallback: PrivateLineItemTypeApi = 1,
): PrivateLineItemTypeApi {
  const n = Number(value);
  if (n === 1 || n === 2) return n as PrivateLineItemTypeApi;

  if (typeof value === "string") {
    const s = value.trim().toLowerCase();
    if (s === "product" || s === "1") return 1;
    if (s === "service" || s === "2") return 2;
  }

  return fallback;
}
