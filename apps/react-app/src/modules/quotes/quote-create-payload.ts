import type { AddQuoteFormData } from "@/modules/quotes/components/addQuote/constants";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import type { DepositPaymentConfig } from "@/modules/quotes/deposit-payment-schedule/types";
import { configToApiPayload } from "@/modules/quotes/deposit-payment-schedule/api-mapper";
import type {
  InvoiceTaxDetails,
  InvoiceTaxJson,
} from "@/modules/invoices/invoice-create-payload";
import {
  buildInvoiceTaxJson,
  type InvoiceTaxCatalog,
} from "@/modules/invoices/invoice-tax-details";
import { computeInvoiceFinancialSummary } from "@/modules/invoices/invoice-financial-summary";
import {
  productLineTotal,
  roundMoney2,
} from "@/modules/requests/components/addRequest/moneyRounding";

export type QuoteItemTypeApi = "product" | "service" | "custom" | "text";

/** Minimal text-only line sent as name + is_text (+ sort_order / id). */
export interface CreateQuoteTextItemPayload {
  id?: number;
  name: string;
  is_text: true;
  sort_order: number;
}

export interface CreateQuotePricedItemPayload {
  id?: number;
  product_id?: number;
  name?: string;
  description: string;
  quantity: number;
  unit_price: number;
  unit_cost?: number;
  total: number;
  item_type: QuoteItemTypeApi;
  sort_order: number;
  is_optional?: boolean;
  is_selected?: boolean;
}

export type CreateQuoteItemPayload =
  | CreateQuoteTextItemPayload
  | CreateQuotePricedItemPayload;

export function isCreateQuoteTextItemPayload(
  product: CreateQuoteItemPayload,
): product is CreateQuoteTextItemPayload {
  return "is_text" in product && product.is_text === true;
}

export interface CreateQuotePayload {
  name?: string;
  quote_number?: string;
  client_id: number;
  address_id: number;
  user_id?: number;
  opportunity_rating?: number;
  introduction?: {
    title?: string;
    description?: string;
  };
  client_message?: string;
  contract_disclaimer?: string;
  sub_total: number;
  total: number;
  balance: number;
  total_discount?: number;
  discount_type?: number;
  discount_value?: number;
  total_tax?: number;
  tax_details?: InvoiceTaxDetails | null;
  products: CreateQuoteItemPayload[];
  payment_schedule_mode?: number;
  payment_schedule_value_type?: number;
  payment_schedule_value?: number;
  payment_schedule_description?: string;
  is_deposit_required?: number;
  payment_schedule_rows?: Array<{
    description?: string;
    value: number;
  }>;
  /** When true, send deposit/payment schedule keys with empty values to clear server state. */
  clearDepositPaymentSchedule?: boolean;
}

function taxJsonToApiDetails(tax: InvoiceTaxJson | null): InvoiceTaxDetails | null {
  if (tax == null) return null;
  const isGroup = tax.is_group === 1;
  return {
    is_group: isGroup,
    id: tax.id,
    name: tax.name,
    rate: tax.rate,
    value: tax.value,
    items: isGroup ? (tax.items ?? []) : [],
  };
}

