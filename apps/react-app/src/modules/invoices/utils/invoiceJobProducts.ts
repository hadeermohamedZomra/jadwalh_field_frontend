import type { JobProductLineItem } from "@/modules/jobs/types";
import type { ProductServiceItem } from "@/modules/requests/components/types";

export function mapJobProductsToInvoiceServiceItems(
  lines: JobProductLineItem[],
  jobId: number,
  visitId?: number,
): ProductServiceItem[] {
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
    attachments: (line.attachments ?? []).map((a) => ({
      id: String(a.id),
      url: a.url,
      name: a.name,
      ...(a.size != null ? { size: a.size } : {}),
    })),
  }));
}
