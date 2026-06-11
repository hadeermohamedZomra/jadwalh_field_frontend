import { getBackendValidationErrors } from "@/utils/form-errors";

function firstErrorMessage(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/** Laravel / API field keys that relate to invoice tax on create/update. */
export function isInvoiceTaxApiField(key: string): boolean {
  const normalized = key.trim().toLowerCase();
  if (
    normalized === "total_tax" ||
    normalized === "tax_total" ||
    normalized === "tax_amount" ||
    normalized === "show_tax" ||
    normalized === "tax" ||
    normalized === "tax_id" ||
    normalized === "tax_rate_id" ||
    normalized === "tax_details"
  ) {
    return true;
  }
  return (
    normalized.startsWith("tax_details.") ||
    normalized.startsWith("tax_details[")
  );
}

/** Collects tax-related validation messages from a failed invoice save response. */
export function collectInvoiceTaxApiErrorMessages(error: unknown): string[] {
  const apiErrors = getBackendValidationErrors(error);
  if (!apiErrors || typeof apiErrors !== "object") return [];

  const messages: string[] = [];
  for (const [field, value] of Object.entries(apiErrors)) {
    if (!isInvoiceTaxApiField(field)) continue;
    const message = firstErrorMessage(value)?.trim();
    if (message) messages.push(message);
  }
  return messages;
}
