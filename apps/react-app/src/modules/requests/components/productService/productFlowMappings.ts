import type {
  AddServiceProductCreateDraft,
  AddServiceProductSavePayload,
} from "../types";
import type { ProductServiceSettingsPayload } from "@/modules/settings/components/productsServices/types";
import type { ProductServiceItemMapped } from "@/modules/settings/components/productsServices/mappers";

export function lineDraftToSettingsProductPayload(
  draft: AddServiceProductCreateDraft,
): ProductServiceSettingsPayload {
  return {
    item_type: draft.item_type === 2 ? 2 : 1,
    name: draft.name.trim(),
    description: draft.description ?? "",
    cost:
      draft.unitCost != null && Number.isFinite(Number(draft.unitCost))
        ? Number(draft.unitCost)
        : 0,
    markup:
      draft.markupPercent != null && Number.isFinite(Number(draft.markupPercent))
        ? Number(draft.markupPercent)
        : 0,
    unit_price: Number(draft.unitPrice) || 0,
    is_exempt_from_tax: false,
    is_online_booking_enabled: false,
    booking_type: "job",
    service_duration: "60",
    allow_quantity_selection: false,
    min_quantity: 1,
    max_quantity: 1,
  };
}

export function createdProductToLineItemPayload(
  created: ProductServiceItemMapped,
  draft: AddServiceProductCreateDraft,
): AddServiceProductSavePayload {
  return {
    productId: created.id,
    title: created.name?.trim() || draft.title.trim() || draft.name.trim(),
    description: draft.description,
    qty: draft.qty,
    unitPrice: Number(draft.unitPrice) || 0,
    unitCost:
      draft.unitCost != null && Number.isFinite(Number(draft.unitCost))
        ? Number(draft.unitCost)
        : 0,
    markupPercent:
      draft.markupPercent != null && Number.isFinite(Number(draft.markupPercent))
        ? Number(draft.markupPercent)
        : 0,
    ...(draft.imageFile ? { imageFile: draft.imageFile } : {}),
    ...(draft.remove_image ? { remove_image: true } : {}),
    attachments: draft.attachments,
  };
}
