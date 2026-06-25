import type { CustomFieldsFormMap } from "@/modules/customFields/form/customFieldFormValues";

export interface AddQuoteFormData {
  name: string;
  quote_number: string;
  /** Salesperson (team member id). */
  user_id: string;
  /** 0–5 star rating; 0 = unset. */
  opportunity_rating: number;
  client_id: string;
  property_id: string;
  client_message: string;
  contract_disclaimer: string;
  introduction_title: string;
  introduction_description: string;
  custom_fields: CustomFieldsFormMap;
}

export const QUOTE_NAME_MAX_LENGTH = 100;
export const INTRODUCTION_DESCRIPTION_MAX_LENGTH = 1000;
export const CLIENT_MESSAGE_MAX_LENGTH = 1000;
export const CONTRACT_MAX_LENGTH = 1000;

export const QUOTE_FORM_DEFAULT_VALUES: AddQuoteFormData = {
  name: "",
  quote_number: "",
  user_id: "",
  opportunity_rating: 0,
  client_id: "",
  property_id: "",
  client_message: "",
  contract_disclaimer: "",
  introduction_title: "",
  introduction_description: "",
  custom_fields: {},
};
