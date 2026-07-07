import type { ProductServiceFormValues } from "../../types";

export const MAX_IMAGES = 1;
export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

/** Default markup percentage for new line items and missing markup values. */
export const DEFAULT_MARKUP_PERCENT = 0;

export const DEFAULT_VALUES: ProductServiceFormValues = {
  productId: 0,
  description: "",
  qty: 1,
  unitPrice: 0,
  unitCost: 0,
  markupPercent: DEFAULT_MARKUP_PERCENT,
  lineTotal: 0,
  attachments: "",
  is_optional: false,
  is_selected: false,
};
