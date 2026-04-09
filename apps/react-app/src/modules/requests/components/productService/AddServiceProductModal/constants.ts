import type { ProductServiceFormValues } from "../../types";

export const MAX_IMAGES = 1;
export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

/** Numeric default for markup when deriving cost from price (avoid `string` from form value typing). */
export const DEFAULT_MARKUP_PERCENT = 100;

export const DEFAULT_VALUES: ProductServiceFormValues = {
  productId: 0,
  description: "",
  qty: 0,
  unitPrice: 0,
  unitCost: 0,
  markupPercent: DEFAULT_MARKUP_PERCENT,
  lineTotal: 0,
  attachments: "",
};
