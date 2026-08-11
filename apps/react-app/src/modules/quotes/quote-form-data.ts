import {
  isCreateQuoteTextItemPayload,
  type CreateQuoteItemPayload,
  type CreateQuotePayload,
} from "@/modules/quotes/quote-create-payload";
import type { UploadedFile } from "@/components/shared";
import type { InvoiceTaxDetails } from "@/modules/invoices/invoice-create-payload";
import { appendInvoiceNotesToFormData } from "@/modules/invoices/invoice-form-data";
import { collectPersistedUploadedFileIds } from "@/modules/quotes/quote-edit-hydrate";
import { DEPOSIT_PAYMENT_SCHEDULE_CLEAR_KEYS } from "@/modules/quotes/deposit-payment-schedule/api-mapper";
import type { DepositPaymentScheduleApiPayload } from "@/modules/quotes/deposit-payment-schedule/types";
import type {
  RequestNote,
  RequestNoteImage,
} from "@/modules/requests/components/note/types";
import { appendNoteRelatedLinksToFormData } from "@/modules/requests/components/note/noteRelatedLinks";
import {
  appendCustomFieldsToFormData,
  type CustomFieldRenderDefinition,
  type CustomFieldsFormMap,
} from "@/modules/customFields/form/customFieldFormValues";
import type { QuoteClientViewVisibility } from "@/modules/quotes/quoteClientViewVisibility";
import { quoteClientViewVisibilityToApiPayload } from "@/modules/quotes/quoteClientViewVisibility";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import { appendProductLineImageToFormData } from "@/modules/requests/components/productService/productLineSerialization";

function appendIfPresent(
  formData: FormData,
  key: string,
  value: string | number | boolean | undefined | null,
): void {
  if (value == null || value === "") return;
  formData.append(
    key,
    typeof value === "boolean" ? (value ? "1" : "0") : String(value),
  );
}

function appendQuoteProductToFormData(
  formData: FormData,
  index: number,
  product: CreateQuoteItemPayload,
): void {
  const base = `products[${index}]`;
  if (isCreateQuoteTextItemPayload(product)) {
    if (product.id != null) {
      formData.append(`${base}[id]`, String(product.id));
    }
    if (product.name) {
      formData.append(`${base}[name]`, product.name);
    }
    formData.append(`${base}[is_text]`, "1");
    formData.append(`${base}[sort_order]`, String(product.sort_order));
    return;
  }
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
  formData.append(`${base}[unit_cost]`, String(product.unit_cost ?? 0));
  formData.append(`${base}[total]`, String(product.total));
  formData.append(`${base}[item_type]`, product.item_type);
  formData.append(`${base}[sort_order]`, String(product.sort_order));
  if (product.is_optional) {
    formData.append(`${base}[is_optional]`, "1");
  }
  formData.append(
    `${base}[is_selected]`,
    product.is_selected === true ? "1" : "0",
  );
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
  for (let i = 0; i < (tax.items?.length ?? 0); i++) {
    const item = tax.items?.[i];
    if (item == null) continue;
    const base = `tax_details[items][${i}]`;
    formData.append(`${base}[id]`, String(item.id));
    formData.append(`${base}[name]`, item.name);
    formData.append(`${base}[rate]`, String(item.rate));
    formData.append(`${base}[value]`, String(item.value));
  }
}

function appendClearDepositPaymentScheduleToFormData(formData: FormData): void {
  DEPOSIT_PAYMENT_SCHEDULE_CLEAR_KEYS.forEach((key) => {
    formData.append(key, "");
  });
  formData.append("payment_schedule_rows", "");
}

