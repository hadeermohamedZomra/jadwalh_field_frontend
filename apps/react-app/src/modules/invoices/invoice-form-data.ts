import {
  appendCustomFieldsToFormData,
  type CustomFieldRenderDefinition,
  type CustomFieldsFormMap,
} from "@/modules/customFields/form/customFieldFormValues";
import type {
  CreateInvoiceItemPayload,
  CreateInvoicePayload, 
  InvoiceTaxDetails,
} from "@/modules/invoices/invoice-create-payload";
import { appendNoteRelatedLinksToFormData } from "@/modules/requests/components/note/noteRelatedLinks";
import type { RequestNote } from "@/modules/requests/components/note/types";
import type { ClientHubVisibilityApi } from "@/modules/invoices/clientHubVisibility";
import type { InvoiceJobsWithVisitsPayload } from "@/services/invoice-jobs-service";
import {
  appendSendInvoiceEmailToFormData,
  type SendInvoiceEmailPayload,
} from "@/modules/invoices/send-invoice-email";

function appendIfPresent(
  formData: FormData,
  key: string,
  value: string | number | boolean | undefined | null,
): void {
  if (value == null || value === "") return;
  formData.append(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
}

function appendClientViewToFormData(
  formData: FormData,
  view: ClientHubVisibilityApi,
): void {
  appendIfPresent(formData, "client_view[quantities]", view.quantities);
  appendIfPresent(formData, "client_view[unit_prices]", view.unit_prices);
  appendIfPresent(formData, "client_view[line_item_totals]", view.line_item_totals);
  appendIfPresent(formData, "client_view[account_balance]", view.account_balance);
  appendIfPresent(formData, "client_view[late_stamp]", view.late_stamp);
}

function appendTaxDetailsToFormData(
  formData: FormData,
  tax: InvoiceTaxDetails,
): void {
  formData.append("tax_details[is_group]", tax.is_group ? "1" : "0");
  formData.append("tax_details[id]", String(tax.id));
  formData.append("tax_details[name]", tax.name);
  formData.append("tax_details[rate]", String(tax.rate));
  formData.append("tax_details[value]", String(tax.value));
  for (let j = 0; j < (tax.items?.length ?? 0); j++) {
    const item = tax.items?.[j];
    if (item == null) continue;
    const base = `tax_details[items][${j}]`;
    formData.append(`${base}[id]`, String(item.id));
    formData.append(`${base}[name]`, item.name);
    formData.append(`${base}[rate]`, String(item.rate));
    formData.append(`${base}[value]`, String(item.value));
  }
}

function appendInvoiceProductToFormData(
  formData: FormData,
  index: number,
  product: CreateInvoiceItemPayload,
): void {
  const base = `products[${index}]`;
  if (product.id != null) {
    formData.append(`${base}[id]`, String(product.id));
  }
  if (product.product_id != null) {
    formData.append(`${base}[product_id]`, String(product.product_id));
  }
  if (product.name) {
    formData.append(`${base}[name]`, product.name);
  }
  formData.append(`${base}[description]`, product.description);
  formData.append(`${base}[quantity]`, String(product.quantity));
  formData.append(`${base}[unit_price]`, String(product.unit_price));
  formData.append(`${base}[total]`, String(product.total));
  formData.append(`${base}[item_type]`, product.item_type);
  if (product.service_date) {
    formData.append(`${base}[service_date]`, product.service_date);
  }
  if (product.visit_id != null) {
    formData.append(`${base}[visit_id]`, String(product.visit_id));
  }
}

function appendJobsWithVisitsToFormData(
  formData: FormData,
  jobsWithVisits: InvoiceJobsWithVisitsPayload[] | null | undefined,
): void {
  if (jobsWithVisits == null || jobsWithVisits.length === 0) {
    formData.append("jobs_with_visits", "");
    return;
  }

  jobsWithVisits.forEach((row, index) => {
    formData.append(`jobs_with_visits[${index}][job_id]`, String(row.job_id));
    row.visit_ids?.forEach((visitId, visitIndex) => {
      formData.append(
        `jobs_with_visits[${index}][visit_ids][${visitIndex}]`,
        String(visitId),
      );
    });
  });
}

export function appendInvoiceNotesToFormData(
  formData: FormData,
  notes: RequestNote[],
  isEdit: boolean,
): void {
  notes.forEach((note, i) => {
    const noteText = note.content?.trim() ?? "";
    if (isEdit && note.id && /^\d+$/.test(note.id)) {
      formData.append(`notes[${i}][id]`, note.id);
    }
    formData.append(`notes[${i}][content]`, noteText);
    formData.append(`notes[${i}][details]`, noteText);
    if (
      isEdit &&
      note.deletedAttachmentIds != null &&
      note.deletedAttachmentIds.length > 0
    ) {
      note.deletedAttachmentIds.forEach((id, j) =>
        formData.append(`notes[${i}][delete_attachments][${j}]`, String(id)),
      );
    }
    (note.attachments ?? [])
      .filter((img): img is typeof img & { file: File } => img.file != null)
      .forEach((img, j) => {
        formData.append(
          `notes[${i}][attachments][${j}]`,
          img.file,
          img.name || img.file.name,
        );
      });
    if (note.related_links != null) {
      appendNoteRelatedLinksToFormData(
        formData,
        `notes[${i}][related_links]`,
        note.related_links,
      );
    }
  });
}

export interface BuildInvoiceFormDataInput {
  payload: CreateInvoicePayload;
  notes: RequestNote[];
  isEdit: boolean;
  customFieldDefinitions?: CustomFieldRenderDefinition[];
  customFieldValues?: CustomFieldsFormMap;
  sendEmail?: SendInvoiceEmailPayload;
  is_verified?: boolean;
}

/** Multipart body for POST/PUT invoice (includes `notes[n]` and file attachments). */
export function buildInvoiceFormData(input: BuildInvoiceFormDataInput): FormData {
  const {
    payload,
    notes,
    isEdit,
    customFieldDefinitions,
    customFieldValues,
    sendEmail,
    is_verified,
  } = input;
  const formData = new FormData();

  formData.append("client_id", String(payload.client_id));
  appendIfPresent(formData, "type", payload.type);
  payload.address_ids.forEach((id, index) => {
    formData.append(`address_ids[${index}]`, String(id));
  });
  appendJobsWithVisitsToFormData(formData, payload.jobs_with_visits);
  appendIfPresent(formData, "user_id", payload.user_id);
  appendIfPresent(formData, "number", payload.number);
  appendIfPresent(formData, "title", payload.title);
  appendIfPresent(formData, "issue_date", payload.issue_date);
  appendIfPresent(formData, "due_date", payload.due_date);
  formData.append(
    "set_payment_term_as_default",
    String(payload.set_payment_term_as_default),
  );
  if (isEdit && Object.prototype.hasOwnProperty.call(payload, "payment_term_id")) {
    if (payload.payment_term_id === null) {
      formData.append("payment_term_id", "");
    } else if (payload.payment_term_id != null) {
      formData.append("payment_term_id", String(payload.payment_term_id));
    }
  } else {
    appendIfPresent(formData, "payment_term_id", payload.payment_term_id);
  }
  appendIfPresent(formData, "sub_total", payload.sub_total);
  appendIfPresent(formData, "total", payload.total);
  appendIfPresent(formData, "balance", payload.balance);
  appendIfPresent(formData, "discount_type", payload.discount_type);
  appendIfPresent(formData, "discount_value", payload.discount_value);
  appendIfPresent(formData, "total_discount", payload.total_discount);
  appendIfPresent(formData, "total_tax", payload.total_tax);
  appendIfPresent(formData, "client_message", payload.client_message);
  appendIfPresent(
    formData,
    "contract_disclaimer",
    payload.contract_disclaimer,
  );

  if (payload.client_view) {
    appendClientViewToFormData(formData, payload.client_view);
  }

  if (payload.tax_details) {
    appendTaxDetailsToFormData(formData, payload.tax_details);
  }

  payload.products.forEach((product, i) => {
    appendInvoiceProductToFormData(formData, i, product);
  });

  appendInvoiceNotesToFormData(formData, notes, isEdit);

  if (customFieldDefinitions != null && customFieldDefinitions.length > 0) {
    appendCustomFieldsToFormData(
      formData,
      customFieldDefinitions,
      customFieldValues,
    );
  }

  if (is_verified) {
    formData.append("is_verified", "1");
  }

  if (sendEmail) {
    appendSendInvoiceEmailToFormData(formData, sendEmail);
  }

  return formData;
}
