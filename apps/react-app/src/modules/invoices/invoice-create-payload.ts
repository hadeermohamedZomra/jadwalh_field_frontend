import type { AddInvoiceFormData } from "@/modules/invoices/components/addInvoice/constants";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { computeInvoiceFinancialSummary } from "@/modules/invoices/invoice-financial-summary";
import {
  productLineTotal,
  roundMoney2,
} from "@/modules/requests/components/addRequest/moneyRounding";

export type InvoiceItemTypeApi = "service" | "product" | "custom";
export type InvoiceDiscountTypeApi = "1" | "2";

export interface InvoiceTaxJsonItem {
  id: number;
  name: string;
  value: number;
  rate: number;
}

export interface InvoiceTaxJson {
  is_group: 0 | 1;
  id: number;
  name: string;
  value: number;
  rate: number;
  items: InvoiceTaxJsonItem[] | null;
}

export interface CreateInvoiceItemPayload {
  id?: number;
  name?: string;
  description: string;
  quantity: number;
  unit_price: number;
  item_type: InvoiceItemTypeApi;
  service_date?: string;
  visit_id?: number;
}

/** POST/PUT `…/member/invoices` body (API: `/api/invoices`). */
export interface CreateInvoicePayload {
  customer_id: number;
  job_id?: number | null;
  invoice_number?: string;
  subject?: string;
  issue_date?: string;
  due_date?: string | null;
  payment_term_id?: number;
  payment_name?: string;
  payment_number?: number;
  notes?: string;
  terms?: string;
  client_message?: string;
  contract_disclaimer?: string;
  subtotal?: number;
  discount_value?: number;
  discount_type?: string;
  total_discount?: number;
  tax_amount?: number;
  tax_json?: InvoiceTaxJson | null;
  total_amount?: number;
  balance?: number;
  items: CreateInvoiceItemPayload[];
  status?: string;
}

export interface InvoiceItemRecord extends CreateInvoiceItemPayload {
  id?: number;
  amount?: number;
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
  items: InvoiceItemRecord[];
}

export type InvoiceSaveIntent = "draft" | "sent";

export interface BuildCreateInvoiceInput {
  form: AddInvoiceFormData;
  items: ProductServiceItem[];
  notesText?: string;
  termsText?: string;
  paymentTermName?: string;
  paymentTermDays?: number;
  taxRatePercent?: number;
  taxRateName?: string;
  /** Saved tax group / rate from show API when editing. */
  savedTaxJson?: InvoiceTaxJson | null;
  /** When true, include persisted line `id` values for PUT. */
  forUpdate?: boolean;
  /** `draft` on Save; `sent` (awaiting payment) on Send. */
  saveIntent?: InvoiceSaveIntent;
  /** Resolved issue date (today when picker not used). */
  issueDateIso?: string;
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
  | "invoices.form.validation.itemsRequired"
  | "invoices.form.validation.itemDescriptionRequired"
  | "invoices.form.validation.itemQuantityRequired"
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
  const title = item.title?.trim() ?? "";
  const desc = item.description?.trim() ?? "";
  if (title && desc && title !== desc) return `${title} — ${desc}`;
  return title || desc;
}

