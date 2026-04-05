import type { AddServiceProductInitialData } from "@/modules/requests/components/productService/AddServiceProductModal";
import type { productServiceFormData } from "@/modules/requests/components/types";

export function jobLineToModalInitial(
  line: productServiceFormData,
): AddServiceProductInitialData {
  return {
    productId: line.product_id > 0 ? line.product_id : undefined,
    title: line.title,
    description: line.description ?? "",
    qty: line.quantity,
    unitPrice: line.unit_Price,
    unitCost: line.unit_cost,
    markupPercent: line.markup,
    attachments: line.image
      ? [
          {
            url: line.image.url ?? "",
            name: line.image.name ?? "",
            file: line.image.file ?? undefined,
          },
        ]
      : [],
  };
}
