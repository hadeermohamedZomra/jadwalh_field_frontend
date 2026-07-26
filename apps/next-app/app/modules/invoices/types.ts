export interface Invoice {
  id: string;
  /** Public share / detail route identifier (preferred over sequential id). */
  uuid?: string;
  refCode: string;
  statusValue: string;
  statusLabel: string;
  serviceName: string;
  dueLabel: string;
  location: string;
  amount: string;
  totalAmount: string;
}

export interface InvoicesFilters {
  search?: string;
  status?: string;
}
