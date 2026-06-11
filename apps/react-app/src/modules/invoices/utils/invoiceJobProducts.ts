import type { JobProductLineItem } from "@/modules/jobs/types";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import { normalizeDateToApiYmd } from "@/utils/date";

function parseInvoiceLineItemAmount(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number.parseFloat(value.trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function normalizeInvoiceLineItemServiceDate(
  value: unknown,
): string | undefined {
  if (value == null) return undefined;
  const s = String(value).trim();
  if (!s) return undefined;

  const slashDmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (slashDmy) {
    const day = slashDmy[1].padStart(2, "0");
    const month = slashDmy[2].padStart(2, "0");
    const year = slashDmy[3];
    return `${year}-${month}-${day}`;
  }

  return normalizeDateToApiYmd(s);
}

function readInvoiceLineItemDescription(line: Record<string, unknown>): string {
  const raw = line.description;
  if (raw == null) return "";
  return String(raw).trim();
}

function unwrapInvoiceLineItemsRows(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  if (
    body != null &&
    typeof body === "object" &&
    Array.isArray((body as { data?: unknown }).data)
  ) {
    return (body as { data: unknown[] }).data;
  }
  return [];
}

/** Maps POST `…/invoices/line-items` `{ data: [...] }` rows to invoice form lines. */
export function mapInvoiceLineItemsApiResponseToServiceItems(
  body: unknown,
): ProductServiceItem[] {
  return unwrapInvoiceLineItemsRows(body)
    .map((row, index) => {
      if (row == null || typeof row !== "object") return null;
      const line = row as Record<string, unknown>;
      const name = String(line.name ?? line.title ?? "").trim();
      if (!name) return null;

      const qtyRaw = line.quantity ?? line.qty;
      const qty =
        typeof qtyRaw === "number" && Number.isFinite(qtyRaw)
          ? qtyRaw
          : Number.parseFloat(String(qtyRaw ?? "1")) || 1;

      const serviceDate = normalizeInvoiceLineItemServiceDate(
        line.service_date ?? line.serviceDate,
      );

      const item: ProductServiceItem = {
        id: `invoice-job-line-${index}`,
        title: name,
        name,
        description: readInvoiceLineItemDescription(line),
        qty,
        unitPrice: parseInvoiceLineItemAmount(line.unit_price ?? line.unitPrice),
        attachments: [],
      };

      if (serviceDate) {
        item.serviceDate = serviceDate;
      }

      return item;
    })
    .filter((item): item is ProductServiceItem => item != null);
}

export function mapJobProductsToInvoiceServiceItems(
  lines: JobProductLineItem[],
  jobId: number,
  options?: {
    visitId?: number;
    serviceDate?: string;
  },
): ProductServiceItem[] {
  const visitId = options?.visitId;
  const serviceDate = options?.serviceDate?.trim() || undefined;

  return lines.map((line, index) => ({
    id: `invoice-job-${jobId}-${visitId ?? "job"}-${line.id ?? index}`,
    productId: line.productId > 0 ? line.productId : undefined,
    title: line.name?.trim() || "",
    name: line.name?.trim() || "",
    description: line.description?.trim() || "",
    qty: line.quantity,
    unitPrice: line.unitPrice,
    unitCost: line.unitCost,
    markupPercent: line.markup,
    visitId,
    serviceDate,
    attachments: (line.attachments ?? []).map((a) => ({
      id: String(a.id),
      url: a.url,
      name: a.name,
      ...(a.size != null ? { size: a.size } : {}),
    })),
  }));
}

/** Placeholder line when a visit has no products/services to invoice. */
export function buildVisitPlaceholderInvoiceLine(
  jobId: number,
  visitId: number,
  serviceDate: string,
  title: string,
): ProductServiceItem {
  return {
    id: `invoice-job-${jobId}-${visitId}-visit-placeholder`,
    title,
    name: title,
    description: "",
    qty: 1,
    unitPrice: 0,
    unitCost: 0,
    visitId,
    serviceDate,
    attachments: [],
  };
}

export function visitServiceDateFromSelection(
  scheduledDate?: string | null,
  fallbackDate?: string | null,
): string | undefined {
  const raw = scheduledDate?.trim() || fallbackDate?.trim() || "";
  if (!raw) return undefined;
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const parsed = Date.parse(raw.includes("T") ? raw : `${raw}T00:00:00`);
  if (!Number.isFinite(parsed)) return raw;
  const d = new Date(parsed);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
