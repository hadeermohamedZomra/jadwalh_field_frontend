import type {
  AddInvoiceFormData,
  InvoiceType,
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
  readInvoiceDueDateFromShowRaw,
  readInvoiceIssueDateFromShowRaw,
  readInvoiceServiceItemsFromShowRaw,
  readInvoiceShowDiscountFromShowRaw,
  readInvoiceShowTaxFromShowRaw,
  readInvoiceSubjectFromShowRaw,
  readInvoiceTaxSelectIdFromShowRaw,
  readInvoiceTaxSnapshotFromShowRaw,
  readInvoiceTypeFromShowRaw,
  readInvoiceUserIdFromShowRaw,
} from "@/modules/invoices/invoice-edit-hydrate";
import type { InvoiceSelectSnapshot } from "@/modules/invoices/invoice-show-snapshots";
import {
  parsePaymentTermSnapshotFromShowRaw,
  readPaymentTermNameFromShowRaw,
} from "@/modules/invoices/invoice-show-snapshots";
import { normalizeInvoiceAddressIdsFromApi } from "@/modules/invoices/utils/invoiceAddressIds";

export interface InvoiceSimilarCreateHydrateState {
  formValues: AddInvoiceFormData;
  serviceItems: ProductServiceItem[];
  selectedClientName: string | null;
  isTaxSectionOpen: boolean;
  taxSectionOptedOut: boolean;
  staleTaxSnapshot: InvoiceSelectSnapshot | null;
  stalePaymentTermSnapshot: InvoiceSelectSnapshot | null;
  editPaymentTermId: number | null;
  editPaymentTermName: string;
  hydratedClientId: string;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  if (v != null && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function stripPersistedLineItemIds(
  items: ProductServiceItem[],
): ProductServiceItem[] {
  const stamp = Date.now();
  return items.map((item, index) => ({
    ...item,
    id: `similar-inv-prod-${index}-${stamp}`,
  }));
}

/** Maps `GET …/invoices/:id` into a new-invoice form state for create-similar. */
export function buildInvoiceSimilarCreateHydrateState(
  raw: Record<string, unknown>,
  invoiceCustomFieldDefinitions: CustomFieldRenderDefinition[],
  options?: { hydrateCustomDueDate?: boolean; dueDate?: string },
): InvoiceSimilarCreateHydrateState {
  const customFields = buildInitialCustomFieldFormValues(
    invoiceCustomFieldDefinitions,
    raw.custom_fields,
  );

  const client =
    asRecord(raw.client) ??
    asRecord(raw.customer);
  const address = asRecord(raw.address);

  const paymentSnap = parsePaymentTermSnapshotFromShowRaw(raw);
  const taxSelectId = readInvoiceTaxSelectIdFromShowRaw(raw);
  const hydratedPaymentTermId =
    paymentSnap?.id ??
    (raw.payment_term_id != null
      ? Number.parseInt(String(raw.payment_term_id), 10)
      : null);
  const paymentTermName = readPaymentTermNameFromShowRaw(raw);
  const hydratedPaymentTermLabel =
    paymentTermName || (paymentSnap?.label ?? "").trim() || "";

  const hydratedClientId =
    raw.customer_id != null
      ? String(raw.customer_id)
      : raw.client_id != null
        ? String(raw.client_id)
        : client?.id != null
          ? String(client.id)
          : "";

  const showTax = readInvoiceShowTaxFromShowRaw(raw);
  const type = readInvoiceTypeFromShowRaw(raw);

  const formValues: AddInvoiceFormData = {
    subject: readInvoiceSubjectFromShowRaw(raw),
    client_id: hydratedClientId,
    address_ids: normalizeInvoiceAddressIdsFromApi(
      raw.address_ids ?? raw.addresses ?? address?.id,
    ),
    invoice_number: "",
    job_id: raw.job_id != null ? String(raw.job_id) : "",
    issued_date: readInvoiceIssueDateFromShowRaw(raw),
    due_date: options?.hydrateCustomDueDate
      ? options.dueDate || readInvoiceDueDateFromShowRaw(raw)
      : "",
    user_id: readInvoiceUserIdFromShowRaw(raw),
    payment_terms: hydratedPaymentTermLabel,
    set_payment_term_as_default: false,
    custom_fields: customFields,
    contract_disclaimer: String(raw.contract_disclaimer ?? ""),
    show_discount: readInvoiceShowDiscountFromShowRaw(raw),
    discount_type: readInvoiceDiscountTypeFromShowRaw(raw),
    show_tax: showTax,
    discount_amount: readInvoiceDiscountAmountFromShowRaw(raw),
    tax_amount: taxSelectId,
    show_client_message_block: readInvoiceClientMessageBlockFromShowRaw(raw),
    client_message: String(raw.client_message ?? ""),
    show_contract_block: readInvoiceContractBlockFromShowRaw(raw),
    type: type as InvoiceType,
  };

  const clientName = client
    ? [client.first_name, client.last_name]
        .filter((part) => part != null && String(part).trim() !== "")
        .join(" ")
        .trim() ||
      String(client.company_name ?? client.name ?? "").trim() ||
      null
    : null;

  return {
    formValues,
    serviceItems: stripPersistedLineItemIds(readInvoiceServiceItemsFromShowRaw(raw)),
    selectedClientName: clientName,
    isTaxSectionOpen: showTax || taxSelectId > 0,
    taxSectionOptedOut: !showTax && taxSelectId <= 0,
    staleTaxSnapshot: readInvoiceTaxSnapshotFromShowRaw(raw) ?? null,
    stalePaymentTermSnapshot: paymentSnap ?? null,
    editPaymentTermId:
      hydratedPaymentTermId != null &&
      Number.isFinite(hydratedPaymentTermId) &&
      hydratedPaymentTermId > 0
        ? hydratedPaymentTermId
        : null,
    editPaymentTermName: paymentTermName,
    hydratedClientId,
  };
}
