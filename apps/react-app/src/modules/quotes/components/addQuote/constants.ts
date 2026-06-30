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
  show_discount: boolean;
  /** `0` = none, `1` = percent, `2` = fixed. */
  discount_type: "0" | "1" | "2";
  discount_amount: number;
  show_tax: boolean;
  tax_amount: number;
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
  show_discount: false,
  discount_type: "0",
  discount_amount: 0,
  show_tax: false,
  tax_amount: 0,
  client_message: "",
  contract_disclaimer: "",
  introduction_title: "",
  introduction_description: "",
  custom_fields: {},
};
