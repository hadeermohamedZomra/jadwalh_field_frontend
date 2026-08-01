export interface CreditNoteListItem {
  id: number;
  creditNoteNumber: string;
  issueDate: string | null;
  invoiceId: number | null;
  invoiceNumber: string;
  clientId: number | null;
  clientName: string;
  clientTitle?: string;
  clientTitleKey?: number;
  clientFirstName?: string;
  clientLastName?: string;
  amount: number | null;
  amountDisplay?: string;
  currency?: string;
}

export interface CreditNotesFilters {
  search: string;
  client: string;
  issueDate: {
    period: string;
    from: string;
    to: string;
  };
}

export interface CreditNotesListMeta {
  current_page: number;
  last_page: number;
  limit: number;
  total: number;
}
