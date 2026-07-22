import type { ProductAttachment } from "@/modules/requests/components/types";
import { mapProductLineImageAttachments } from "@/modules/requests/components/productService/productLineSerialization";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import type { ServiceRequestViewApi } from "@/services/types";

export function mapRequestProductsToQuoteServiceItems(
  products: ServiceRequestViewApi["products"] | undefined,
  requestId: string,
): QuoteProductServiceItem[] {
  return (products ?? []).map((raw, i) => {
    const p = raw as Record<string, unknown>;
    const lineId = `line-request-${requestId}-${i}`;
    const rawAttachments = p.attachments;
    const attachmentsFromArray: ProductAttachment[] = Array.isArray(
      rawAttachments,
    )
      ? rawAttachments
          .map((a, j) => {
            if (typeof a === "string") {
              const url = a.trim();
              if (!url) return null;
              return {
                id: `${lineId}-att-${j}`,
                url,
                name: url.split("/").pop() ?? "file",
              };
            }
            if (!a || typeof a !== "object") return null;
            const o = a as ProductAttachment & { id?: string | number };
            const url = typeof o.url === "string" ? o.url.trim() : "";
            if (!url) return null;
            return {
              ...o,
              id:
                o.id != null && String(o.id).length > 0
                  ? String(o.id)
                  : `${lineId}-att-${j}`,
              name: o.name ?? url.split("/").pop() ?? "file",
            };
          })
          .filter((a): a is ProductAttachment => a != null)
      : [];
    const attachments =
      attachmentsFromArray.length > 0
        ? attachmentsFromArray
        : mapProductLineImageAttachments(p, lineId);

    return {
      id: lineId,
      productId:
        typeof p.product_id === "number" && Number.isFinite(p.product_id)
          ? p.product_id
          : undefined,
      title: typeof p.title === "string" ? p.title : "",
      description: typeof p.description === "string" ? p.description : "",
      qty: Number(p.quantity) || 1,
      unitPrice: Number(p.unit_price) || 0,
      ...(attachments.length > 0 ? { attachments } : {}),
    };
  });
}