function appendDepositPaymentScheduleToFormData(
  formData: FormData,
  fields: DepositPaymentScheduleApiPayload,
): void {
  appendIfPresent(formData, "payment_schedule_mode", fields.payment_schedule_mode);
  appendIfPresent(
    formData,
    "payment_schedule_value_type",
    fields.payment_schedule_value_type,
  );
  appendIfPresent(formData, "payment_schedule_value", fields.payment_schedule_value);
  appendIfPresent(
    formData,
    "payment_schedule_description",
    fields.payment_schedule_description,
  );
  appendIfPresent(formData, "is_deposit_required", fields.is_deposit_required);
  if (fields.payment_schedule_rows != null) {
    if (fields.payment_schedule_rows.length === 0) {
      // Empty array signals "delete all extra schedule rows" on edit.
      formData.append("payment_schedule_rows", "");
    } else {
      fields.payment_schedule_rows.forEach((row, index) => {
        const base = `payment_schedule_rows[${index}]`;
        appendIfPresent(formData, `${base}[description]`, row.description);
        appendIfPresent(formData, `${base}[value]`, row.value);
      });
    }
  }
}

export interface BuildQuoteFormDataOptions {
  payload: CreateQuotePayload;
  notes: RequestNote[];
  clientView?: QuoteClientViewVisibility;
  introductionImage?: File | null;
  attachmentFiles?: File[];
  imageFiles?: File[];
  isEdit?: boolean;
  deletedProductLineIds?: number[];
  deletedImageIds?: number[];
  deletedAttachmentIds?: number[];
  removeIntroductionImage?: boolean;
  customFieldDefinitions?: CustomFieldRenderDefinition[];
  customFieldValues?: CustomFieldsFormMap;
  /**
   * Full product line state (includes File attachments / removeProductImage).
   * Indexed in the same order as `payload.products` for image multipart fields.
   */
  productLines?: QuoteProductServiceItem[];
  /** When creating a quote from a template (`POST …/quotes`). */
  quoteTemplateId?: number;
  /** Source quote id when creating a similar quote (`POST …/quotes` → `source_id`). */
  sourceId?: number;
  /** Persisted source-quote attachment ids kept on create-similar (`keep_attachment_ids`). */
  keepSourceAttachmentIds?: number[];
  /** Persisted source-quote image ids kept on create-similar (`keep_image_ids`). */
  keepSourceImageIds?: number[];
  /** When creating similar: keep the source introduction image (`1`) or not (`0`). */
  keepSourceIntroductionImage?: boolean;
  /** Full attachment/image state for create-similar keep-id derivation. */
  sourceQuoteAttachmentFiles?: UploadedFile[];
  sourceQuoteImageFiles?: UploadedFile[];
  /** Persisted template file ids when creating a quote from a template (`POST …/quotes`). */
  keepTemplateAttachmentIds?: number[];
  keepTemplateImageIds?: number[];
  /** When creating from a template: keep the template introduction image (`1`) or not (`0`). */
  keepIntroductionImage?: boolean;
  /** Service request id when creating a quote from a service request (`POST …/quotes`). */
  serviceRequestId?: string;
}

function appendNumericIdArray(
  formData: FormData,
  key: string,
  ids: number[] | undefined,
): void {
  if (!ids?.length) return;
  ids.forEach((id, index) => {
    formData.append(`${key}[${index}]`, String(id));
  });
}

function parsePersistedServerAttachmentId(
  attachment: RequestNoteImage,
): number | null {
  if (attachment.file != null) return null;
  if (!/^\d+$/.test(attachment.id)) return null;
  const id = Number(attachment.id);
  return Number.isFinite(id) && id > 0 ? id : null;
}

function collectPersistedNoteAttachmentIds(note: RequestNote): number[] {
  return (note.attachments ?? [])
    .map(parsePersistedServerAttachmentId)
    .filter((id): id is number => id != null);
}

