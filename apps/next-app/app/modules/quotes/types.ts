import type { StatusBadgeStatus } from "@jadwalh-field/ui";

export interface QuoteApiRow {
  uuid: string;
  quote_number: number;
  status_key: number;
  status_value: string;
  title: string;
  creation_date: string;
  address: {
    street: string;
    city: string;
    province: string;
  };
  total_amount: string;
}

export interface Quote {
  id: string;
  title: string;
  clientName: string;
  location?: string;
  street?: string;
  city?: string;
  province?: string;
  status: StatusBadgeStatus;
  statusValue: string;
  statusKey: number;
  statusLabel: string;
  createdAt: string;
  code?: string;
  amount?: string;
}

export interface QuotesFilters {
  date?: string;
  status?: string;
  search?: string;
}
