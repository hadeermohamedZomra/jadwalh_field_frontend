import type { AddServiceProductInitialData } from "@/modules/requests/components/productService/AddServiceProductModal";
import type {
  AddServiceProductSavePayload,
  productServiceFormData,
} from "@/modules/requests/components/types";
import { resolvePrivateLineItemType } from "@/utils/private-line-item-type";
import { MODULE } from "@/services/moduleType";

type LineItemDeleteImageContext = {
  editingLineId: number | null;
  modalInitial: AddServiceProductInitialData | null;
};

function hadLineProductImageInModalInitial(
  initial: AddServiceProductInitialData | null | undefined,
): boolean {
  return (initial?.attachments ?? []).some((a) => {
    const u = typeof a?.url === "string" ? a.url.trim() : "";
    return u.length > 0;
  });
}

function savePayloadStillHasProductLineImage(
  data: AddServiceProductSavePayload,
): boolean {
  if (data.imageFile?.file instanceof File) return true;
  const imgUrl =
    typeof data.imageFile?.url === "string" ? data.imageFile.url.trim() : "";
  if (imgUrl.length > 0) return true;
  return (data.attachments ?? []).some((a) => {
    if (a.file instanceof File) return true;
    const u = typeof a?.url === "string" ? a.url.trim() : "";
    return u.length > 0;
  });
}

function isTruthyRemoveImageFlag(v: unknown): boolean {
  if (v === true || v === 1) return true;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "1" || s === "true" || s === "yes";
  }
  return false;
}

function resolveDeleteImageFlag(
  data: AddServiceProductSavePayload,
  ctx: LineItemDeleteImageContext,
): 0 | 1 {
  const removeProductImage = (
    data as AddServiceProductSavePayload & { removeProductImage?: boolean }
  ).removeProductImage;
  const explicit =
    isTruthyRemoveImageFlag(data.remove_image) ||
    isTruthyRemoveImageFlag(removeProductImage);
  const editing = (ctx.editingLineId ?? 0) > 0;
  const inferred =
    editing &&
    hadLineProductImageInModalInitial(ctx.modalInitial) &&
    !savePayloadStillHasProductLineImage(data);
  const replacingLineImage =
    editing &&
    hadLineProductImageInModalInitial(ctx.modalInitial) &&
    data.imageFile?.file instanceof File;
  return explicit || inferred || replacingLineImage ? 1 : 0;
}

export function parseQuoteLineItemId(id: string): number | undefined {
  if (!/^\d+$/.test(id)) return undefined;
  const n = Number(id);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function buildTextOnlyLinePayload(
  text: string,
  quoteId: number,
): FormData {
  const formData = new FormData();
  formData.append("name", text.trim());
  formData.append("is_text", "1");
  formData.append("module", MODULE.QUOTE);
  formData.append("module_id", String(quoteId));
  return formData;
}

function buildQuoteLineItemPayload(
  data: AddServiceProductSavePayload,
  quoteId: number,
  deleteImageCtx: LineItemDeleteImageContext,
) {
  const qty = Number(data.qty) || 0;
  const unitPrice = Number(data.unitPrice) || 0;
  const unitCost = Number(data.unitCost) || 0;
  const markup = Number(data.markupPercent) || 0;
  const normalizedProductId = Number(data.productId);
  const hasCatalogProduct =
    Number.isFinite(normalizedProductId) && normalizedProductId > 0;
  const isPrivate =
    data.is_private === true &&
    typeof data.name === "string" &&
    data.name.trim().length > 0;

  return {
    title: data.title?.trim() ?? "",
    description: data.description?.trim() ?? "",
    quantity: qty,
    unit_cost: unitCost,
    markup,
    unit_price: unitPrice,
    total: qty * unitPrice,
    module: MODULE.QUOTE,
    module_id: String(quoteId),
    delete_image: resolveDeleteImageFlag(data, deleteImageCtx),
    image: data.imageFile,
    product_id: isPrivate
      ? null
      : hasCatalogProduct
        ? normalizedProductId
        : null,
    ...(isPrivate
      ? {
          name: data.name?.trim() ?? "",
          is_private: true,
          item_type: resolvePrivateLineItemType(data.item_type, 1),
        }
      : {}),
    ...(data.is_optional === true
      ? { is_optional: true, is_selected: data.is_selected === true }
      : { is_optional: false, is_selected: true }),
  };
}

export function buildQuoteLineItemFormData(
  data: AddServiceProductSavePayload,
  quoteId: number,
  deleteImageCtx: LineItemDeleteImageContext,
): FormData {
  const payload = buildQuoteLineItemPayload(data, quoteId, deleteImageCtx);
  const formData = new FormData();
  formData.append("title", payload.title);
  formData.append("description", payload.description);
  formData.append("quantity", String(payload.quantity));
  formData.append("unit_cost", String(payload.unit_cost));
  formData.append("markup", String(payload.markup));
  formData.append("unit_price", String(payload.unit_price));
  formData.append("total", String(payload.total));
  formData.append("module", payload.module);
  formData.append("module_id", payload.module_id);
  formData.append("delete_image", payload.delete_image === 1 ? "1" : "0");
  if (payload.product_id) {
    formData.append("product_id", String(payload.product_id));
  }
  if (payload.is_private) {
    formData.append("name", payload.name ?? "");
    // Multipart must send "1" (same as productLineSerialization); "true" is ignored by the API.
    formData.append("is_private", "1");
    formData.append("item_type", String(payload.item_type));
  }
  formData.append("is_optional", payload.is_optional === true ? "1" : "0");
  formData.append(
    "is_selected",
    payload.is_optional === true
      ? payload.is_selected === true
        ? "1"
        : "0"
      : "1",
  );
  if (payload.image?.file) {
    formData.append("image", payload.image.file);
  }
  return formData;
}

export type { LineItemDeleteImageContext };

export function quoteLinePayloadAsFormData(
  formData: FormData,
): productServiceFormData {
  return formData as unknown as productServiceFormData;
}
