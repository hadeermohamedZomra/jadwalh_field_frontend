export interface ReceiptVoucherListItem {
  id: number;
  voucherNumber: string;
  amount: number | null;
  amountDisplay?: string;
  currency?: string;
  clientId: number | null;
  clientName: string;
  clientTitle?: string;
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

export interface ReceiptVouchersListMeta {
  current_page: number;
  last_page: number;
  limit: number;
  total: number;
}
