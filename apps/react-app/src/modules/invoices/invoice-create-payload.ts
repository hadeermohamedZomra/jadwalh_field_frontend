import type {
  AddInvoiceFormData,
  InvoiceType,
} from "@/modules/invoices/components/addInvoice/constants";
import {
  clientViewVisibilityToApiPayload,
  DEFAULT_CLIENT_VIEW_VISIBILITY,
  type ClientHubVisibilityApi,
  type ClientViewVisibility,
} from "@/modules/invoices/clientHubVisibility";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { normalizeDateToApiYmd } from "@/utils/date";
import {
  computeInvoiceFinancialSummary,
  getTaxRatePercentFromCatalog,
  isValidInvoiceTaxSelection,
} from "@/modules/invoices/invoice-financial-summary";
import type { InvoiceSelectSnapshot } from "@/modules/invoices/invoice-show-snapshots";
import {
  buildInvoiceTaxJson,
  type InvoiceTaxCatalog,
} from "@/modules/invoices/invoice-tax-details";
import {
  productLineTotal,
} from "@/modules/requests/components/addRequest/moneyRounding";
import {
  findPaymentTermByFormValue,
  isInvoiceCustomDatePaymentTermSelected,
} from "@/modules/invoices/invoice-payment-terms";
import { QTY_MAX, LINE_DESCRIPTION_MAX } from "@/modules/requests/components/productService/AddServiceProductModal/lineItemBoundedNumericValidation";
import { parseInvoiceAddressIdsAsNumbers } from "@/modules/invoices/utils/invoiceAddressIds";
import type { InvoiceJobsWithVisitsPayload } from "@/services/invoice-jobs-service";
import type {
  InvoiceClientJob,
  InvoiceClientJobSelection,
} from "@/modules/invoices/types/invoice-selectable-job";
import { computeInvoiceProductsSubtotal } from "@/modules/invoices/utils/invoiceJobSelection";

export type InvoiceItemTypeApi = "service" | "product" | "custom";
export type InvoiceDiscountTypeApi = "1" | "2";

export interface InvoiceTaxJsonItem {
  id: number;
  name: string;
  value: number;
  rate: number;
}

/** Internal tax snapshot (hydrate / financial math). */
export interface InvoiceTaxJson {
  is_group: 0 | 1;
  id: number;
  name: string;
  value: number;
  rate: number;
  items: InvoiceTaxJsonItem[] | null;
}

/** POST/PUT `tax_details` body shape. */
export interface InvoiceTaxDetails {
  is_group: boolean;
  id: number;
  name: string;
  rate: number;
  value: number;
  items: InvoiceTaxJsonItem[] | null;
}

function taxJsonToApiDetails(tax: InvoiceTaxJson | null): InvoiceTaxDetails | null {
  if (tax == null) return null;
  const isGroup = tax.is_group === 1;
  return {
    is_group: isGroup,
    id: tax.id,
    name: tax.name,
    rate: tax.rate,
    value: tax.value,
    /** Non-group taxes must send `items: []`, not `null`. */
    items: isGroup ? (tax.items ?? []) : [],
  };
}

export interface CreateInvoiceItemPayload {
  id?: number;
  product_id?: number;
  name?: string;
  description: string;
  quantity: number;
  unit_price: number;
  /** Line total (quantity × unit_price), rounded to 2 decimals. */
  total: number;
  item_type: InvoiceItemTypeApi;
  service_date?: string;
  visit_id?: number;
}

/** POST/PUT `…/member/invoices` body. */
export interface CreateInvoicePayload {
  number?: number;
  client_id: number;
  address_ids: number[];
  type?: InvoiceType;
  /** Linked jobs / visits from the jobs selection modal; `null` when none selected. */
  jobs_with_visits?: InvoiceJobsWithVisitsPayload[] | null;
  user_id?: number;
  title?: string;
  issue_date?: string;
  due_date?: string | null;
  payment_term_id?: number | null;
  sub_total?: number;
  discount_type?: number;
  discount_value?: number;
  total_discount?: number;
  total_tax?: number;
  tax_details?: InvoiceTaxDetails | null;
  total?: number;
  balance?: number;
  client_message?: string;
  contract_disclaimer?: string;
  client_view?: ClientHubVisibilityApi;
  products: CreateInvoiceItemPayload[];
  /** `1` to save the selected payment term as this client's default; `0` otherwise. */
  set_payment_term_as_default: number;
}

export interface InvoiceItemRecord extends CreateInvoiceItemPayload {
  id?: number;
}

export interface InvoiceCreatedRecord {
  id: number;
  customer_id?: number;
  job_id?: number | null;
  invoice_number?: string;
  issue_date?: string | null;
  due_date?: string | null;
  subtotal?: number;
  tax_amount?: number;
  total_amount?: number;
  balance?: number;
  status?: string;
  notes?: string | null;
  terms?: string | null;
  products: InvoiceItemRecord[];
}

