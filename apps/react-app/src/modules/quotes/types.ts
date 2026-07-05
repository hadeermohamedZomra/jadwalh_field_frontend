import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { ClientStatus } from "../clients/types";
import type { QuoteDatePeriodFilter } from "./quote-list-filters";
import type { ClientCustomFieldViewRow } from "@/services/types";

export interface QuoteListItem {
  id: number;
  status: StatusBadgeStatus;
  statusKey: number;
  statusLabel: string;
  quoteTitle?: string;
  quoteNumber?: string;
  clientName: string;
  clientCompanyName?: string;
  clientFirstName?: string;
  clientLastName?: string;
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
  /** Pre-formatted balance from list API (e.g. `174.87 SAR`). */
  balanceDisplay?: string;
  balanceAmount?: number | null;
  subtotalAmount?: number | null;
  discountAmount?: number | null;
  vatAmount?: number | null;
  depositAmount?: number | null;
  clientEmail?: string;
  salesPersonId?: number;
  salesPerson?: string | null;
  /** From show/view API `custom_fields[]`. */
  customFields?: ClientCustomFieldViewRow[];
}

export interface QuotesFilters {
  search: string;
  date: QuoteDatePeriodFilter;
  status: string;
  salesperson: string;
}

export interface QuotesListOverviewStats {
  draft: number;
  awaiting_response: number;
  changes_requested: number;
  approved: number;
  converted: number;
  archived: number;
}

export interface QuotesListMetrics {
  conversion_rate?: string;
  conversion_rate_delta?: string;
  sent?: string;
  sent_delta?: string;
  converted?: string;
  converted_delta?: string;
}
