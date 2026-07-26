import type {
  AddInvoiceFormData,
  InvoiceType,
} from "@/modules/invoices/components/addInvoice/constants";
import { InvoiceTypeEnum } from "@/modules/invoices/components/addInvoice/constants";
import type { InvoiceTaxJson } from "@/modules/invoices/invoice-create-payload";
import { resolveTaxRatePercentFromTax } from "@/modules/invoices/invoice-financial-summary";
import type { InvoiceSelectSnapshot } from "@/modules/invoices/invoice-show-snapshots";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { normalizeDateToApiYmd } from "@/utils/date";
import { coalesceUnitPriceFromApi } from "@/utils/coalesce-unit-price";

function asRecord(v: unknown): Record<string, unknown> | null {
  if (v != null && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function positiveInt(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) {
    return Math.trunc(v);
  }
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number.parseInt(v, 10);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

function isTruthyFlag(v: unknown): boolean {
  return v === true || v === 1 || v === "1";
}

/** Undo legacy save shape where description was `title — description`. */
export function normalizeHydratedLineDescription(
  title: string,
  description: string,
): string {
  const t = title.trim();
  const d = description.trim();
  if (!d) return "";
  if (t && d === t) return "";
  if (t) {
    const prefixed = `${t} — `;
    if (d.startsWith(prefixed)) return d.slice(prefixed.length).trim();
  }
  return d;
}

/** Team member id for sales person (`user_id` / nested `sales_person`). */
export function readInvoiceUserIdFromShowRaw(
  raw: Record<string, unknown>,
): string {
  const direct =
    positiveInt(raw.user_id) ??
    positiveInt(raw.salesperson_id) ??
    positiveInt(raw.sales_person_id);
  if (direct != null) return String(direct);
  const sp = asRecord(raw.sales_person) ?? asRecord(raw.salesPerson);
  if (sp != null) {
    const id = positiveInt(sp.id);
    if (id != null) return String(id);
  }
  return "";
}

/** Mirrors backend `invoice_type_enum`; defaults to Simplified Vat Invoice when absent. */
export function readInvoiceTypeFromShowRaw(
  raw: Record<string, unknown>,
): InvoiceType {
  const t = raw.type_key ?? raw.type;
  if (t === InvoiceTypeEnum.VatInvoice || t === "2") {
    return InvoiceTypeEnum.VatInvoice;
  }
  return InvoiceTypeEnum.SimplifiedVatInvoice;
}

/** Reads saved invoice `title` / `subject`. */
export function readInvoiceSubjectFromShowRaw(raw: Record<string, unknown>): string {
  const title = raw.title;
  if (title != null && String(title).trim() !== "") return String(title).trim();
  const subject = raw.subject;
  if (subject != null && String(subject).trim() !== "") {
    return String(subject).trim();
  }
  return "";
}

/** `0` = none, `1` = percent, `2` = fixed (form keys). */
export function readInvoiceDiscountTypeFromShowRaw(
  raw: Record<string, unknown>,
): AddInvoiceFormData["discount_type"] {
  const t = raw.discount_type;
  if (t === 1 || t === "1") return "1";
  if (t === 2 || t === "2") return "2";
  return "0";
}

export function readInvoiceShowDiscountFromShowRaw(
  raw: Record<string, unknown>,
): boolean {
  if (isTruthyFlag(raw.show_discount)) return true;
  const discountValue =
    Number(raw.discount_value ?? raw.discount_amount ?? raw.discount) || 0;
  const totalDiscount = Number(raw.total_discount) || 0;
  if (discountValue > 0 || totalDiscount > 0) return true;
  return raw.discount_type != null && raw.discount_type !== "";
}

export function readInvoiceDiscountAmountFromShowRaw(
  raw: Record<string, unknown>,
): number {
  return (
    Number(raw.discount_value ?? raw.discount ?? raw.discount_amount) || 0
  );
}

export function readInvoiceShowTaxFromShowRaw(raw: Record<string, unknown>): boolean {
  if (isTruthyFlag(raw.show_tax)) return true;
  if (readInvoiceTaxSelectIdFromShowRaw(raw) > 0) return true;
  if (Number(raw.total_tax ?? raw.tax_amount ?? raw.tax) > 0) return true;
  const taxDetails = asRecord(raw.tax_details) ?? asRecord(raw.tax_json);
  return taxDetails != null;
}

export function readInvoiceTaxSelectIdFromShowRaw(
  raw: Record<string, unknown>,
): number {
  const taxDetails = asRecord(raw.tax_details) ?? asRecord(raw.tax_json);
  const fromDetails = taxDetails ? positiveInt(taxDetails.id) : null;
  if (fromDetails != null) return fromDetails;
  const fromTax = asRecord(raw.tax);
  if (fromTax) {
    const id = positiveInt(fromTax.id);
    if (id != null) return id;
  }
  const taxId = positiveInt(raw.tax_rate_id ?? raw.tax_id ?? raw.taxRateId);
  return taxId ?? 0;
}

export function readInvoiceTaxJsonFromShowRaw(
  raw: Record<string, unknown>,
): InvoiceTaxJson | null {
  const nested =
    asRecord(raw.tax_details) ??
    asRecord(raw.tax_json) ??
    asRecord(raw.taxJson) ??
    asRecord(raw.tax);
  if (!nested) return null;

  const id = positiveInt(nested.id);
  if (id == null) return null;

  const isGroup = isTruthyFlag(nested.is_group);
  const itemsRaw = nested.items;
  let items: InvoiceTaxJson["items"] = null;

  if (Array.isArray(itemsRaw)) {
    const parsed: NonNullable<InvoiceTaxJson["items"]> = [];
    for (let i = 0; i < itemsRaw.length; i++) {
      const row = asRecord(itemsRaw[i]);
      if (!row) continue;
      const itemId = positiveInt(row.id);
      if (itemId == null) continue;
      parsed.push({
        id: itemId,
        name: String(row.name ?? ""),
        rate: Number(row.rate) || 0,
        value: Number(row.value) || 0,
      });
    }
    if (parsed.length > 0) items = parsed;
  }

  return {
    is_group: isGroup ? 1 : 0,
    id,
    name: String(nested.name ?? ""),
    value: Number(nested.value) || 0,
    rate: resolveTaxRatePercentFromTax(nested),
    items,
  };
}

export function readInvoiceTaxSnapshotFromShowRaw(
  raw: Record<string, unknown>,
): InvoiceSelectSnapshot | null {
  const savedTaxJson = readInvoiceTaxJsonFromShowRaw(raw);
  const id = savedTaxJson?.id ?? readInvoiceTaxSelectIdFromShowRaw(raw);
  if (id <= 0) return null;

  const nested =
    asRecord(raw.tax_details) ??
    asRecord(raw.tax_json) ??
    asRecord(raw.tax);
  const label =
    (savedTaxJson?.name?.trim() ?? "") ||
    (nested?.name != null ? String(nested.name).trim() : "") ||
    String(raw.tax_name ?? raw.taxName ?? "").trim() ||
    String(id);

  const taxRatePercent =
    savedTaxJson?.rate ??
    resolveTaxRatePercentFromTax(nested ?? savedTaxJson);

  return {
    id,
    label,
    ...(taxRatePercent > 0 ? { taxRatePercent } : {}),
    ...(savedTaxJson ? { savedTaxJson } : {}),
  };
}

export function readInvoiceClientMessageBlockFromShowRaw(
  raw: Record<string, unknown>,
): boolean {
  if (isTruthyFlag(raw.show_client_message_block)) return true;
  return String(raw.client_message ?? "").trim().length > 0;
}

export function readInvoiceContractBlockFromShowRaw(
  raw: Record<string, unknown>,
): boolean {
  if (isTruthyFlag(raw.show_contract_block)) return true;
  return String(raw.contract_disclaimer ?? "").trim().length > 0;
}

/** Build product lines from show `items` / `products` without Array#map. */
export function readInvoiceServiceItemsFromShowRaw(
  raw: Record<string, unknown>,
): ProductServiceItem[] {
  const lines: unknown[] = Array.isArray(raw.items)
    ? raw.items
    : Array.isArray(raw.products)
      ? raw.products
      : [];

  const result: ProductServiceItem[] = [];
  for (let index = 0; index < lines.length; index++) {
    const line = asRecord(lines[index]);
    if (!line) continue;

    const itemTypeRaw = line.item_type ?? line.itemType;
    const isCustom =
      itemTypeRaw === "custom" ||
      itemTypeRaw === "custom_line" ||
      line.is_private === true ||
      line.is_private === 1;
    const isService =
      itemTypeRaw === "service" || itemTypeRaw === 2 || itemTypeRaw === "2";

    const serviceDateRaw = line.service_date ?? line.serviceDate;
    const serviceDate = normalizeDateToApiYmd(
      serviceDateRaw != null ? String(serviceDateRaw) : undefined,
    );

    const title = String(line.title ?? line.name ?? "");
    const rawDescription = String(line.description ?? "");

    result.push({
      id: line.id != null ? String(line.id) : `inv-prod-${index}`,
      productId:
        line.product_id != null ? Number(line.product_id) : undefined,
      item_type: isCustom ? undefined : isService ? 2 : 1,
      is_private: isCustom,
      title,
      description: normalizeHydratedLineDescription(title, rawDescription),
      qty: Number(line.quantity ?? line.qty) || 0,
      unitPrice: coalesceUnitPriceFromApi(line.unit_price ?? line.unitPrice),
      unitCost: Number(line.unit_cost ?? line.unitCost) || 0,
      markupPercent: Number(line.markup ?? line.mark_up) || 0,
      serviceDate,
      attachments: [],
    });
  }
  return result;
}

function formatLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Normalizes API date strings to `yyyy-MM-dd` for SyncfusionDatePicker. */
export function normalizeInvoiceFormDateFromApi(raw: unknown): string {
  if (raw == null) return "";
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const fromEpoch = new Date(raw);
    if (!Number.isNaN(fromEpoch.getTime())) return formatLocalIsoDate(fromEpoch);
  }

  const s = String(raw).trim();
  if (!s) return "";

  const isoDay = s.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDay)) return isoDay;

  const dmyMatch = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1]!.padStart(2, "0");
    const month = dmyMatch[2]!.padStart(2, "0");
    const year = dmyMatch[3]!;
    return `${year}-${month}-${day}`;
  }

  const ymdMatch = s.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1]!;
    const month = ymdMatch[2]!.padStart(2, "0");
    const day = ymdMatch[3]!.padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const parsed = new Date(s.includes("T") ? s : `${s}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "";
  return formatLocalIsoDate(parsed);
}

function pickDateField(
  raw: Record<string, unknown>,
  keys: readonly string[],
): string {
  for (const key of keys) {
    const value = raw[key];
    if (value == null || String(value).trim() === "") continue;
    const normalized = normalizeInvoiceFormDateFromApi(value);
    if (normalized) return normalized;
  }
  return "";
}

const DUE_DATE_KEYS = [
  "due_date",
  "dueDate",
  "payment_due_date",
  "paymentDueDate",
  "due_at",
  "dueAt",
  "custom_due_date",
  "customDueDate",
] as const;

export function readInvoiceDueDateFromShowRaw(
  raw: Record<string, unknown>,
): string {
  const direct = pickDateField(raw, DUE_DATE_KEYS);
  if (direct) return direct;

  for (const nestKey of ["invoice", "data", "attributes"] as const) {
    const nested = raw[nestKey];
    if (nested != null && typeof nested === "object" && !Array.isArray(nested)) {
      const fromNested = pickDateField(
        nested as Record<string, unknown>,
        DUE_DATE_KEYS,
      );
      if (fromNested) return fromNested;
    }
  }

  const paymentTerm =
    asRecord(raw.payment_term) ??
    asRecord(raw.paymentTerm) ??
    asRecord(raw.payment_terms);
  if (paymentTerm) {
    const fromTerm = pickDateField(paymentTerm, DUE_DATE_KEYS);
    if (fromTerm) return fromTerm;
  }

  return "";
}

export function resolveInvoiceDueDateForForm(input: {
  showRaw?: Record<string, unknown> | null;
  /** Optional fallback (e.g. due date passed via router state from invoice detail). */
  viewDueDate?: string | null;
}): string {
  const fromShow = input.showRaw
    ? readInvoiceDueDateFromShowRaw(input.showRaw)
    : "";
  if (fromShow) return fromShow;
  return normalizeInvoiceFormDateFromApi(input.viewDueDate);
}

export function readInvoiceIssueDateFromShowRaw(
  raw: Record<string, unknown>,
): string {
  for (const key of [
    "issue_date",
    "issued_date",
    "issued_at",
    "issueDate",
  ] as const) {
    const value = raw[key];
    if (value != null && String(value).trim() !== "") {
      return normalizeInvoiceFormDateFromApi(value);
    }
  }
  return "";
}
