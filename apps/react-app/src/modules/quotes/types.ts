import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { ClientStatus } from "../clients/types";
import type { QuoteDatePeriodFilter } from "./quote-list-filters";
import type { ClientCustomFieldViewRow } from "@/services/types";
import type { QuoteClientViewVisibility } from "./quoteClientViewVisibility";

export interface PaymentScheduleRow {
  description: string | null;
  value: number;
  monetary_value: number;
}

export interface PaymentSchedule {
  is_deposit_required: boolean;
  monetary_value: number;
  payment_schedule_description: string | null;
  payment_schedule_mode: string;
  payment_schedule_rows: PaymentScheduleRow[];
  payment_schedule_value: number;
  payment_schedule_value_type: string;
}

export interface QuoteListItem {
  id: number;
  /** UUID from the show/view API — used for Client Hub "Preview as Client" links. */
  uuid?: string;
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
  clientArabicTitle?: string;
  clientEnglishTitle?: string;
  clientTitleKey?: number;
  clientId?: number;
  sentDate?: string | null;
  clientStatus: ClientStatus;
  clientStatusKey: number;
  clientStatusLabel: string;
  propertyLine: string;
  addressLines?: string[];
  createdAt: string;
  createdDate?: string | null;
  totalAmount:  string | null;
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
  payment_schedule?: PaymentSchedule | null;
  /** From show/view API `client_view`. */
  clientView?: QuoteClientViewVisibility | null;
  /** From show/view API when status is Changes Requested. */
  requestChangeAt?: string | null;
  requestDetails?: string | null;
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