/** Save/create API result including the raw response body for id resolution. */
export interface InvoiceSaveResult {
  invoice: InvoiceCreatedRecord;
  responseBody: unknown;
}

export function resolveCreatedInvoiceRecordId(
  invoice: InvoiceCreatedRecord,
  fallbackId?: number,
): number | null {
  if (Number.isFinite(invoice.id) && invoice.id > 0) {
    return Math.trunc(invoice.id);
  }
  if (fallbackId != null && Number.isFinite(fallbackId) && fallbackId > 0) {
    return Math.trunc(fallbackId);
  }
  return null;
}

/**
 * Resolves the invoice id for post-save navigation.
 * Edit flows use the URL param; create flows use `invoice_id` / `id` from the API body.
 */
export function resolveInvoiceIdAfterSave(
  invoice: InvoiceCreatedRecord,
  urlInvoiceId?: number,
  responseBody?: unknown,
): number | null {
  if (
    urlInvoiceId != null &&
    Number.isFinite(urlInvoiceId) &&
    urlInvoiceId > 0
  ) {
    return Math.trunc(urlInvoiceId);
  }

  if (responseBody != null) {
    const fromBody = extractCreatedInvoiceId(responseBody);
    if (fromBody > 0) return fromBody;
  }

  const fromRecord = resolveCreatedInvoiceRecordId(invoice);
  if (fromRecord != null) return fromRecord;

  const extracted = extractCreatedInvoiceId(invoice);
  return extracted > 0 ? extracted : null;
}

/** Walks common API shapes to find a created/updated invoice id. */
export function extractCreatedInvoiceId(body: unknown): number {
  const visited = new Set<unknown>();

  const walk = (value: unknown, depth: number): number => {
    if (value == null || depth > 8) return 0;
    if (typeof value === "object" && value !== null) {
      if (visited.has(value)) return 0;
      visited.add(value);
    }

    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
      return Math.trunc(value);
    }
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (/^\d+$/.test(trimmed)) {
        const parsed = Number(trimmed);
        if (parsed > 0) return parsed;
      }
      return 0;
    }
    if (typeof value !== "object") return 0;

    if (Array.isArray(value)) {
      for (const item of value) {
        const found = walk(item, depth + 1);
        if (found > 0) return found;
      }
      return 0;
    }

    const record = value as Record<string, unknown>;
    for (const key of ["id", "invoice_id", "invoiceId", "resource_id"]) {
      if (!(key in record)) continue;
      const parsed = Number(record[key]);
      if (Number.isFinite(parsed) && parsed > 0) return Math.trunc(parsed);
    }
    for (const key of ["data", "invoice", "result", "attributes", "record"]) {
      if (!(key in record)) continue;
      const found = walk(record[key], depth + 1);
      if (found > 0) return found;
    }
    return 0;
  };

  return walk(body, 0);
}

export type InvoiceSaveIntent = "draft" | "sent" | "verified";

export interface BuildCreateInvoiceInput {
  form: AddInvoiceFormData;
  products: ProductServiceItem[];
  taxRatePercent?: number;
  taxRateName?: string;
  /** Saved tax group / rate from show API when editing. */
  savedTaxJson?: InvoiceTaxJson | null;
  /** Settings tax rates + groups for building `tax_details.items`. */
  taxCatalog?: InvoiceTaxCatalog;
  /** When true, include persisted line `id` values for PUT. */
  forUpdate?: boolean;
  /** Optional explicit issue date (yyyy-mm-dd); omitted when unset. */
  issueDateIso?: string;
  /** Client Hub line visibility toggles from the form modal. */
  clientView?: ClientViewVisibility;
  /**
   * Edit only: payment term id loaded from show API.
   * When the form value is unchanged, `payment_term_id` is sent as `null`.
   */
  originalPaymentTermId?: number | null;
  /** Edit only: `payment_name` from show API (form displays name, not id). */
  originalPaymentTermName?: string | null;
  /** Resolves `payment_terms` form value (term name) to `payment_term_id`. */
  paymentTermCatalog?: ReadonlyArray<{ id: number; name: string }>;
  /** Edit: saved payment term label when it is no longer in settings. */
  stalePaymentTermLabel?: string | null;
  /** Edit: payment term id from show API. */
  editPaymentTermId?: number | null;
  /** When false, `set_payment_term_as_default` is always sent as `0`. */
  canSetPaymentTermAsDefault?: boolean;
  /** Linked jobs / visits from the jobs popup; `null` when none selected. */
  jobsWithVisits?: InvoiceJobsWithVisitsPayload[] | null;
  /** Selected jobs/visits from the jobs popup (create flow). */
  invoiceJobSelections?: InvoiceClientJobSelection[];
  /** Client jobs catalog for resolving backend totals on linked jobs. */
  clientJobsCatalog?: InvoiceClientJob[];
}