/** Notes payload for create-similar (`notes[n][details]`, `notes[n][keep_attachment_ids]`). */
function appendSimilarQuoteNotesToFormData(
  formData: FormData,
  notes: RequestNote[],
): void {
  let index = 0;
  for (const note of notes) {
    const details = note.content?.trim() ?? "";
    const keepAttachmentIds = collectPersistedNoteAttachmentIds(note);
    const newUploads = (note.attachments ?? []).filter(
      (attachment): attachment is RequestNoteImage & { file: File } =>
        attachment.file != null,
    );

    if (!details && keepAttachmentIds.length === 0 && newUploads.length === 0) {
      continue;
    }

    const base = `notes[${index}]`;
    if (details) {
      formData.append(`${base}[details]`, details);
    }

    keepAttachmentIds.forEach((id, attachmentIndex) => {
      formData.append(
        `${base}[keep_attachment_ids][${attachmentIndex}]`,
        String(id),
      );
    });

    newUploads.forEach((attachment, attachmentIndex) => {
      formData.append(
        `${base}[attachments][${attachmentIndex}]`,
        attachment.file,
        attachment.name || attachment.file.name,
      );
    });

    if (note.related_links != null) {
      appendNoteRelatedLinksToFormData(
        formData,
        `${base}[related_links]`,
        note.related_links,
      );
    }

    index += 1;
  }
}

function appendQuoteClientViewToFormData(
  formData: FormData,
  view: QuoteClientViewVisibility,
): void {
  const api = quoteClientViewVisibilityToApiPayload(view);
  appendIfPresent(formData, "client_view[quantities]", api.quantities);
  appendIfPresent(formData, "client_view[unit_prices]", api.unit_prices);
  appendIfPresent(formData, "client_view[line_item_totals]", api.line_item_totals);
  appendIfPresent(formData, "client_view[quote_total]", api.quote_total);
}

