import type { ProductAttachment } from "@/modules/requests/components/types";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import type { ServiceRequestViewApi } from "@/services/types";

export function mapRequestProductsToQuoteServiceItems(
  products: ServiceRequestViewApi["products"] | undefined,
  requestId: string,
): QuoteProductServiceItem[] {
  return (products ?? []).map((raw, i) => {
    const p = raw as {
      id?: number;
      product_id?: number;
      title?: string;
      quantity?: number;
      unit_price?: number;
      description?: string;
      attachments?: string[] | ProductAttachment[];
    };
    const lineId = `line-request-${requestId}-${i}`;
    return {
      id: lineId,
      productId: p.product_id,
      title: p.title ?? "",
      description: p.description ?? "",
      qty: p.quantity ?? 1,
      unitPrice: p.unit_price ?? 0,
    };
  });
}
