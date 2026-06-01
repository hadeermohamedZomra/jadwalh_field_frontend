export const QTY_MAX = 999;
export const LINE_DESCRIPTION_MAX = 500;
export const UNIT_PRICE_MAX = 9999;
export const UNIT_COST_MAX = 9999;
export const MARKUP_PERCENT_MIN = -100;
export const MARKUP_PERCENT_MAX = 999;
/** Max line total when qty and unit price are at their caps. */
export const LINE_TOTAL_MAX = QTY_MAX * UNIT_PRICE_MAX;

export type BoundedNumericError = "min" | "max" | "decimals" | "integer";

export type BoundedNumericField =
  | "qty"
  | "unitPrice"
  | "unitCost"
  | "markupPercent"
  | "lineTotal";

const DECIMAL_EPS = 1e-6;

function atMostTwoDecimals(n: number): boolean {
  const rounded = Math.round(n * 100) / 100;
  return Math.abs(n - rounded) <= DECIMAL_EPS;
}

function isWholeNumber(n: number): boolean {
  return Math.abs(n - Math.round(n)) <= DECIMAL_EPS;
}

export function validateQty(
  n: number,
  options?: { integer?: boolean },
): true | BoundedNumericError {
  if (!Number.isFinite(n) || n < 0) return "min";
  if (n > QTY_MAX) return "max";
  if (options?.integer) {
    return isWholeNumber(n) ? true : "integer";
  }
  return atMostTwoDecimals(n) ? true : "decimals";
}

export function validateUnitPrice(n: number): true | BoundedNumericError {
  if (!Number.isFinite(n) || n < 0) return "min";
  if (n > UNIT_PRICE_MAX) return "max";
  return atMostTwoDecimals(n) ? true : "decimals";
}

export function validateUnitCost(n: number): true | BoundedNumericError {
  if (!Number.isFinite(n) || n < 0) return "min";
  if (n > UNIT_COST_MAX) return "max";
  return atMostTwoDecimals(n) ? true : "decimals";
}

export function validateMarkupPercent(n: number): true | BoundedNumericError {
  if (!Number.isFinite(n)) return "min";
  if (n < MARKUP_PERCENT_MIN) return "min";
  if (n > MARKUP_PERCENT_MAX) return "max";
  return atMostTwoDecimals(n) ? true : "decimals";
}

export function validateLineTotal(n: number): true | BoundedNumericError {
  if (!Number.isFinite(n) || n < 0) return "min";
  if (n > LINE_TOTAL_MAX) return "max";
  return atMostTwoDecimals(n) ? true : "decimals";
}

/** When quantity is 0, total must be 0. */
export function validateLineTotalWithQty(
  total: number,
  qty: number,
): true | BoundedNumericError | "qtyZero" {
  const r = validateLineTotal(total);
  if (r !== true) return r;
  if (qty === 0 && Math.abs(total) > DECIMAL_EPS) return "qtyZero";
  return true;
}

export function validateUnitCostField(
  raw: string | number | undefined | null,
): true | BoundedNumericError {
  const n = raw === "" || raw == null ? 0 : Number(raw);
  return validateUnitCost(n);
}

/** Empty markup is treated as valid here; parent may coerce to default on save. */
export function validateMarkupField(
  raw: string | number | undefined | null,
): true | BoundedNumericError {
  if (raw === "" || raw == null) return true;
  return validateMarkupPercent(Number(raw));
}

const MESSAGE_IDS: Record<
  BoundedNumericField,
  Record<BoundedNumericError, string>
> = {
  qty: {
    min: "addRequest.addServiceProduct.validation.qtyMin",
    max: "addRequest.addServiceProduct.validation.qtyMax",
    decimals: "addRequest.addServiceProduct.validation.qtyDecimals",
    integer: "addRequest.addServiceProduct.validation.qtyInteger",
  },
  unitPrice: {
    min: "addRequest.addServiceProduct.validation.unitPriceMin",
    max: "addRequest.addServiceProduct.validation.unitPriceMax",
    decimals: "addRequest.addServiceProduct.validation.unitPriceDecimals",
  },
  unitCost: {
    min: "addRequest.addServiceProduct.validation.unitCostMin",
    max: "addRequest.addServiceProduct.validation.unitCostMax",
    decimals: "addRequest.addServiceProduct.validation.unitCostDecimals",
  },
  markupPercent: {
    min: "addRequest.addServiceProduct.validation.markupPercentMin",
    max: "addRequest.addServiceProduct.validation.markupPercentMax",
    decimals: "addRequest.addServiceProduct.validation.markupPercentDecimals",
  },
  lineTotal: {
    min: "addRequest.addServiceProduct.validation.lineTotalMin",
    max: "addRequest.addServiceProduct.validation.lineTotalMax",
    decimals: "addRequest.addServiceProduct.validation.lineTotalDecimals",
  },
};

export function formatBoundedNumericError(
  field: BoundedNumericField,
  code: BoundedNumericError,
  formatMessage: (descriptor: { id: string }) => string,
): string {
  return formatMessage({ id: MESSAGE_IDS[field][code] });
}

export function formatLineTotalQtyZeroError(
  formatMessage: (descriptor: { id: string }) => string,
): string {
  return formatMessage({
    id: "addRequest.addServiceProduct.validation.lineTotalQtyZero",
  });
}

export function formatLineItemQtyError(
  code: BoundedNumericError,
  formatMessage: (descriptor: { id: string }) => string,
): string {
  return formatBoundedNumericError("qty", code, formatMessage);
}