function parsePositiveInt(raw: string | undefined): number | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  const n = Number.parseInt(trimmed, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function lineName(item: QuoteProductServiceItem): string {
  return item.title?.trim() || item.name?.trim() || "";
}

function lineDescription(item: QuoteProductServiceItem): string {
  return item.description?.trim() ?? "";
}

function resolveQuoteItemType(item: QuoteProductServiceItem): QuoteItemTypeApi {
  if (item.is_text) return "text";
  if (item.is_private) return "custom";
  if (item.item_type === 2) return "service";
  if (item.item_type === 1) return "product";
  if (item.productId != null && item.productId > 0) return "product";
  return "custom";
}

function parseServerLineItemId(id: string): number | undefined {
  if (!/^\d+$/.test(id)) return undefined;
  const n = Number(id);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function mapQuoteServiceItemToPayload(
  item: QuoteProductServiceItem,
  index: number,
  options?: { forUpdate?: boolean },
): CreateQuoteItemPayload {
  const name = lineName(item);
  if (item.is_text) {
    const payload: CreateQuoteTextItemPayload = {
      name: lineName(item),
      is_text: true,
      sort_order: index,
    };
    const lineId = parseServerLineItemId(item.id);
    if (options?.forUpdate && lineId != null) payload.id = lineId;
    return payload;
  }

  const qty = Number(item.qty) || 0;
  const unitPrice = Number(item.unitPrice) || 0;
  const payload: CreateQuotePricedItemPayload = {
    description: lineDescription(item),
    quantity: qty,
    unit_price: unitPrice,
    total: productLineTotal(qty, unitPrice),
    item_type: resolveQuoteItemType(item),
    sort_order: index,
  };
  if (name) payload.name = name;
  if (typeof item.productId === "number" && item.productId > 0) {
    payload.product_id = item.productId;
  }
  const unitCost = Number(item.unitCost);
  if (Number.isFinite(unitCost) && unitCost > 0) {
    payload.unit_cost = unitCost;
  }
  if (item.is_optional) {
    payload.is_optional = true;
  }
  // Non-optional lines are always selected (is_selected defaults to true). Optional lines
  // reflect the per-line selection checkbox, which defaults to false until the client selects it.
  payload.is_selected = item.is_optional ? item.is_selected === true : true;
  if (options?.forUpdate) {
    const lineId = parseServerLineItemId(item.id);
    if (lineId != null) payload.id = lineId;
  }
  return payload;
}

export function computeQuoteProductsSubtotal(
  products: QuoteProductServiceItem[],
): number {
  return roundMoney2(
    products.reduce((sum, item) => {
      if (!quoteLineCountsTowardSubtotal(item)) return sum;
      return sum + productLineTotal(item.qty, item.unitPrice);
    }, 0),
  );
}

export function quoteLineCountsTowardSubtotal(
  item: QuoteProductServiceItem,
): boolean {
  if (item.is_text) return false;
  if (item.is_optional && item.is_selected !== true) return false;
  return true;
}

export interface BuildCreateQuoteInput {
  form: AddQuoteFormData;
  products: QuoteProductServiceItem[];
  showIntroduction: boolean;
  taxRatePercent?: number;
  taxRateName?: string;
  savedTaxJson?: InvoiceTaxJson | null;
  taxCatalog?: InvoiceTaxCatalog;
  forUpdate?: boolean;
  depositPaymentConfig?: DepositPaymentConfig | null;
  clearDepositPaymentSchedule?: boolean;
}

export function validateQuoteProducts(
  products: QuoteProductServiceItem[],
): string | null {
  if (products.length === 0) {
    return "quotes.form.validation.lineItemRequired";
  }
  for (const item of products) {
    const hasText = Boolean(lineName(item) || lineDescription(item));
    if (!hasText) {
      return "quotes.form.validation.lineItemRequired";
    }
  }
  return null;
}

export function buildCreateQuotePayload(
  input: BuildCreateQuoteInput,
): CreateQuotePayload {
  const clientId = parsePositiveInt(input.form.client_id);
  if (clientId == null) {
    throw new Error("client_id is required");
  }

  const propertyId = parsePositiveInt(input.form.property_id);
  if (propertyId == null) {
    throw new Error("property_id is required");
  }

  const financials = computeQuoteFinancials(input);

  const payload: CreateQuotePayload = {
    client_id: clientId,
    address_id: propertyId,
    products: input.products.map((item, index) =>
      mapQuoteServiceItemToPayload(item, index, {
        forUpdate: input.forUpdate,
      }),
    ),
    sub_total: financials.subtotal,
    total: financials.totalAmount,
    balance: financials.balance,
  };

  if (financials.totalDiscount > 0) {
    payload.total_discount = financials.totalDiscount;
  }

  if (
    input.form.show_discount &&
    input.form.discount_amount > 0 &&
    (input.form.discount_type === "1" || input.form.discount_type === "2")
  ) {
    payload.discount_type = Number.parseInt(input.form.discount_type, 10);
    payload.discount_value = input.form.discount_amount;
  }

  if (
    input.form.show_tax &&
    Math.trunc(input.form.tax_amount) > 0 &&
    financials.taxDetails != null
  ) {
    payload.tax_details = financials.taxDetails;
    payload.total_tax = financials.taxAmount;
  }

  const name = (input.form.name ?? "").trim();
  if (name) payload.name = name;

  const quoteNumber = (input.form.quote_number ?? "").trim().replace(/^#/, "");
  if (quoteNumber) payload.quote_number = quoteNumber;

  const userId = parsePositiveInt(input.form.user_id);
  if (userId != null) payload.user_id = userId;

  const rating = Math.trunc(input.form.opportunity_rating ?? 0);
  if (rating > 0) payload.opportunity_rating = rating;

  if (input.showIntroduction) {
    const title = (input.form.introduction_title ?? "").trim();
    const description = (input.form.introduction_description ?? "").trim();
    if (title || description) {
      payload.introduction = {
        ...(title ? { title } : {}),
        ...(description ? { description } : {}),
      };
    }
  }

  const clientMessage = (input.form.client_message ?? "").trim();
  if (clientMessage) payload.client_message = clientMessage;

  const contractDisclaimer = (input.form.contract_disclaimer ?? "").trim();
  if (contractDisclaimer) payload.contract_disclaimer = contractDisclaimer;

  if (input.depositPaymentConfig) {
    const depositFields = configToApiPayload(input.depositPaymentConfig);
    payload.payment_schedule_mode = depositFields.payment_schedule_mode;
    payload.payment_schedule_value_type = depositFields.payment_schedule_value_type;
    payload.payment_schedule_value = depositFields.payment_schedule_value;
    if (depositFields.payment_schedule_description) {
      payload.payment_schedule_description =
        depositFields.payment_schedule_description;
    }
    if (depositFields.is_deposit_required != null) {
      payload.is_deposit_required = depositFields.is_deposit_required;
    }
    if (depositFields.payment_schedule_rows?.length) {
      payload.payment_schedule_rows = depositFields.payment_schedule_rows;
    }
  } else if (input.clearDepositPaymentSchedule) {
    payload.clearDepositPaymentSchedule = true;
  }

  return payload;
}

function computeQuoteFinancials(input: BuildCreateQuoteInput): {
  subtotal: number;
  totalDiscount: number;
  taxAmount: number;
  totalAmount: number;
  balance: number;
  taxDetails: InvoiceTaxDetails | null;
} {
  const summary = computeInvoiceFinancialSummary({
    subtotal: computeQuoteProductsSubtotal(input.products),
    showDiscount: input.form.show_discount,
    discountType: input.form.discount_type,
    discountAmount: input.form.discount_amount,
    showTax: input.form.show_tax && input.form.tax_amount > 0,
    taxRatePercent: input.taxRatePercent ?? 0,
  });

  const taxId = Math.trunc(input.form.tax_amount);
  const taxJson =
    input.form.show_tax && taxId > 0 && input.taxCatalog
      ? buildInvoiceTaxJson({
          selectedTaxId: taxId,
          catalog: input.taxCatalog,
          savedTaxJson: input.savedTaxJson ?? null,
          taxRatePercent: input.taxRatePercent ?? 0,
          taxRateName: input.taxRateName,
          totalTaxAmount: summary.taxAmount,
        })
      : null;
  const taxDetails = taxJsonToApiDetails(taxJson);

  if (input.form.show_tax && taxId > 0 && taxDetails == null) {
    throw new Error("tax_details is required when tax is enabled");
  }

  return {
    subtotal: summary.subtotal,
    totalDiscount: summary.discountValue,
    taxAmount: summary.taxAmount,
    totalAmount: summary.total,
    balance: summary.total,
    taxDetails,
  };
}
