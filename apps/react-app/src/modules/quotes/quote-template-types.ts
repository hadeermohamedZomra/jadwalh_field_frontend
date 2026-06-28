import type { UploadedFile } from "@/components/shared";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import type { AddTemplateFormData } from "@/modules/quotes/components/addTemplate/constants";

export const QUOTE_TEMPLATES_MAX_COUNT = 30;

export interface QuoteTemplateListItem {
  id: number;
  name: string;
  templateNumber: number;
  updatedAt: string;
}

export interface QuoteTemplateDetail {
  id: number;
  name: string;
  templateNumber: number;
  quoteTitle: string;
  clientMessage: string;
  contractDisclaimer: string;
  updatedAt: string;
  /** Normalized show payload for hydration. */
  raw: Record<string, unknown>;
}

export interface QuoteTemplateEditHydrateState {
  formValues: AddTemplateFormData;
  showIntroduction: boolean;
  introductionImage: UploadedFile[];
  attachmentFiles: UploadedFile[];
  imageFiles: UploadedFile[];
  attachmentsExpanded: boolean;
  imagesExpanded: boolean;
  serviceItems: QuoteProductServiceItem[];
}

export interface UpdateQuoteTemplatePayload {
  title?: string;
  quote_title?: string;
  client_message?: string;
  contract_disclaimer?: string;
}

export const QUOTE_TEMPLATE_CONTRACT_MAX_LENGTH = 500;

export function formatQuoteTemplateDefaultName(templateNumber: number): string {
  return `Template #${templateNumber}`;
}