/** Multipart body for POST/PUT `…/member/quotes`. */
export function buildQuoteFormData(options: BuildQuoteFormDataOptions): FormData {
  const {
    payload,
    notes,
    introductionImage,
    attachmentFiles = [],
    imageFiles = [],
    isEdit = false,
    deletedProductLineIds = [],
    deletedImageIds = [],
    deletedAttachmentIds = [],
    removeIntroductionImage = false,
    customFieldDefinitions,
    customFieldValues,
    quoteTemplateId,
    sourceId,
    keepSourceAttachmentIds,
    keepSourceImageIds,
    keepSourceIntroductionImage,
    sourceQuoteAttachmentFiles,
    sourceQuoteImageFiles,
    keepTemplateAttachmentIds,
    keepTemplateImageIds,
    keepIntroductionImage,
    clientView,
    productLines,
    serviceRequestId,
  } = options;
  const formData = new FormData();

  formData.append("client_id", String(payload.client_id));
  formData.append("address_id", String(payload.address_id));

  if (quoteTemplateId != null && quoteTemplateId > 0) {
    formData.append("quote_template_id", String(quoteTemplateId));
  }

  if (serviceRequestId != null) {
    formData.append("service_request_id", serviceRequestId);
  }

  if (sourceId != null && sourceId > 0) {
    formData.append("source_id", String(sourceId));
  }

  const resolvedKeepSourceAttachmentIds =
    keepSourceAttachmentIds ??
    (sourceId != null
      ? collectPersistedUploadedFileIds(sourceQuoteAttachmentFiles ?? [])
      : undefined);
  const resolvedKeepSourceImageIds =
    keepSourceImageIds ??
    (sourceId != null
      ? collectPersistedUploadedFileIds(sourceQuoteImageFiles ?? [])
      : undefined);

  appendNumericIdArray(
    formData,
    "keep_attachment_ids",
    resolvedKeepSourceAttachmentIds,
  );
  appendNumericIdArray(formData, "keep_image_ids", resolvedKeepSourceImageIds);
  if (keepSourceIntroductionImage != null) {
    appendIfPresent(
      formData,
      "keep_introduction_image",
      keepSourceIntroductionImage,
    );
  }

  appendNumericIdArray(
    formData,
    "keep_template_attachment_ids",
    keepTemplateAttachmentIds,
  );
  appendNumericIdArray(formData, "keep_template_image_ids", keepTemplateImageIds);
  if (keepIntroductionImage != null) {
    appendIfPresent(formData, "keep_introduction_image", keepIntroductionImage);
  }

  appendIfPresent(formData, "name", payload.name);
  appendIfPresent(formData, "quote_number", payload.quote_number);
  appendIfPresent(formData, "user_id", payload.user_id);
  appendIfPresent(formData, "opportunity_rating", payload.opportunity_rating);
  appendIfPresent(formData, "client_message", payload.client_message);
  appendIfPresent(formData, "contract_disclaimer", payload.contract_disclaimer);
  appendIfPresent(formData, "sub_total", payload.sub_total);
  appendIfPresent(formData, "total", payload.total);
  appendIfPresent(formData, "balance", payload.balance);
  appendIfPresent(formData, "discount_type", payload.discount_type);
  appendIfPresent(formData, "discount_value", payload.discount_value);
  appendIfPresent(formData, "total_discount", payload.total_discount);
  appendIfPresent(formData, "total_tax", payload.total_tax);
  if (payload.tax_details) {
    appendTaxDetailsToFormData(formData, payload.tax_details);
  }

  if (payload.clearDepositPaymentSchedule) {
    appendClearDepositPaymentScheduleToFormData(formData);
  } else if (
    payload.payment_schedule_mode != null &&
    payload.payment_schedule_value_type != null &&
    payload.payment_schedule_value != null
  ) {
    appendDepositPaymentScheduleToFormData(formData, {
      payment_schedule_mode: payload.payment_schedule_mode,
      payment_schedule_value_type: payload.payment_schedule_value_type,
      payment_schedule_value: payload.payment_schedule_value,
      ...(payload.payment_schedule_description
        ? { payment_schedule_description: payload.payment_schedule_description }
        : {}),
      ...(payload.is_deposit_required != null
        ? { is_deposit_required: payload.is_deposit_required }
        : {}),
      ...(payload.payment_schedule_rows != null
        ? { payment_schedule_rows: payload.payment_schedule_rows }
        : {}),
    });
  }

  if (payload.introduction) {
    appendIfPresent(
      formData,
      "introduction[title]",
      payload.introduction.title,
    );
    appendIfPresent(
      formData,
      "introduction[description]",
      payload.introduction.description,
    );
  }

  if (introductionImage) {
    formData.append(
      "introduction[image]",
      introductionImage,
      introductionImage.name,
    );
  }

  if (isEdit && removeIntroductionImage) {
    formData.append("delete_introduction_image", "1");
  }

  payload.products.forEach((product, i) => {
    appendQuoteProductToFormData(formData, i, product);
    const line = productLines?.[i];
    if (line != null && !line.is_text) {
      appendProductLineImageToFormData(formData, `products[${i}]`, line);
    }
  });

  if (isEdit && deletedProductLineIds.length > 0) {
    deletedProductLineIds.forEach((id, j) => {
      formData.append(`deleted_products[${j}]`, String(id));
    });
  }

  if (sourceId != null && sourceId > 0) {
    appendSimilarQuoteNotesToFormData(formData, notes);
  } else {
    appendInvoiceNotesToFormData(formData, notes, isEdit);
  }

  attachmentFiles.forEach((file, i) => {
    formData.append(`attachments[${i}]`, file, file.name);
  });

  imageFiles.forEach((file, i) => {
    formData.append(`images[${i}]`, file, file.name);
  });

  if (isEdit) {
    const deleteAttachments = [
      ...new Set([...deletedAttachmentIds, ...deletedImageIds]),
    ];
    deleteAttachments.forEach((id, j) => {
      formData.append(`delete_attachments[${j}]`, String(id));
    });
  }

  if (customFieldDefinitions?.length) {
    appendCustomFieldsToFormData(
      formData,
      customFieldDefinitions,
      customFieldValues ?? {},
    );
  }

  if (clientView) {
    appendQuoteClientViewToFormData(formData, clientView);
  }

  return formData;
}
