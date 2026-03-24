/**
 * Parse `unit_price` from API payloads (number or numeric string).
 * Keeps finite numbers as-is; does not collapse valid `0` to a default.
 */
export function coalesceUnitPriceFromApi(raw: unknown): number {
  if (raw == null || raw === "") return 0;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  const s = String(raw).trim().replace(/,/g, "");
  if (!s) return 0;
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}