function resolveInvoiceProductsSubtotal(input: BuildCreateInvoiceInput): number {
  return computeInvoiceProductsSubtotal(input.products);
}

/** True when the tax input is visible (not the “Add tax” link). */
export function isInvoiceTaxSectionActive(options: {
  isTaxSectionOpen: boolean;
  taxSectionOptedOut?: boolean;
}): boolean {
  return options.isTaxSectionOpen && options.taxSectionOptedOut !== true;
}

/**
 * Maps UI tax section state to form flags used for validation and API payload.
 * Closed → no tax validation, no tax fields in payload.
 * Open → validate tax and send `tax_details` + `total_tax`.
 */
export function withEffectiveInvoiceTaxFlags(
  form: AddInvoiceFormData,
  options: { isTaxSectionOpen: boolean; taxSectionOptedOut?: boolean },
): AddInvoiceFormData {
  if (!isInvoiceTaxSectionActive(options)) {
    return {
      ...form,
      show_tax: false,
      tax_amount: 0,
    };
  }
  return {
    ...form,
    show_tax: true,
  };
}

/** Resolves tax flags for validation/payload; keeps saved tax when form has a selection. */
export function resolveInvoiceEffectiveTaxForm(
  form: AddInvoiceFormData,
  options: {
    isTaxSectionOpen: boolean;
    taxSectionOptedOut?: boolean;
    taxCatalog?: InvoiceTaxCatalog;
    staleTaxSnapshot?: InvoiceSelectSnapshot | null;
  },
): { effectiveForm: AddInvoiceFormData; taxSectionActive: boolean } {
  const rawTaxId = Math.trunc(Number(form.tax_amount)) || 0;
  let taxSectionActive = isInvoiceTaxSectionActive({
    isTaxSectionOpen: options.isTaxSectionOpen,
    taxSectionOptedOut: options.taxSectionOptedOut,
  });

  if (
    !taxSectionActive &&
    rawTaxId > 0 &&
    (form.show_tax ||
      (options.taxCatalog != null &&
        isValidInvoiceTaxSelection(
          rawTaxId,
          options.taxCatalog,
          options.staleTaxSnapshot,
        )))
  ) {
    taxSectionActive = true;
  }

  const effectiveForm = taxSectionActive
    ? { ...form, show_tax: true }
    : withEffectiveInvoiceTaxFlags(form, {
        isTaxSectionOpen: options.isTaxSectionOpen,
        taxSectionOptedOut: options.taxSectionOptedOut,
      });

  return { effectiveForm, taxSectionActive };
}

/** Maps form checkbox values to API flag `0` | `1` (avoids truthy `"0"` / `"false"` bugs). */
export function coerceFormBooleanToFlag(value: unknown): 0 | 1 {
  if (value === true || value === 1) return 1;
  if (value === false || value === 0 || value == null) return 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (
      normalized === "1" ||
      normalized === "true" ||
      normalized === "yes" ||
      normalized === "on"
    ) {
      return 1;
    }
    return 0;
  }
  return 0;
}

export type InvoiceCreateValidationKey =
  | "invoices.form.validation.customerRequired"
  | "invoices.form.validation.propertyRequired"
  | "invoices.form.validation.dueDateRequired"
  | "invoices.form.validation.issuedDateRequired"
  | "invoices.form.validation.discountRequired"
  | "invoices.form.validation.discountExceedsSubtotal"
  | "invoices.form.validation.discountPercentMax"
  | "invoices.form.validation.taxRequired"
  | "invoices.form.validation.taxDetailsRequired"
  | "invoices.form.validation.itemsRequired"
  | "invoices.form.validation.itemDescriptionRequired"
  | "invoices.form.validation.itemDescriptionMaxLength"
  | "invoices.form.validation.itemQuantityRequired"
  | "invoices.form.validation.itemQuantityMax"
  | "invoices.form.validation.itemUnitPriceRequired";

