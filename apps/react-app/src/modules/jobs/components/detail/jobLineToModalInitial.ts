import type { AddServiceProductInitialData } from "@/modules/requests/components/productService/AddServiceProductModal";
import type { productServiceFormData } from "@/modules/requests/components/types";

function catalogProductIdFromLineShow(row: productServiceFormData): number {
  const a = Number(row.product_id);
  if (Number.isFinite(a) && a > 0) return a;
  const pas = row.product_and_service_id;
  const b = pas != null ? Number(pas) : NaN;
  if (Number.isFinite(b) && b > 0) return b;
  return 0;
}

/** Map GET line-item `show` payload into the add/edit product modal initial state. */
export function productServiceShowToModalInitial(
  row: productServiceFormData,
): AddServiceProductInitialData {
  const catalogId = catalogProductIdFromLineShow(row);
  return {
    productId: catalogId > 0 ? catalogId : undefined,
    title: row.title ?? "",
    description: row.description ?? "",
    qty: row.quantity,
    unitPrice: row.unit_Price,
    unitCost: row.unit_cost,
    markupPercent: row.markup,
    attachments: row.image
      ? [
          {
            url: row.image.url ?? "",
            name: row.image.name ?? "",
            size: row.image.size,
            file: row.image.file ?? undefined,
          },
        ]
      : [],
    ...(row.is_optional === true
      ? { is_optional: true, is_selected: row.is_selected === true }
      : {}),
  };
}
