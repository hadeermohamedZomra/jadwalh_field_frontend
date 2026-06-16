import { normalizeTaxRatePercentFloat } from "@/modules/settings/components/companyProfile/taxFormNormalize";
import { resolveTaxRatePercentFromTax } from "@/modules/invoices/invoice-financial-summary";

import type { InvoiceTaxJson } from "@/modules/invoices/invoice-create-payload";

/** Saved invoice value for a tax or payment term no longer in settings (or renamed). */
export interface InvoiceSelectSnapshot {
  id: number;
  label: string;
  taxRatePercent?: number;
  /** Full tax / tax group from show API (`tax_details` / `tax_json`). */
  savedTaxJson?: InvoiceTaxJson | null;
}

function unwrapRecord(v: unknown): Record<string, unknown> | null {
  if (v != null && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function pickPositiveInt(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) {
    return Math.trunc(v);
  }
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number.parseInt(v, 10);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

function pickId(raw: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    const n = pickPositiveInt(raw[k]);
    if (n != null) return n;
  }
  return null;
}

export function parsePaymentTermSnapshotFromShowRaw(
  raw: Record<string, unknown>,
): InvoiceSelectSnapshot | null {
  const nested =
    unwrapRecord(raw.payment_term) ??
    unwrapRecord(raw.paymentTerm) ??
    unwrapRecord(raw.payment_terms);

  const id =
    pickId(raw, ["payment_term_id", "payment_term_key", "paymentTermId"]) ??
    (nested ? pickId(nested, ["id"]) : null);

  const label =
    (nested?.name != null ? String(nested.name).trim() : "") ||
    String(raw.payment_name ?? raw.paymentName ?? "").trim();

  if (id == null) {
    if (!label) return null;
    return { id: 0, label };
  }

  return { id, label: label || String(id) };
}

/** Display label from GET invoice show (`payment_name`). */
export function readPaymentTermNameFromShowRaw(
  raw: Record<string, unknown>,
): string {
  const nested =
    unwrapRecord(raw.payment_term) ??
    unwrapRecord(raw.paymentTerm) ??
    unwrapRecord(raw.payment_terms);
  const fromNested =
    nested?.name != null ? String(nested.name).trim() : "";
  return (
    String(raw.payment_name ?? raw.paymentName ?? "").trim() || fromNested
  );
}

/** True when the form value is a settings term id, not a show `payment_name` string. */
export function isInvoicePaymentTermOptionId(
  value: string,
  options: ReadonlyArray<{ value: string }>,
): boolean {
  const trimmed = value.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return false;
  return options.some((o) => o.value === trimmed);
}

export function parseTaxSnapshotFromShowRaw(
  raw: Record<string, unknown>,
): InvoiceSelectSnapshot | null {
  const taxObj = unwrapRecord(raw.tax);
  const taxJson =
    unwrapRecord(raw.tax_details) ??
    unwrapRecord(raw.tax_json) ??
    unwrapRecord(raw.taxJson);
  const nested = taxObj ?? taxJson;

  const id =
    pickId(raw, ["tax_rate_id", "taxRateId", "tax_id"]) ??
    (nested ? pickId(nested, ["id"]) : null);

  if (id == null) return null;

  const label =
    (nested?.name != null ? String(nested.name).trim() : "") ||
    String(raw.tax_name ?? raw.taxName ?? "").trim() ||
    String(id);

  const taxRatePercent = resolveTaxRatePercentFromTax(nested ?? taxObj ?? taxJson);

  return {
    id,
    label,
    ...(taxRatePercent > 0 ? { taxRatePercent } : {}),
  };
}

/**
 * Display label for tax SearchableSelect: `Name (rate%)`, matching dropdown options.
 * Prefers live settings catalog; falls back to invoice snapshot with rate when absent.
 */
export function resolveInvoiceTaxSelectDisplayLabel(
  value: string,
  options: ReadonlyArray<{ value: string; text: string }>,
  snapshot: InvoiceSelectSnapshot | null | undefined,
  formatRateLabel?: (rate: number) => string,
): string | undefined {
  const trimmedValue = value.trim();
  if (!trimmedValue) return undefined;

  const fromCatalog = options.find((o) => o.value === trimmedValue)?.text?.trim();
  if (fromCatalog) return fromCatalog;

  if (snapshot != null && String(snapshot.id) === trimmedValue) {
    const name = snapshot.label.trim();
    if (!name) return undefined;
    const rate = snapshot.taxRatePercent;
    if (rate != null && rate > 0) {
      const rateSuffix = formatRateLabel
        ? `${formatRateLabel(rate)}%`
        : `${normalizeTaxRatePercentFloat(rate)}%`;
      return `${name} (${rateSuffix})`;
    }
    return name;
  }

  return resolveInvoiceSelectDisplayLabel(value, options, snapshot);
}

/**
 * Display label for SearchableSelect: prefers invoice show snapshot (saved on invoice)
 * over the current settings list so renamed/deleted terms still display correctly.
 */
export function resolveInvoiceSelectDisplayLabel(
  value: string,
  options: ReadonlyArray<{ value: string; text: string }>,
  snapshot: InvoiceSelectSnapshot | null | undefined,
): string | undefined {
  const trimmedValue = value.trim();
  if (snapshot != null && snapshot.label.trim() !== "") {
    const snapLabel = snapshot.label.trim();
    if (String(snapshot.id) === trimmedValue || snapLabel === trimmedValue) {
      return snapLabel;
    }
  }
  const fromList = options.find((o) => o.value === trimmedValue)?.text?.trim();
  if (fromList) return fromList;
  return undefined;
}
