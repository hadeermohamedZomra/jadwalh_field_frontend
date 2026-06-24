import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { ClientStatus } from "../clients/types";
import type { QuoteDatePeriodFilter } from "./quote-list-filters";

export interface QuoteListItem {
  id: number;
  status: StatusBadgeStatus;
  statusKey: number;
  statusLabel: string;
  quoteTitle?: string;
  clientName: string;
  clientTitle?: string;
  clientTitleKey?: number;
  clientId?: number;
  clientStatus: ClientStatus;
  clientStatusKey: number;
  clientStatusLabel: string;
  propertyLine: string;
  addressLines?: string[];
  createdAt: string;
  createdDate?: string | null;
  totalAmount: number | null;
  totalDisplay?: string;
  clientEmail?: string;
  salesPersonId?: number;
  salesPerson?: string | null;
}

export interface QuotesFilters {
  search: string;
  date: QuoteDatePeriodFilter;
  status: string;
  salesperson: string;
}

export interface QuotesListOverviewStats {
  draft: number;
  sent: number;
  accepted: number;
  declined: number;
}

export interface QuotesListMetrics {
  conversion_rate?: string;
  conversion_rate_delta?: string;
  sent?: string;
  sent_delta?: string;
  converted?: string;
  converted_delta?: string;
}
