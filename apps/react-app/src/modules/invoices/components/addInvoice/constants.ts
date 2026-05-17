import type { CustomFieldsFormMap } from "@/modules/customFields/form/customFieldFormValues";

export interface AddInvoiceFormData {
  subject: string;
  client_id: string;
  address_id: string;
  /** Optional link to a job (sent as `job_id`). */
  job_id: string;
  invoice_number: string;
  /** ISO date yyyy-mm-dd; empty when not set (UI shows “Date Sent”). */
  issued_date: string;
  /** ISO date yyyy-mm-dd; required for create (`due_date`). */
  due_date: string;
  payment_terms: string;
  custom_fields: CustomFieldsFormMap;
  contract_disclaimer: string;
  show_discount: boolean;
  show_tax: boolean;
  discount_amount: number;
  tax_amount: number;
  show_client_message_block: boolean;
  client_message: string;
  /** When true, show the contract / disclaimer card (otherwise hidden until added from “Add section”). */
  show_contract_block: boolean;
}
