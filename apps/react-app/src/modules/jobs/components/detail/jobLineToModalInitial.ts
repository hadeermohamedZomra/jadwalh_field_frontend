import type { JobProductLineItem } from "@/modules/jobs/types";
import type { AddServiceProductInitialData } from "@/modules/requests/components/productService/AddServiceProductModal";

export function jobLineToModalInitial(
  line: JobProductLineItem,
): AddServiceProductInitialData {
  return {
    productId: line.productId > 0 ? line.productId : undefined,
    title: line.name,
    description: line.description ?? "",
    qty: line.quantity,
    unitPrice: line.unitPrice,
    unitCost: line.unitCost,
    markupPercent: line.markup,
    attachments: line.attachments.map((a) => ({
      url: a.url,
      name: a.name,
    })),
  };
}
