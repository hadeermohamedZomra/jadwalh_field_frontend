import type { CustomFieldsFormMap } from "@/modules/customFields/form/customFieldFormValues";

export interface AddInvoiceFormData {
  subject: string;
  client_id: string;
  address_id: string;
  invoice_number: string;
  /** ISO date yyyy-mm-dd; empty when not set (UI shows “Date Sent”). */
  issued_date: string;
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

export const PAYMENT_TERM_OPTIONS = [
  { value: "due_on_receipt", labelKey: "invoices.form.paymentTerms.dueOnReceipt" },
  { value: "net_15", labelKey: "invoices.form.paymentTerms.net15" },
  { value: "net_30", labelKey: "invoices.form.paymentTerms.net30" },
  { value: "net_60", labelKey: "invoices.form.paymentTerms.net60" },
] as const;
