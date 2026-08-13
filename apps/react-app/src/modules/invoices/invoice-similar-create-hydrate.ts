import {
  InvoiceTypeEnum,
  type AddInvoiceFormData,
} from "@/modules/invoices/components/addInvoice/constants";
import {
  buildInitialCustomFieldFormValues,
  type CustomFieldRenderDefinition,
} from "@/modules/customFields/form/customFieldFormValues";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import {
  readInvoiceClientMessageBlockFromShowRaw,
  readInvoiceContractBlockFromShowRaw,
  readInvoiceDiscountAmountFromShowRaw,
  readInvoiceDiscountTypeFromShowRaw,
  readInvoiceServiceItemsFromShowRaw,
  readInvoiceShowDiscountFromShowRaw,
} from "@/modules/invoices/invoice-edit-hydrate";

export interface InvoiceSimilarCreateHydrateState {
  formValues: AddInvoiceFormData;
  serviceItems: ProductServiceItem[];
  isTaxSectionOpen: boolean;
  taxSectionOptedOut: boolean;
}

/**
 * Allowlist clone for "Create Similar Invoice": only product lines, discount
 * (type + value), client message, and contract/disclaimer (each with their
 * visibility toggle) are copied. Every other field falls back to the standard
 * new-invoice default so the clone behaves like a fresh invoice.
 */
function stripPersistedLineItemMetadata(
  items: ProductServiceItem[],
): ProductServiceItem[] {
  const stamp = Date.now();
  return items.map((item, index) => ({
    ...item,
    id: `similar-inv-prod-${index}-${stamp}`,
    serviceDate: undefined,
    visitId: undefined,
    attachments: [],
  }));
}

/** Maps `GET …/invoices/:id` into a new-invoice form state for create-similar. */
export function buildInvoiceSimilarCreateHydrateState(
  raw: Record<string, unknown>,
  invoiceCustomFieldDefinitions: CustomFieldRenderDefinition[],
): InvoiceSimilarCreateHydrateState {
  const customFields = buildInitialCustomFieldFormValues(
    invoiceCustomFieldDefinitions,
    undefined,
  );

  const formValues: AddInvoiceFormData = {
    subject: "",
    client_id: "",
    address_ids: [],
    invoice_number: "",
    job_id: "",
    issued_date: "",
    due_date: "",
    user_id: "",
    payment_terms: "",
    set_payment_term_as_default: false,
    custom_fields: customFields,
    contract_disclaimer: String(raw.contract_disclaimer ?? ""),
    show_discount: readInvoiceShowDiscountFromShowRaw(raw),
    discount_type: readInvoiceDiscountTypeFromShowRaw(raw),
    show_tax: false,
    discount_amount: readInvoiceDiscountAmountFromShowRaw(raw),
    tax_amount: 0,
    show_client_message_block: readInvoiceClientMessageBlockFromShowRaw(raw),
    client_message: String(raw.client_message ?? ""),
    show_contract_block: readInvoiceContractBlockFromShowRaw(raw),
    type: InvoiceTypeEnum.SimplifiedVatInvoice,
  };

  return {
    formValues,
    serviceItems: stripPersistedLineItemMetadata(
      readInvoiceServiceItemsFromShowRaw(raw),
    ),
    isTaxSectionOpen: false,
    taxSectionOptedOut: true,
  };
}