function parsePositiveInt(raw: string | undefined): number | null {
  const v = (raw ?? "").trim();
  if (v === "") return null;
  const n = Number.parseInt(v, 10);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

function parseOptionalPositiveInt(raw: string | undefined): number | undefined {
  const n = parsePositiveInt(raw);
  return n ?? undefined;
}

/** Form stores payment term **name**; catalog maps name → id (legacy numeric value still accepted). */
export function resolvePaymentTermIdFromFormValue(
  formValue: string | undefined,
  catalog?: ReadonlyArray<{ id: number; name: string }>,
): number | null {
  const trimmed = (formValue ?? "").trim();
  if (!trimmed) return null;
  const found = findPaymentTermByFormValue(trimmed, catalog);
  if (found != null) return found.id;
  const asId = parsePositiveInt(trimmed);
  if (asId != null && catalog?.some((t) => t.id === asId)) return asId;
  return asId;
}

function parseDecimal(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string" && raw.trim() !== "") {
    const n = Number.parseFloat(raw.replace(/,/g, ""));
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function isoDateOrUndefined(raw: string | undefined): string | undefined {
  const v = (raw ?? "").trim();
  return v === "" ? undefined : v;
}

function parseServerLineItemId(id: string): number | undefined {
  if (!/^\d+$/.test(id)) return undefined;
  const n = Number(id);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function resolveInvoiceItemType(
  item: ProductServiceItem,
): InvoiceItemTypeApi {
  if (item.is_private) return "custom";
  if (item.item_type === 2) return "service";
  if (item.item_type === 1) return "product";
  if (item.productId != null && item.productId > 0) return "product";
  return "custom";
}

function lineName(item: ProductServiceItem): string {
  return item.title?.trim() || item.name?.trim() || "";
}

function lineDescription(item: ProductServiceItem): string {
  return item.description?.trim() ?? "";
}

function lineHasRequiredText(item: ProductServiceItem): boolean {
  return Boolean(lineName(item) || lineDescription(item));
}

/** Line service date from UI state (`serviceDate`) or API hydrate (`service_date`). */
export function readInvoiceLineServiceDate(
  item: ProductServiceItem,
): string | undefined {
  const raw =
    item.serviceDate ??
    (item as ProductServiceItem & { service_date?: string }).service_date;
  if (raw == null) return undefined;
  return normalizeDateToApiYmd(String(raw));
}

export function mapServiceItemToInvoiceItem(
  item: ProductServiceItem,
  options?: { forUpdate?: boolean },
): CreateInvoiceItemPayload {
  const name = lineName(item);
  const qty = parseDecimal(item.qty) ?? 0;
  const unitPrice = parseDecimal(item.unitPrice) ?? 0;
  const payload: CreateInvoiceItemPayload = {
    description: lineDescription(item),
    quantity: qty,
    unit_price: unitPrice,
    total: productLineTotal(qty, unitPrice),
    item_type: resolveInvoiceItemType(item),
  };
  if (name) payload.name = name;

  const productId = item.productId;
  if (typeof productId === "number" && productId > 0) {
    payload.product_id = productId;
  }

  const serviceDate = readInvoiceLineServiceDate(item);
  if (serviceDate) payload.service_date = serviceDate;

  const visitId = (item as ProductServiceItem & { visitId?: number }).visitId;
  if (typeof visitId === "number" && visitId > 0) payload.visit_id = visitId;

  if (options?.forUpdate) {
    const lineId = parseServerLineItemId(item.id);
    if (lineId != null) payload.id = lineId;
  }

  return payload;
}

export interface InvoiceProductValidationResult {
  sectionErrorKey: InvoiceCreateValidationKey | null;
  itemErrorKeys: Record<string, InvoiceCreateValidationKey>;
}

/** Per-line and empty-section validation for product/service rows (not RHF fields). */
export function collectInvoiceProductValidationErrors(
  items: ProductServiceItem[],
): InvoiceProductValidationResult {
  const itemErrorKeys: Record<string, InvoiceCreateValidationKey> = {};

  if (!items.length) {
    return {
      sectionErrorKey: "invoices.form.validation.itemsRequired",
      itemErrorKeys,
    };
  }

  for (const item of items) {
    if (itemErrorKeys[item.id]) continue;
    if (!lineHasRequiredText(item)) {
      itemErrorKeys[item.id] =
        "invoices.form.validation.itemDescriptionRequired";
      continue;
    }
    const desc = lineDescription(item);
    if (desc.length > LINE_DESCRIPTION_MAX) {
      itemErrorKeys[item.id] =
        "invoices.form.validation.itemDescriptionMaxLength";
      continue;
    }
    const qty = parseDecimal(item.qty);
    if (qty == null || qty <= 0) {
      itemErrorKeys[item.id] =
        "invoices.form.validation.itemQuantityRequired";
      continue;
    }
    if (qty > QTY_MAX) {
      itemErrorKeys[item.id] = "invoices.form.validation.itemQuantityMax";
      continue;
    }
    const price = parseDecimal(item.unitPrice);
    if (price == null || price < 0) {
      itemErrorKeys[item.id] =
        "invoices.form.validation.itemUnitPriceRequired";
    }
  }

  return { sectionErrorKey: null, itemErrorKeys };
}

export type InvoiceClientPropertyValidationKey =
  | "invoices.form.validation.customerRequired"
  | "invoices.form.validation.propertyRequired";

export function validateInvoiceClientAndProperty(
  form: BuildCreateInvoiceInput["form"],
): InvoiceClientPropertyValidationKey | null {
  const errors = collectInvoiceClientAndPropertyErrors(form);
  return errors[0] ?? null;
}

export function collectInvoiceClientAndPropertyErrors(
  form: BuildCreateInvoiceInput["form"],
): InvoiceClientPropertyValidationKey[] {
  const errors: InvoiceClientPropertyValidationKey[] = [];
  if (parsePositiveInt(form.client_id) == null) {
    errors.push("invoices.form.validation.customerRequired");
  }
  if (parseInvoiceAddressIdsAsNumbers(form.address_ids).length === 0) {
    errors.push("invoices.form.validation.propertyRequired");
  }
  return errors;
}

export interface InvoiceFormValidationErrors {
  clientProperty: InvoiceClientPropertyValidationKey[];
  issuedDate?: "invoices.form.validation.issuedDateRequired";
  dueDate?: "invoices.form.validation.dueDateRequired";
  discount?: InvoiceCreateValidationKey;
  tax?: InvoiceTaxValidationKey;
  products: InvoiceProductValidationResult;
}

export function collectInvoiceFormValidationErrors(
  input: BuildCreateInvoiceInput,
  options?: {
    issuedDatePickerOpen?: boolean;
    taxSectionActive?: boolean;
    requireTaxSection?: boolean;
  },
): InvoiceFormValidationErrors {
  const result: InvoiceFormValidationErrors = {
    clientProperty: collectInvoiceClientAndPropertyErrors(input.form),
    products: collectInvoiceProductValidationErrors(input.products),
  };

  if (options?.issuedDatePickerOpen && !(input.form.issued_date ?? "").trim()) {
    result.issuedDate = "invoices.form.validation.issuedDateRequired";
  }

  if (
    isInvoiceCustomDatePaymentTermSelected({
      paymentTermsFormValue: (input.form.payment_terms ?? "").trim(),
      catalog: input.paymentTermCatalog,
      stalePaymentTermLabel: input.stalePaymentTermLabel,
      editPaymentTermId: input.editPaymentTermId,
    }) &&
    !(input.form.due_date ?? "").trim()
  ) {
    result.dueDate = "invoices.form.validation.dueDateRequired";
  }

  if (input.form.show_discount) {
    if (input.form.discount_type !== "1" && input.form.discount_type !== "2") {
      result.discount = "invoices.form.validation.discountRequired";
    } else {
      const d = input.form.discount_amount;
      if (!Number.isFinite(d) || d <= 0) {
        result.discount = "invoices.form.validation.discountRequired";
      } else {
        const subtotal = resolveInvoiceProductsSubtotal(input);
        if (input.form.discount_type === "1" && d >= 100) {
          result.discount = "invoices.form.validation.discountPercentMax";
        } else if (input.form.discount_type === "2" && d > subtotal) {
          result.discount = "invoices.form.validation.discountExceedsSubtotal";
        }
      }
    }
  }

  if (options?.requireTaxSection && !options?.taxSectionActive) {
    const taxId = Math.trunc(input.form.tax_amount);
    if (!Number.isFinite(taxId) || taxId <= 0) {
      result.tax = "invoices.form.validation.taxRequired";
    }
  } else if (options?.taxSectionActive) {
    const taxKey = validateInvoiceTaxSectionForSave(input, {
      taxSectionActive: true,
    });
    if (taxKey) result.tax = taxKey;
  } else {
    const taxDetailsError = validateInvoiceTaxDetailsForSave(input);
    if (taxDetailsError) result.tax = taxDetailsError;
  }

  return result;
}

export function hasInvoiceFormValidationErrors(
  errors: InvoiceFormValidationErrors,
): boolean {
  return (
    errors.clientProperty.length > 0 ||
    errors.issuedDate != null ||
    errors.dueDate != null ||
    errors.discount != null ||
    errors.tax != null ||
    errors.products.sectionErrorKey != null ||
    Object.keys(errors.products.itemErrorKeys).length > 0
  );
}

export function validateInvoiceCreateInput(
  input: BuildCreateInvoiceInput,
  options?: { issuedDatePickerOpen?: boolean },
): InvoiceCreateValidationKey | null {
  const collected = collectInvoiceFormValidationErrors(input, {
    issuedDatePickerOpen: options?.issuedDatePickerOpen,
  });
  if (collected.clientProperty[0]) return collected.clientProperty[0];
  if (collected.issuedDate) return collected.issuedDate;
  if (collected.dueDate) return collected.dueDate;
  if (collected.discount) return collected.discount;
  if (collected.tax) return collected.tax;
  if (collected.products.sectionErrorKey) return collected.products.sectionErrorKey;
  const firstLineKey = Object.values(collected.products.itemErrorKeys)[0];
  if (firstLineKey) return firstLineKey;
  return null;
}

export type InvoiceTaxValidationKey =
  | "invoices.form.validation.taxRequired"
  | "invoices.form.validation.taxDetailsRequired";

function invoiceTaxSnapshotFromSavedJson(
  savedTaxJson: InvoiceTaxJson | null | undefined,
): InvoiceSelectSnapshot | null {
  if (savedTaxJson == null) return null;
  return {
    id: Number(savedTaxJson.id),
    label: savedTaxJson.name,
    taxRatePercent: savedTaxJson.rate,
    savedTaxJson,
  };
}

/** Validates tax only when the tax input section is open (`show_tax`). */
export function validateInvoiceTaxDetailsForSave(
  input: BuildCreateInvoiceInput,
): InvoiceTaxValidationKey | null {
  if (!input.form.show_tax) {
    return null;
  }

  const taxId = Math.trunc(Number(input.form.tax_amount));
  if (!Number.isFinite(taxId) || taxId <= 0) {
    return "invoices.form.validation.taxRequired";
  }

  if (!input.taxCatalog) {
    return "invoices.form.validation.taxDetailsRequired";
  }

  const staleSnapshot = invoiceTaxSnapshotFromSavedJson(input.savedTaxJson);
  const hasValidSelection = isValidInvoiceTaxSelection(
    taxId,
    input.taxCatalog,
    staleSnapshot,
  );

  const taxRatePercent =
    (input.taxRatePercent ?? 0) > 0
      ? input.taxRatePercent!
      : getTaxRatePercentFromCatalog(input.taxCatalog, taxId);

  const lineSubtotal = resolveInvoiceProductsSubtotal(input);

  const summary = computeInvoiceFinancialSummary({
    subtotal: lineSubtotal,
    showDiscount: input.form.show_discount,
    discountType: input.form.discount_type,
    discountAmount: input.form.discount_amount,
    showTax: true,
    taxRatePercent,
  });

  const taxJson = buildInvoiceTaxJson({
    selectedTaxId: taxId,
    catalog: input.taxCatalog,
    savedTaxJson: input.savedTaxJson ?? null,
    taxRatePercent,
    taxRateName: input.taxRateName,
    totalTaxAmount: summary.taxAmount,
  });

  if (taxJson != null && taxJsonToApiDetails(taxJson) != null) {
    return null;
  }

  if (
    hasValidSelection ||
    (staleSnapshot?.savedTaxJson != null &&
      Number(staleSnapshot.savedTaxJson.id) === taxId)
  ) {
    return null;
  }

  return "invoices.form.validation.taxDetailsRequired";
}

/**
 * Validates tax when the tax UI section is open — blocks save before the API
 * when `total_tax` / `tax_details` would be missing or invalid.
 */
export function validateInvoiceTaxSectionForSave(
  input: BuildCreateInvoiceInput,
  options: { taxSectionActive: boolean },
): InvoiceTaxValidationKey | null {
  if (!options.taxSectionActive) {
    return null;
  }

  return validateInvoiceTaxDetailsForSave({
    ...input,
    form: { ...input.form, show_tax: true },
  });
}

function computeFinancials(input: BuildCreateInvoiceInput): {
  subtotal: number;
  totalDiscount: number;
  taxAmount: number;
  totalAmount: number;
  balance: number;
  taxJson: InvoiceTaxJson | null;
  taxDetails: InvoiceTaxDetails | null;
} {
  const lineSubtotal = resolveInvoiceProductsSubtotal(input);

  const summary = computeInvoiceFinancialSummary({
    subtotal: lineSubtotal,
    showDiscount: input.form.show_discount,
    discountType: input.form.discount_type,
    discountAmount: input.form.discount_amount,
    showTax: input.form.show_tax && input.form.tax_amount > 0,
    taxRatePercent: input.taxRatePercent ?? 0,
  });

  const taxId = Math.trunc(input.form.tax_amount);
  const taxJson =
    input.form.show_tax && taxId > 0 && input.taxCatalog
      ? buildInvoiceTaxJson({
          selectedTaxId: taxId,
          catalog: input.taxCatalog,
          savedTaxJson: input.savedTaxJson ?? null,
          taxRatePercent: input.taxRatePercent ?? 0,
          taxRateName: input.taxRateName,
          totalTaxAmount: summary.taxAmount,
        })
      : null;

  const taxDetails = taxJsonToApiDetails(taxJson);
  const taxIdForDetails = Math.trunc(input.form.tax_amount);
  if (
    input.form.show_tax &&
    taxIdForDetails > 0 &&
    taxDetails == null
  ) {
    throw new Error("tax_details is required when tax is enabled");
  }

  return {
    subtotal: summary.subtotal,
    totalDiscount: summary.discountValue,
    taxAmount: summary.taxAmount,
    totalAmount: summary.total,
    balance: summary.invoiceBalance,
    taxJson,
    taxDetails,
  };
}

export function buildCreateInvoicePayload(
  input: BuildCreateInvoiceInput,
): CreateInvoicePayload {
  const clientId = parsePositiveInt(input.form.client_id);
  if (clientId == null) {
    throw new Error("client_id is required");
  }

  const addressIds = parseInvoiceAddressIdsAsNumbers(input.form.address_ids);
  if (addressIds.length === 0) {
    throw new Error("address_ids is required");
  }

  const financials = computeFinancials(input);
  const mapOptions = { forUpdate: input.forUpdate === true };

  const includeDiscount =
    input.form.show_discount &&
    input.form.discount_amount > 0 &&
    (input.form.discount_type === "1" || input.form.discount_type === "2");

  const includeTaxDetails =
    input.form.show_tax &&
    Math.trunc(input.form.tax_amount) > 0 &&
    financials.taxDetails != null;

  const payload: CreateInvoicePayload = {
    client_id: clientId,
    address_ids: addressIds,
    products: input.products.map((item: ProductServiceItem) =>
      mapServiceItemToInvoiceItem(item, mapOptions),
    ),
    sub_total: financials.subtotal,
    total: financials.totalAmount,
    balance: financials.balance,
    set_payment_term_as_default:
      input.canSetPaymentTermAsDefault === false
        ? 0
        : coerceFormBooleanToFlag(input.form.set_payment_term_as_default),
    client_view: clientViewVisibilityToApiPayload(
      input.clientView ?? DEFAULT_CLIENT_VIEW_VISIBILITY,
    ),
    type: input.form.type > 0 ? input.form.type : undefined,
  };

  if (includeDiscount) {
    payload.discount_type = Number.parseInt(input.form.discount_type, 10);
    payload.discount_value = input.form.discount_amount;
  }

  if (financials.totalDiscount > 0) {
    payload.total_discount = financials.totalDiscount;
  }

  if (includeTaxDetails) {
    payload.tax_details = financials.taxDetails;
    payload.total_tax = financials.taxAmount;
  }

  payload.jobs_with_visits =
    input.jobsWithVisits != null && input.jobsWithVisits.length > 0
      ? input.jobsWithVisits
      : null;

  const userId = parseOptionalPositiveInt(input.form.user_id);
  if (userId != null) payload.user_id = userId;

  const invoiceNumberDigits = (input.form.invoice_number ?? "").trim();
  if (invoiceNumberDigits) {
    const number = Number.parseInt(invoiceNumberDigits, 10);
    if (Number.isFinite(number)) payload.number = number;
  }

  const title = (input.form.subject ?? "").trim();
  if (title) payload.title = title;

  const issueDate =
    isoDateOrUndefined(input.issueDateIso) ??
    isoDateOrUndefined(input.form.issued_date);
  if (issueDate?.trim()) {
    payload.issue_date = issueDate.trim();
  }

  const paymentTermRaw = (input.form.payment_terms ?? "").trim();
  const paymentTermId = resolvePaymentTermIdFromFormValue(
    paymentTermRaw,
    input.paymentTermCatalog,
  );

  if (input.forUpdate) {
    const originalId =
      input.originalPaymentTermId !== undefined
        ? input.originalPaymentTermId
        : null;
    const originalName = (input.originalPaymentTermName ?? "").trim();

    if (paymentTermId != null) {
      payload.payment_term_id =
        paymentTermId === originalId ? null : paymentTermId;
    } else {
      payload.payment_term_id = paymentTermRaw === originalName ? null : null;
    }
  } else if (paymentTermId != null) {
    payload.payment_term_id = paymentTermId;
  }

  const dueDate = isoDateOrUndefined(input.form.due_date);
  if (
    isInvoiceCustomDatePaymentTermSelected({
      paymentTermsFormValue: paymentTermRaw,
      catalog: input.paymentTermCatalog,
      stalePaymentTermLabel: input.stalePaymentTermLabel,
      editPaymentTermId: input.editPaymentTermId,
    }) &&
    dueDate?.trim()
  ) {
    payload.due_date = dueDate.trim();
  }

  const clientMessage = (input.form.client_message ?? "").trim();
  if (input.form.show_client_message_block && clientMessage) {
    payload.client_message = clientMessage;
  }

  const contractDisclaimer = (input.form.contract_disclaimer ?? "").trim();
  if (input.form.show_contract_block && contractDisclaimer) {
    payload.contract_disclaimer = contractDisclaimer;
  }

  return payload;
}

function readRecordId(raw: Record<string, unknown>): number {
  const nestedInvoice =
    raw.invoice != null && typeof raw.invoice === "object" && !Array.isArray(raw.invoice)
      ? (raw.invoice as Record<string, unknown>)
      : null;
  const nestedData =
    raw.data != null && typeof raw.data === "object" && !Array.isArray(raw.data)
      ? (raw.data as Record<string, unknown>)
      : null;
  return (
    Number(
      raw.id ??
        raw.invoice_id ??
        nestedInvoice?.id ??
        nestedInvoice?.invoice_id ??
        nestedData?.id ??
        nestedData?.invoice_id ??
        raw.resource_id,
    ) || 0
  );
}

function normalizeInvoiceRecord(raw: Record<string, unknown>): InvoiceCreatedRecord {
  const id = readRecordId(raw);
  const itemsRaw = raw.items ?? raw.products ?? raw.line_items;
  const products: InvoiceItemRecord[] = Array.isArray(itemsRaw)
    ? itemsRaw.map((row) => {
        const line =
          row != null && typeof row === "object" && !Array.isArray(row)
            ? (row as Record<string, unknown>)
            : {};
        const itemTypeRaw = line.item_type ?? line.itemType;
        let item_type: InvoiceItemTypeApi = "custom";
        if (
          itemTypeRaw === "service" ||
          itemTypeRaw === 2 ||
          itemTypeRaw === "2"
        ) {
          item_type = "service";
        } else if (
          itemTypeRaw === "product" ||
          itemTypeRaw === 1 ||
          itemTypeRaw === "1"
        ) {
          item_type = "product";
        } else if (itemTypeRaw === "custom") {
          item_type = "custom";
        }
        const record: InvoiceItemRecord = {
          description: String(line.description ?? line.title ?? ""),
          quantity: Number(line.quantity ?? line.qty) || 0,
          unit_price: Number(line.unit_price ?? line.unitPrice) || 0,
          item_type,
          total: Number(line.total ?? line.amount ?? line.line_item_totals) || 0,
        };
        const name = line.name ?? line.title;
        if (name != null && String(name).trim() !== "") {
          record.name = String(name).trim();
        }
        const lineId = Number(line.id);
        if (Number.isFinite(lineId) && lineId > 0) record.id = lineId;
        const lineTotal = Number(
          line.total ?? line.amount ?? line.line_item_totals,
        );
        if (Number.isFinite(lineTotal)) record.total = lineTotal;
        const serviceDate = line.service_date ?? line.serviceDate;
        if (serviceDate != null && String(serviceDate).trim() !== "") {
          record.service_date = String(serviceDate).trim();
        }
        const visitId = Number(line.visit_id ?? line.visitId);
        if (Number.isFinite(visitId) && visitId > 0) record.visit_id = visitId;
        return record;
      })
    : [];

  return {
    id,
    customer_id:
      Number(raw.client_id ?? raw.customer_id) || undefined,
    job_id:
      raw.job_id != null && raw.job_id !== ""
        ? Number(raw.job_id)
        : null,
    invoice_number:
      raw.number != null
        ? String(raw.number)
        : raw.invoice_number != null
          ? String(raw.invoice_number)
          : undefined,
    issue_date:
      raw.issue_date != null
        ? String(raw.issue_date)
        : raw.issued_date != null
          ? String(raw.issued_date)
          : null,
    due_date: raw.due_date != null ? String(raw.due_date) : null,
    subtotal:
      Number(raw.sub_total ?? raw.subtotal) || undefined,
    tax_amount:
      Number(raw.total_tax ?? raw.tax_amount ?? raw.tax) || undefined,
    total_amount:
      Number(raw.total ?? raw.total_amount ?? raw.grand_total) || undefined,
    balance: Number(raw.balance) || undefined,
    status: raw.status != null ? String(raw.status) : undefined,
    notes: raw.notes != null ? String(raw.notes) : null,
    terms: raw.terms != null ? String(raw.terms) : null,
    products,
  };
}

export function unwrapCreatedInvoice(body: unknown): InvoiceCreatedRecord {
  let payload = body;
  if (
    payload != null &&
    typeof payload === "object" &&
    "data" in payload &&
    (payload as { data: unknown }).data != null
  ) {
    payload = (payload as { data: unknown }).data;
  }
  if (
    payload != null &&
    typeof payload === "object" &&
    "invoice" in payload &&
    (payload as { invoice: unknown }).invoice != null &&
    typeof (payload as { invoice: unknown }).invoice === "object"
  ) {
    payload = (payload as { invoice: unknown }).invoice;
  }
  if (
    payload != null &&
    typeof payload === "object" &&
    "result" in payload &&
    (payload as { result: unknown }).result != null &&
    typeof (payload as { result: unknown }).result === "object" &&
    !Array.isArray((payload as { result: unknown }).result)
  ) {
    payload = (payload as { result: unknown }).result;
  }
  const flat =
    payload != null && typeof payload === "object" && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : {};
  const attrs = flat.attributes;
  if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
    const rest = { ...flat };
    delete rest.attributes;
    return normalizeInvoiceRecord({
      ...rest,
      ...(attrs as object),
    });
  }
  return normalizeInvoiceRecord(flat);
}
