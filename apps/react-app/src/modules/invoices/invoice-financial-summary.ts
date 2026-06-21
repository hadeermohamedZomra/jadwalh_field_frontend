import type { InvoiceSelectSnapshot } from "@/modules/invoices/invoice-show-snapshots";
import type { InvoiceTaxCatalog } from "@/modules/invoices/invoice-tax-details";
import { combinedTaxGroupRatePercent, normalizeTaxRatePercentFloat, parseTaxRatePercentInput } from "@/modules/settings/components/companyProfile/taxFormNormalize";
import type { CompanyTaxRate } from "@/modules/settings/types";
import { roundMoney2 } from "@/modules/requests/components/addRequest/moneyRounding";

/** Reads `rate_percent` or API `rate` from a tax list row. */
export function resolveTaxRatePercentFromTax(tax: unknown): number {
  if (tax == null || typeof tax !== "object") return 0;
  const o = tax as Record<string, unknown>;
  const raw = o.rate_percent ?? o.rate ?? o.ratePercent;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return normalizeTaxRatePercentFloat(raw);
  }
  const parsed = parseTaxRatePercentInput(String(raw ?? ""));
  return Number.isFinite(parsed) ? normalizeTaxRatePercentFloat(parsed) : 0;
}

export function getTaxRatePercentFromList(
  taxRates: ReadonlyArray<CompanyTaxRate>,
  selectedTaxId: number,
): number {
  if (!Number.isFinite(selectedTaxId) || selectedTaxId <= 0) return 0;
  const tax = taxRates.find(
    (t) => t.id != null && Number(t.id) === Number(selectedTaxId),
  );
  return resolveTaxRatePercentFromTax(tax);
}

/** True when settings taxes include a row or group marked `is_default` (not first-item fallback). */
export function taxCatalogHasExplicitDefault(
  catalog: InvoiceTaxCatalog,
): boolean {
  return (
    catalog.rates.some((t) => t.is_default && t.id != null) ||
    catalog.groups.some((g) => g.is_default && g.id != null)
  );
}

/** Settings taxes list row marked `is_default`, else first row with a server id. */
export function resolveDefaultTaxIdFromRates(
  taxRates: ReadonlyArray<CompanyTaxRate>,
): number {
  const def = taxRates.find((t) => t.is_default && t.id != null);
  if (def?.id != null) return Number(def.id);
  const first = taxRates.find((t) => t.id != null);
  return first?.id != null ? Number(first.id) : 0;
}

export function getTaxRatePercentFromCatalog(
  catalog: InvoiceTaxCatalog,
  selectedTaxId: number,
): number {
  if (!Number.isFinite(selectedTaxId) || selectedTaxId <= 0) return 0;
  const group = catalog.groups.find(
    (g) => g.id != null && Number(g.id) === Number(selectedTaxId),
  );
  if (group) return combinedTaxGroupRatePercent(group, catalog.rates);
  return getTaxRatePercentFromList(catalog.rates, selectedTaxId);
}

/** Tax block visible: form flag, saved line tax id, or (new invoice) settings default tax. */
export function invoiceTaxSectionShouldBeVisible(input: {
  showTax: boolean;
  selectedTaxId: number;
  taxCatalog: InvoiceTaxCatalog;
  isEditMode: boolean;
}): boolean {
  if (input.showTax || input.selectedTaxId > 0) return true;
  if (input.isEditMode) return false;
  return (
    taxCatalogHasExplicitDefault(input.taxCatalog) &&
    resolveDefaultTaxIdFromCatalog(input.taxCatalog) > 0
  );
}

export function resolveDefaultTaxIdFromCatalog(
  catalog: InvoiceTaxCatalog,
): number {
  const defGroup = catalog.groups.find((g) => g.is_default && g.id != null);
  if (defGroup?.id != null) return Number(defGroup.id);
  const defRate = catalog.rates.find((t) => t.is_default && t.id != null);
  if (defRate?.id != null) return Number(defRate.id);
  const firstGroup = catalog.groups.find((g) => g.id != null);
  if (firstGroup?.id != null) return Number(firstGroup.id);
  return resolveDefaultTaxIdFromRates(catalog.rates);
}

/** True when settings include at least one selectable tax rate or group. */
export function invoiceTaxCatalogHasOptions(
  catalog: InvoiceTaxCatalog,
): boolean {
  return (
    catalog.rates.some((r) => r.id != null) ||
    catalog.groups.some((g) => g.id != null)
  );
}

/** Settings tax marked `is_default` only — used when opening the tax section. */
export function resolveExplicitDefaultTaxIdFromCatalog(
  catalog: InvoiceTaxCatalog,
): number {
  const defGroup = catalog.groups.find((g) => g.is_default && g.id != null);
  if (defGroup?.id != null) return Number(defGroup.id);
  const defRate = catalog.rates.find((t) => t.is_default && t.id != null);
  if (defRate?.id != null) return Number(defRate.id);
  return 0;
}

