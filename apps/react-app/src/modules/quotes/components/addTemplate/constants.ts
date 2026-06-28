export interface AddTemplateFormData {
  name: string;
  quote_title: string;
  client_message: string;
  contract_disclaimer: string;
  introduction_title: string;
  introduction_description: string;
}

export const TEMPLATE_NAME_MAX_LENGTH = 100;
export const TEMPLATE_QUOTE_TITLE_MAX_LENGTH = 100;

export const TEMPLATE_FORM_DEFAULT_VALUES: AddTemplateFormData = {
  name: "",
  quote_title: "",
  client_message: "",
  contract_disclaimer: "",
  introduction_title: "",
  introduction_description: "",
};