export function mapServiceItemToInvoiceItem(
  item: ProductServiceItem,
  options?: { forUpdate?: boolean },
): CreateInvoiceItemPayload {
  const name = lineName(item);
  const payload: CreateInvoiceItemPayload = {
    description: lineDescription(item),
    quantity: item.qty,
    unit_price: item.unitPrice,
    item_type: resolveInvoiceItemType(item),
  };
  if (name) payload.name = name;

  const serviceDate = item.serviceDate?.trim();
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
    if (!lineDescription(item)) {
      itemErrorKeys[item.id] =
        "invoices.form.validation.itemDescriptionRequired";
      continue;
    }
    const qty = parseDecimal(item.qty);
    if (qty == null || qty <= 0) {
      itemErrorKeys[item.id] =
        "invoices.form.validation.itemQuantityRequired";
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

export function validateInvoiceCreateInput(
  input: BuildCreateInvoiceInput,
  options?: { issuedDatePickerOpen?: boolean },
): InvoiceCreateValidationKey | null {
  if (parsePositiveInt(input.form.client_id) == null) {
    return "invoices.form.validation.customerRequired";
  }
  if (parsePositiveInt(input.form.address_id) == null) {
    return "invoices.form.validation.propertyRequired";
  }
  if (options?.issuedDatePickerOpen && !(input.form.issued_date ?? "").trim()) {
    return "invoices.form.validation.issuedDateRequired";
  }
  if (input.form.show_discount) {
    const d = input.form.discount_amount;
    if (!Number.isFinite(d) || d <= 0) {
      return "invoices.form.validation.discountRequired";
    }
    const subtotal = input.items.reduce(
      (sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0),
      0,
    );
    if (input.form.discount_type === "1" && d >= 100) {
      return "invoices.form.validation.discountPercentMax";
    }
    if (input.form.discount_type === "2" && d > subtotal) {
      return "invoices.form.validation.discountExceedsSubtotal";
    }
  }
  if (input.form.show_tax) {
    const taxId = Number(input.form.tax_amount);
    if (!Number.isFinite(taxId) || taxId <= 0) {
      return "invoices.form.validation.taxRequired";
    }
  }
  const productErrors = collectInvoiceProductValidationErrors(input.items);
  if (productErrors.sectionErrorKey) return productErrors.sectionErrorKey;
  const firstLineKey = Object.values(productErrors.itemErrorKeys)[0];
  if (firstLineKey) return firstLineKey;
  return null;
}

function computeFinancials(input: BuildCreateInvoiceInput): {
  subtotal: number;
  totalDiscount: number;
  taxAmount: number;
  totalAmount: number;
  balance: number;
  taxJson: InvoiceTaxJson | null;
} {
  const lineSubtotal = roundMoney2(
    input.items.reduce(
      (sum, i) => sum + productLineTotal(i.qty, i.unitPrice),
      0,
    ),
  );

  const summary = computeInvoiceFinancialSummary({
    subtotal: lineSubtotal,
    showDiscount: input.form.show_discount,
    discountType: input.form.discount_type,
    discountAmount: input.form.discount_amount,
    showTax: input.form.show_tax && input.form.tax_amount > 0,
    taxRatePercent: input.taxRatePercent ?? 0,
  });

  let taxJson: InvoiceTaxJson | null = null;
  if (input.form.show_tax && input.form.tax_amount > 0) {
    const rate = input.taxRatePercent ?? 0;
    const taxId = Math.trunc(input.form.tax_amount);
    const saved = input.savedTaxJson;
    if (
      saved != null &&
      Number(saved.id) === taxId &&
      (saved.rate > 0 || rate > 0)
    ) {
      const effectiveRate = rate > 0 ? rate : saved.rate;
      if (saved.is_group === 1 && saved.items && saved.items.length > 0) {
        const items: InvoiceTaxJsonItem[] = [];
        const baseTotal = saved.value > 0 ? saved.value : summary.taxAmount;
        const scale =
          baseTotal > 0 ? summary.taxAmount / baseTotal : 1;
        for (let i = 0; i < saved.items.length; i++) {
          const item = saved.items[i];
          items.push({
            ...item,
            value: roundMoney2(item.value * scale),
          });
        }
        taxJson = {
          ...saved,
          value: summary.taxAmount,
          rate: effectiveRate,
          items,
        };
      } else {
        taxJson = {
          ...saved,
          name: input.taxRateName?.trim() || saved.name,
          value: summary.taxAmount,
          rate: effectiveRate,
          items: null,
        };
      }
    } else if (taxId > 0 && rate > 0) {
      taxJson = {
        is_group: 0,
        id: taxId,
        name: input.taxRateName ?? "",
        value: summary.taxAmount,
        rate,
        items: null,
      };
    }
  }

  return {
    subtotal: summary.subtotal,
    totalDiscount: summary.discountValue,
    taxAmount: summary.taxAmount,
    totalAmount: summary.total,
    balance: summary.invoiceBalance,
    taxJson,
  };
}

export function buildCreateInvoicePayload(
  input: BuildCreateInvoiceInput,
): CreateInvoicePayload {
  const customerId = parsePositiveInt(input.form.client_id);
  if (customerId == null) {
    throw new Error("customer_id is required");
  }

  const financials = computeFinancials(input);
  const mapOptions = { forUpdate: input.forUpdate === true };

  const payload: CreateInvoicePayload = {
    customer_id: customerId,
    items: input.items.map((item) =>
      mapServiceItemToInvoiceItem(item, mapOptions),
    ),
    subtotal: financials.subtotal,
    total_amount: financials.totalAmount,
    balance: financials.balance,
    tax_amount: financials.taxAmount,
    tax_json: financials.taxJson,
  };

  const jobId = parseOptionalPositiveInt(input.form.job_id);
  payload.job_id = jobId ?? null;

  const invoiceNumber = (input.form.invoice_number ?? "").trim();
  if (invoiceNumber) payload.invoice_number = invoiceNumber;

  const subject = (input.form.subject ?? "").trim();
  if (subject) {
    payload.subject = subject;
  }

  const issueDate =
    isoDateOrUndefined(input.issueDateIso) ??
    isoDateOrUndefined(input.form.issued_date);
  if (issueDate) payload.issue_date = issueDate;

  if (input.saveIntent === "sent") {
    payload.status = "sent";
  } else {
    payload.status = "draft";
  }

  const paymentTermId = parseOptionalPositiveInt(input.form.payment_terms);
  if (paymentTermId != null) {
    payload.payment_term_id = paymentTermId;
    if (input.paymentTermName?.trim()) {
      payload.payment_name = input.paymentTermName.trim();
    }
    if (
      typeof input.paymentTermDays === "number" &&
      Number.isFinite(input.paymentTermDays)
    ) {
      payload.payment_number = input.paymentTermDays;
    }
  }

  const notes = (input.notesText ?? "").trim();
  if (notes) payload.notes = notes;

  const terms = (input.termsText ?? "").trim();
  if (terms) payload.terms = terms;

  const clientMessage = (input.form.client_message ?? "").trim();
  if (input.form.show_client_message_block && clientMessage) {
    payload.client_message = clientMessage;
  }

  const contractDisclaimer = (input.form.contract_disclaimer ?? "").trim();
  if (input.form.show_contract_block && contractDisclaimer) {
    payload.contract_disclaimer = contractDisclaimer;
  }

  if (financials.totalDiscount > 0) {
    payload.discount_value = input.form.discount_amount;
    payload.discount_type = input.form.discount_type;
    payload.total_discount = financials.totalDiscount;
  }

  return payload;
}

function normalizeInvoiceRecord(raw: Record<string, unknown>): InvoiceCreatedRecord {
  const id = Number(raw.id ?? raw.invoice_id) || 0;
  const itemsRaw = raw.items ?? raw.products ?? raw.line_items;
  const items: InvoiceItemRecord[] = Array.isArray(itemsRaw)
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
        };
        const name = line.name ?? line.title;
        if (name != null && String(name).trim() !== "") {
          record.name = String(name).trim();
        }
        const lineId = Number(line.id);
        if (Number.isFinite(lineId) && lineId > 0) record.id = lineId;
        const amount = Number(line.amount);
        if (Number.isFinite(amount)) record.amount = amount;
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
    customer_id: Number(raw.customer_id ?? raw.client_id) || undefined,
    job_id:
      raw.job_id != null && raw.job_id !== ""
        ? Number(raw.job_id)
        : null,
    invoice_number:
      raw.invoice_number != null
        ? String(raw.invoice_number)
        : raw.number != null
          ? String(raw.number)
          : undefined,
    issue_date:
      raw.issue_date != null
        ? String(raw.issue_date)
        : raw.issued_date != null
          ? String(raw.issued_date)
          : null,
    due_date: raw.due_date != null ? String(raw.due_date) : null,
    subtotal: Number(raw.subtotal) || undefined,
    tax_amount: Number(raw.tax_amount ?? raw.tax) || undefined,
    total_amount:
      Number(raw.total_amount ?? raw.total ?? raw.grand_total) || undefined,
    balance: Number(raw.balance) || undefined,
    status: raw.status != null ? String(raw.status) : undefined,
    notes: raw.notes != null ? String(raw.notes) : null,
    terms: raw.terms != null ? String(raw.terms) : null,
    items,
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
