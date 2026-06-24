import type { FilterSelectOption } from "@jadwalh-field/ui";
import type { IntlShape } from "react-intl";
import type { QuotesListOverviewStats } from "./types";
import {
  buildDatePeriodApiParams,
  datePeriodFilterIsActive,
  getInvoiceDatePeriodFilterOptions,
  InvoiceDatePeriodPreset,
  parseDatePeriodFromSearchParams,
  writeDatePeriodToSearchParams,
  type InvoiceDatePeriodFilter,
} from "../invoices/invoice-list-filters";

export const QUOTES_LIST_PAGE_LIMIT = 6;

export type QuoteDatePeriodFilter = InvoiceDatePeriodFilter;

export const EMPTY_QUOTES_LIST_STATS: QuotesListOverviewStats = {
  draft: 0,
  sent: 0,
  accepted: 0,
  declined: 0,
};

export {
  buildDatePeriodApiParams,
  datePeriodFilterIsActive,
  getInvoiceDatePeriodFilterOptions as getQuoteDatePeriodFilterOptions,
  InvoiceDatePeriodPreset as QuoteDatePeriodPreset,
  parseDatePeriodFromSearchParams,
  writeDatePeriodToSearchParams,
};

/** Status filter slugs for the quotes list (URL + toolbar; mapped to API `status[n]` ids). */
export const QuoteListStatusFilter = {
  Draft: "draft",
  Sent: "sent",
  Accepted: "accepted",
  Declined: "declined",
} as const;

/**
 * Backend list-filter status ids for `status[n]` query params.
 * مسودة → 1, تم الإرسال → 2, Accepted → 3, Declined → 4
 */
const QUOTE_LIST_STATUS_TO_API_ID: Record<string, number> = {
  [QuoteListStatusFilter.Draft]: 1,
  [QuoteListStatusFilter.Sent]: 2,
  [QuoteListStatusFilter.Accepted]: 3,
  [QuoteListStatusFilter.Declined]: 4,
};

export function resolveQuoteListStatusApiIds(
  statusSlugsOrIds: string[],
): number[] {
  const out: number[] = [];
  for (const raw of statusSlugsOrIds) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const asNum = Number.parseInt(trimmed, 10);
    if (!Number.isNaN(asNum) && asNum > 0) {
      out.push(asNum);
      continue;
    }
    const mapped = QUOTE_LIST_STATUS_TO_API_ID[trimmed];
    if (mapped != null) out.push(mapped);
  }
  return [...new Set(out)];
}

interface QuoteOverviewStatusConfig {
  filterValue: string;
  labelKey: string;
  dotColor: string;
  countFromStats: (stats: QuotesListOverviewStats) => number;
}

const ALL_STATUS_FILTER_CONFIG: QuoteOverviewStatusConfig[] = [
  {
    filterValue: QuoteListStatusFilter.Draft,
    labelKey: "quotes.filter.status.draft",
    dotColor: "#3B82F6",
    countFromStats: (s) => s.draft,
  },
  {
    filterValue: QuoteListStatusFilter.Sent,
    labelKey: "quotes.filter.status.sent",
    dotColor: "#EAB308",
    countFromStats: (s) => s.sent,
  },
  {
    filterValue: QuoteListStatusFilter.Accepted,
    labelKey: "quotes.filter.status.accepted",
    dotColor: "#15803D",
    countFromStats: (s) => s.accepted,
  },
  {
    filterValue: QuoteListStatusFilter.Declined,
    labelKey: "quotes.filter.status.declined",
    dotColor: "#EF4444",
    countFromStats: (s) => s.declined,
  },
];

export const QUOTE_OVERVIEW_STATUS_ROWS: readonly QuoteOverviewStatusConfig[] =
  ALL_STATUS_FILTER_CONFIG;

export function getQuoteListStatusFilterOptionsWithCounts(
  intl: IntlShape,
  stats: QuotesListOverviewStats,
): FilterSelectOption[] {
  return ALL_STATUS_FILTER_CONFIG.map((row) => {
    const count = row.countFromStats(stats);
    const label = intl.formatMessage({ id: row.labelKey });
    return {
      value: row.filterValue,
      label: `${label} (${count})`,
    };
  });
}

export function getQuoteListStatusFilterOptions(
  intl: IntlShape,
): FilterSelectOption[] {
  return ALL_STATUS_FILTER_CONFIG.map((row) => ({
    value: row.filterValue,
    label: intl.formatMessage({ id: row.labelKey }),
  }));
}
