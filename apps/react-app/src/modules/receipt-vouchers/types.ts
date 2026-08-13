import type { Note } from "@/modules/requests/components/note/types";

export interface ReceiptVoucherListItem {
  id: number;
  voucherNumber: string;
  amount: number | null;
  amountDisplay?: string;
  currency?: string;
  clientId: number | null;
  clientName: string;
  clientTitle?: string;
  clientTitleKey?: number;
  clientFirstName?: string;
  clientLastName?: string;
  invoiceCount: number;
  issuedDate: string | null;
}

export interface ReceiptVouchersFilters {
  search: string;
  client: string;
  issueDate: {
    period: string;
    from: string;
    to: string;
  };
}

export interface VoucherInvoiceItem {
  id: number;
  invoiceNumber: string;
  invoiceTitle?: string;
  remainingBalance: number;
  distributedAmount: number;
  amountDisplay?: string;
  statusBefore: string;
  statusBeforeKey: number;
  statusAfter: string;
  statusAfterKey: number;
}

export interface ReceiptVoucherClient {
  id: number;
  titleKey: number;
  titleValue: string;
  firstName: string;
  lastName: string;
  statusKey: number;
  statusLabel: string;
}

export interface ReceiptVoucherDetail {
  id: number;
  voucherNumber: string;
  amount: number | null;
  amountDisplay?: string;
  currency?: string;
  clientId: number | null;
  clientName: string;
  client?: ReceiptVoucherClient;
  issuedDate: string | null;
  description?: string;
  notes?: Note[];
  invoices: VoucherInvoiceItem[];
}

export interface ReceiptVouchersListMeta {
  current_page: number;
  last_page: number;
  limit: number;
  total: number;
}

/** Header fields for add/edit receipt voucher form (react-hook-form). */
export interface AddReceiptVoucherFormData {
  voucher_number: string;
  description: string;
  client_id: string;
  issued_date: string;
  voucher_amount: string;
}

/** Local allocation row on the form (not RHF). */
export interface ReceiptVoucherAllocationRow {
  /** Stable row key for React lists. */
  rowId: string;
  invoiceId: number;
  invoiceNumber: string;
  invoiceTitle?: string;
  invoiceTotal: number;
  issueDate: string | null;
  invoiceBalance: number;
  distributedAmount: number;
}

/** Create/update payload — ready for backend swap. */
export interface ReceiptVoucherSavePayload {
  voucher_number: string;
  description?: string;
  client_id: number;
  client_name: string;
  client_title?: string;
  client_first_name?: string;
  client_last_name?: string;
  issued_date: string;
  amount: number;
  invoices: Array<{
    invoice_id: number;
    invoice_number: string;
    invoice_title?: string;
    invoice_total?: number;
    issue_date?: string | null;
    invoice_balance: number;
    distributed_amount: number;
  }>;
}
