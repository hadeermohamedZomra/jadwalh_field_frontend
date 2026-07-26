import type { CustomFieldsFormMap } from "@/modules/customFields/form/customFieldFormValues";

/** `0` = none (omit from API); `1` = percent; `2` = fixed amount. */
export type InvoiceDiscountType = "0" | "1" | "2";

/** Mirrors backend `invoice_type_enum` (integer values). */
export const InvoiceTypeEnum = {
  SimplifiedVatInvoice: 1,
  VatInvoice: 2,
} as const;

export type InvoiceType =
  (typeof InvoiceTypeEnum)[keyof typeof InvoiceTypeEnum];

export interface AddInvoiceFormData {
  subject: string;
  client_id: string;
  /** Backend `invoice_type_enum`: `1` Simplified Vat Invoice, `2` Vat Invoice. */
  type: InvoiceType;
  /** Client property ids — one when picked from dropdown; unique ids from linked jobs. */
  address_ids: string[];
  /** Linked jobs from the jobs popup (form-only; sent as `jobs_with_visits`). */
  job_id: string;
  invoice_number: string;
  /** ISO date yyyy-mm-dd; empty uses sent/today date on save. */
  issued_date: string;
  /** ISO date yyyy-mm-dd; used when payment term is “Custom date”. */
  due_date: string;
  /** Team member id (sales person), same as jobs form `user_id`. */
  user_id: string;
  payment_terms: string;
  /** When true, save the selected payment term as this client's default. */
  set_payment_term_as_default: boolean;
  custom_fields: CustomFieldsFormMap;
  contract_disclaimer: string;
  show_discount: boolean;
  discount_type: InvoiceDiscountType;
  show_tax: boolean;
  /** Discount value (amount or percent depending on `discount_type`). */
  discount_amount: number;
  /** Selected tax rate id from settings. */
  tax_amount: number;
  show_client_message_block: boolean;
  client_message: string;
  /** When true, show the contract / disclaimer card (otherwise hidden until added from “Add section”). */
  show_contract_block: boolean;
}

export const SUBJECT_MAX_LENGTH = 100;
export const CLIENT_MESSAGE_MAX_LENGTH = 1000;
export const CONTRACT_MAX_LENGTH = 1000;
