import { readQuoteServiceItemsFromShowRaw } from "@/modules/quotes/quote-edit-hydrate";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import type {
  ProductAttachment,
  ProductServiceItem,
} from "@/modules/requests/components/types";

function asRecord(v: unknown): Record<string, unknown> | null {
  if (v != null && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function rawRowIsTextOnly(row: Record<string, unknown>): boolean {
  if (
    row.is_text === true ||
    row.is_text === 1 ||
    row.is_text === "1"
  ) {
    return true;
  }
  const itemType = String(row.item_type ?? "").toLowerCase();
  return itemType === "text";
}

function collectTextOnlyQuoteLineIds(
  raw: Record<string, unknown>,
): Set<string> {
  const ids = new Set<string>();
  for (const line of Array.isArray(raw.products) ? raw.products : []) {
    const row = asRecord(line);
    if (!row || !rawRowIsTextOnly(row)) continue;
    const id = row.id != null ? String(row.id) : "";
    if (id) ids.add(id);
  }
  return ids;
}

export function quoteLineShouldCopyToJob(
  item: QuoteProductServiceItem,
  textOnlyLineIds: Set<string>,
): boolean {
  if (item.is_text || textOnlyLineIds.has(item.id)) return false;
  if (item.is_optional && item.is_selected !== true) return false;
  return true;
}

function mapQuoteItemToJobServiceItem(
  item: QuoteProductServiceItem,
  quoteId: string | number,
  index: number,
): ProductServiceItem {
  const lineId = `line-quote-${quoteId}-${index}`;
  const attachments: ProductAttachment[] | undefined =
    item.attachments?.map((a, j) => ({
      id: a.id != null ? String(a.id) : `${lineId}-att-${j}`,
      url: a.url,
      name: a.name ?? a.url.split("/").pop() ?? "file",
      size: a.size,
    })) ?? undefined;

  return {
    id: lineId,
    productId: item.productId,
    title: item.title ?? item.name ?? "",
    description: item.description ?? "",
    qty: Number(item.qty) || 0,
    unitPrice: Number(item.unitPrice) || 0,
    unitCost: Number(item.unitCost) || 0,
    markupPercent: Number(item.markupPercent) || 0,
    ...(attachments != null && attachments.length > 0 ? { attachments } : {}),
  };
}

export function mapQuoteProductsToJobServiceItems(
  raw: Record<string, unknown>,
  quoteId: string | number,
): ProductServiceItem[] {
  const textOnlyLineIds = collectTextOnlyQuoteLineIds(raw);
  return readQuoteServiceItemsFromShowRaw(raw)
    .filter((item) => quoteLineShouldCopyToJob(item, textOnlyLineIds))
    .map((item, index) => mapQuoteItemToJobServiceItem(item, quoteId, index));
}
