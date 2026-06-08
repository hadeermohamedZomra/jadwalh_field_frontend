import type { JobProductLineItem } from "@/modules/jobs/types";
import type { ProductServiceItem } from "@/modules/requests/components/types";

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
    description: "",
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
