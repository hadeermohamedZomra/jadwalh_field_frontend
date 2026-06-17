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
  contractDisclaimer: string;
  updatedAt: string;
}

export interface UpdateQuoteTemplatePayload {
  name?: string;
  quote_title?: string;
  contract_disclaimer?: string;
}

export interface QuoteTemplateFormData {
  quote_title: string;
  contract_disclaimer: string;
}

export const QUOTE_TEMPLATE_FORM_DEFAULTS: QuoteTemplateFormData = {
  quote_title: "",
  contract_disclaimer: "",
};

export const QUOTE_TEMPLATE_CONTRACT_MAX_LENGTH = 500;
