import type { AddTemplateFormData } from "@/modules/quotes/components/addTemplate/constants";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import {
  isCreateQuoteTextItemPayload,
  mapQuoteServiceItemToPayload,
} from "@/modules/quotes/quote-create-payload";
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

function appendTemplateProductToFormData(
  formData: FormData,
  index: number,
  item: QuoteProductServiceItem,
): void {
  const product = mapQuoteServiceItemToPayload(item, index, { forUpdate: true });
  const base = `products[${index}]`;
  if (isCreateQuoteTextItemPayload(product)) {
    if (product.id != null) {
      formData.append(`${base}[id]`, String(product.id));
    }
    formData.append(`${base}[name]`, product.name);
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
  formData.append(`${base}[total]`, String(product.total));
  formData.append(`${base}[sort_order]`, String(product.sort_order));
  if (item.unitCost != null && String(item.unitCost).trim() !== "") {
    formData.append(`${base}[unit_cost]`, String(item.unitCost));
  }
  if (product.is_optional) {
    formData.append(`${base}[is_optional]`, "1");
  }
  formData.append(
    `${base}[is_selected]`,
    product.is_selected === true ? "1" : "0",
  );
  appendProductLineImageToFormData(formData, base, item);
}

export interface BuildQuoteTemplateFormDataOptions {
  form: AddTemplateFormData;
  products: QuoteProductServiceItem[];
  showIntroduction: boolean;
  introductionImage?: File | null;
  attachmentFiles?: File[];
  imageFiles?: File[];
  deletedProductLineIds?: number[];
  deletedImageIds?: number[];
  deletedAttachmentIds?: number[];
  removeIntroductionImage?: boolean;
}

/** Multipart body for PUT `…/member/quote-templates/:id`. */
export function buildQuoteTemplateFormData(
  options: BuildQuoteTemplateFormDataOptions,
): FormData {
  const {
    form,
    products,
    showIntroduction,
    introductionImage,
    attachmentFiles = [],
    imageFiles = [],
    deletedProductLineIds = [],
    deletedImageIds = [],
    deletedAttachmentIds = [],
    removeIntroductionImage = false,
  } = options;

  const formData = new FormData();

  appendIfPresent(formData, "title", form.name.trim());
  appendIfPresent(formData, "quote_title", form.quote_title.trim());
  appendIfPresent(formData, "client_message", form.client_message.trim());
  appendIfPresent(formData, "contract_disclaimer", form.contract_disclaimer.trim());

  if (showIntroduction) {
    appendIfPresent(
      formData,
      "introduction[title]",
      form.introduction_title.trim(),
    );
    appendIfPresent(
      formData,
      "introduction[description]",
      form.introduction_description.trim(),
    );
  }

  if (introductionImage) {
    formData.append(
      "introduction[image]",
      introductionImage,
      introductionImage.name,
    );
  }

  if (removeIntroductionImage) {
    formData.append("delete_introduction_image", "1");
  }

  products.forEach((product, index) => {
    appendTemplateProductToFormData(formData, index, product);
  });

  deletedProductLineIds.forEach((id, index) => {
    formData.append(`deleted_products[${index}]`, String(id));
  });

  attachmentFiles.forEach((file, index) => {
    formData.append(`attachments[${index}]`, file, file.name);
  });

  imageFiles.forEach((file, index) => {
    formData.append(`images[${index}]`, file, file.name);
  });

  const deleteAttachments = [
    ...new Set([...deletedAttachmentIds, ...deletedImageIds]),
  ];
  deleteAttachments.forEach((id, index) => {
    formData.append(`delete_attachments[${index}]`, String(id));
  });

  return formData;
}
