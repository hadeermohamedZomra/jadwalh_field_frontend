export function resolveSourceInvoiceId(
  searchParams: URLSearchParams,
): number | null {
  const fromQuery = searchParams.get("source_invoice_id")?.trim();
  if (!fromQuery) return null;
  const parsed = Number(fromQuery);
  if (Number.isFinite(parsed) && parsed > 0) return Math.trunc(parsed);
  return null;
}
