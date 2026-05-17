import type { AddInvoiceFormData } from "@/modules/invoices/components/addInvoice/constants";
import type { ProductServiceItem } from "@/modules/requests/components/types";

export type InvoiceItemTypeApi = "service" | "product" | "custom";

export interface CreateInvoiceItemPayload {
  description: string;
  quantity: number;
  unit_price: number;
  item_type: InvoiceItemTypeApi;
  service_date?: string;
  visit_id?: number;
}

/** POST `…/member/invoices` body (API: `/api/invoices`). */
export interface CreateInvoicePayload {
  customer_id: number;
  job_id?: number;
  issue_date?: string;
  due_date: string;
  notes?: string;
  terms?: string;
  items: CreateInvoiceItemPayload[];
}

export interface InvoiceItemRecord extends CreateInvoiceItemPayload {
  id?: number;
}

export interface InvoiceCreatedRecord {
  id: number;
  customer_id?: number;
  job_id?: number | null;
  issue_date?: string | null;
  due_date?: string;
  notes?: string | null;
  terms?: string | null;
  items: InvoiceItemRecord[];
}

export interface BuildCreateInvoiceInput {
  form: AddInvoiceFormData;
  items: ProductServiceItem[];
  notesText?: string;
  termsText?: string;
}

export type InvoiceCreateValidationKey =
  | "invoices.form.validation.customerRequired"
  | "invoices.form.validation.dueDateRequired"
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

export function resolveInvoiceItemType(
  item: ProductServiceItem,
): InvoiceItemTypeApi {
  if (item.is_private) return "custom";
  if (item.item_type === 2) return "service";
  if (item.item_type === 1) return "product";
  if (item.productId != null && item.productId > 0) return "product";
  return "custom";
}

function lineDescription(item: ProductServiceItem): string {
  const title = item.title?.trim() ?? "";
  const desc = item.description?.trim() ?? "";
  if (title && desc && title !== desc) return `${title} — ${desc}`;
  return title || desc;
}

export function mapServiceItemToInvoiceItem(
  item: ProductServiceItem,
): CreateInvoiceItemPayload {
  const payload: CreateInvoiceItemPayload = {
    description: lineDescription(item),
    quantity: item.qty,
    unit_price: item.unitPrice,
    item_type: resolveInvoiceItemType(item),
  };
  const serviceDate = item.serviceDate?.trim();
  if (serviceDate) payload.service_date = serviceDate;
  const visitId = (item as ProductServiceItem & { visitId?: number }).visitId;
  if (typeof visitId === "number" && visitId > 0) payload.visit_id = visitId;
  return payload;
}

export function validateInvoiceCreateInput(
  input: BuildCreateInvoiceInput,
): InvoiceCreateValidationKey | null {
  if (parsePositiveInt(input.form.client_id) == null) {
    return "invoices.form.validation.customerRequired";
  }
  if (!(input.form.due_date ?? "").trim()) {
    return "invoices.form.validation.dueDateRequired";
  }
  if (!input.items.length) {
    return "invoices.form.validation.itemsRequired";
  }
  for (const item of input.items) {
    if (!lineDescription(item)) {
      return "invoices.form.validation.itemDescriptionRequired";
    }
    const qty = parseDecimal(item.qty);
    if (qty == null || qty <= 0) {
      return "invoices.form.validation.itemQuantityRequired";
    }
    const price = parseDecimal(item.unitPrice);
    if (price == null || price < 0) {
      return "invoices.form.validation.itemUnitPriceRequired";
    }
  }
  return null;
}

export function buildCreateInvoicePayload(
  input: BuildCreateInvoiceInput,
): CreateInvoicePayload {
  const customerId = parsePositiveInt(input.form.client_id);
  if (customerId == null) {
    throw new Error("customer_id is required");
  }
  const dueDate = (input.form.due_date ?? "").trim();
  if (!dueDate) {
    throw new Error("due_date is required");
  }

  const payload: CreateInvoicePayload = {
    customer_id: customerId,
    due_date: dueDate,
    items: input.items.map(mapServiceItemToInvoiceItem),
  };

  const jobId = parseOptionalPositiveInt(input.form.job_id);
  if (jobId != null) payload.job_id = jobId;

  const issueDate = isoDateOrUndefined(input.form.issued_date);
  if (issueDate) payload.issue_date = issueDate;

  const notes = (input.notesText ?? "").trim();
  if (notes) payload.notes = notes;

  const terms = (input.termsText ?? "").trim();
  if (terms) payload.terms = terms;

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
        const lineId = Number(line.id);
        if (Number.isFinite(lineId) && lineId > 0) record.id = lineId;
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
      Number(raw.customer_id ?? raw.client_id) || undefined,
    job_id:
      raw.job_id != null && raw.job_id !== ""
        ? Number(raw.job_id)
        : undefined,
    issue_date:
      raw.issue_date != null
        ? String(raw.issue_date)
        : raw.issued_date != null
          ? String(raw.issued_date)
          : null,
    due_date:
      raw.due_date != null ? String(raw.due_date) : undefined,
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
