import {
  QUOTE_FORM_DEFAULT_VALUES,
  type AddQuoteFormData,
} from "@/modules/quotes/components/addQuote/constants";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import type { UploadedFile } from "@/components/shared";
import { buildQuoteTemplateEditHydrateState } from "@/modules/quotes/quote-template-edit-hydrate";

export interface QuoteFromTemplateHydrateState {
  formValues: AddQuoteFormData;
  showIntroduction: boolean;
  introductionImage: UploadedFile[];
  attachmentFiles: UploadedFile[];
  imageFiles: UploadedFile[];
  attachmentsExpanded: boolean;
  imagesExpanded: boolean;
  serviceItems: QuoteProductServiceItem[];
}

/** Maps `GET …/quote-templates/:id` payload into a new-quote form state. */
export function buildQuoteCreateHydrateFromTemplate(
  raw: Record<string, unknown>,
  options?: { defaultContractDisclaimer?: string },
): QuoteFromTemplateHydrateState {
  const templateHydrated = buildQuoteTemplateEditHydrateState(raw, options);
  const quoteTitle =
    String(raw.quote_title ?? raw.quoteTitle ?? "").trim() ||
    templateHydrated.formValues.quote_title.trim();

  return {
    formValues: {
      ...QUOTE_FORM_DEFAULT_VALUES,
      name: quoteTitle,
      client_message: templateHydrated.formValues.client_message,
      contract_disclaimer: templateHydrated.formValues.contract_disclaimer,
      introduction_title: templateHydrated.formValues.introduction_title,
      introduction_description: templateHydrated.formValues.introduction_description,
    },
    showIntroduction: templateHydrated.showIntroduction,
    introductionImage: templateHydrated.introductionImage,
    attachmentFiles: templateHydrated.attachmentFiles,
    imageFiles: templateHydrated.imageFiles,
    attachmentsExpanded: templateHydrated.attachmentsExpanded,
    imagesExpanded: templateHydrated.imagesExpanded,
    serviceItems: templateHydrated.serviceItems,
  };
}