/**
 * Tax rate for totals: snapshot, then catalog (single rate or group sum), then flat rates list.
 */
/** True when the form has a selectable tax id (settings catalog or saved invoice snapshot). */
export function isValidInvoiceTaxSelection(
  selectedTaxId: number,
  catalog: InvoiceTaxCatalog,
  staleTaxSnapshot?: InvoiceSelectSnapshot | null,
): boolean {
  if (!Number.isFinite(selectedTaxId) || selectedTaxId <= 0) return false;
  if (
    catalog.rates.some(
      (rate) => rate.id != null && Number(rate.id) === selectedTaxId,
    ) ||
    catalog.groups.some(
      (group) => group.id != null && Number(group.id) === selectedTaxId,
    )
  ) {
    return true;
  }
  return (
    staleTaxSnapshot != null &&
    Number(staleTaxSnapshot.id) === selectedTaxId
  );
}

export function getTaxRatePercentForInvoiceCatalog(
  catalog: InvoiceTaxCatalog,
  selectedTaxId: number,
  staleTaxSnapshot?: InvoiceSelectSnapshot | null,
): number {
  if (
    staleTaxSnapshot != null &&
    Number(staleTaxSnapshot.id) === Number(selectedTaxId) &&
    staleTaxSnapshot.taxRatePercent != null &&
    staleTaxSnapshot.taxRatePercent > 0
  ) {
    return staleTaxSnapshot.taxRatePercent;
  }
  return getTaxRatePercentFromCatalog(catalog, selectedTaxId);
}

/**
 * Tax rate for totals: prefers invoice show snapshot (saved on invoice), then settings list.
 */
export function getTaxRatePercentForInvoice(
  taxRates: ReadonlyArray<CompanyTaxRate>,
  selectedTaxId: number,
  staleTaxSnapshot?: InvoiceSelectSnapshot | null,
): number {
  if (
    staleTaxSnapshot != null &&
    Number(staleTaxSnapshot.id) === Number(selectedTaxId) &&
    staleTaxSnapshot.taxRatePercent != null &&
    staleTaxSnapshot.taxRatePercent > 0
  ) {
    return staleTaxSnapshot.taxRatePercent;
  }
  return getTaxRatePercentFromList(taxRates, selectedTaxId);
}

/** `1` = percentage, `2` = fixed amount (matches form `discount_type`). */
export type InvoiceDiscountTypeKey = "1" | "2";

export interface InvoiceFinancialSummaryInput {
  subtotal: number;
  showDiscount: boolean;
  discountType: InvoiceDiscountTypeKey | string;
  discountAmount: number;
  showTax: boolean;
  taxRatePercent: number;
}

export interface InvoiceFinancialSummary {
  subtotal: number;
  discountValue: number;
  afterDiscount: number;
  taxAmount: number;
  /** Subtotal − discount + tax */
  total: number;
  /** (subtotal − discount) × tax multiplier; multiplier is `1 + tax%` when tax applies, else `1` */
  invoiceBalance: number;
}

function computeDiscountValue(
  subtotal: number,
  showDiscount: boolean,
  discountType: string,
  discountAmount: number,
): number {
  if (!showDiscount || discountAmount <= 0) return 0;
  if (discountType === "1") {
    return roundMoney2((subtotal * discountAmount) / 100);
  }
  return roundMoney2(discountAmount);
}

/**
 * Invoice totals for UI and API payload.
 * Balance = (subtotal − discount) × (1 + taxRate/100) when tax is enabled, else (subtotal − discount).
 */
export function computeInvoiceFinancialSummary(
  input: InvoiceFinancialSummaryInput,
): InvoiceFinancialSummary {
  const subtotal = roundMoney2(input.subtotal);
  const discountValue = computeDiscountValue(
    subtotal,
    input.showDiscount,
    input.discountType,
    input.discountAmount,
  );
  const afterDiscount = roundMoney2(subtotal - discountValue);

  const taxRateDecimal =
    input.showTax && input.taxRatePercent > 0 ? input.taxRatePercent / 100 : 0;
  const taxMultiplier = 1 + taxRateDecimal;

  const taxAmount =
    taxRateDecimal > 0 ? roundMoney2(afterDiscount * taxRateDecimal) : 0;
  const total = roundMoney2(afterDiscount + taxAmount);
  const invoiceBalance = roundMoney2(afterDiscount * taxMultiplier);

  return {
    subtotal,
    discountValue,
    afterDiscount,
    taxAmount,
    total,
    invoiceBalance,
  };
}
