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
  awaiting_response: 0,
  changes_requested: 0,
  approved: 0,
  converted: 0,
  archived: 0,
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
  AwaitingResponse: "awaiting_response",
  ChangesRequested: "changes_requested",
  Approved: "approved",
  Converted: "converted",
  Archived: "archived",
} as const;

/**
 * Backend list-filter status ids for `status` query params.
 * Draft → 1, Awaiting response → 2, Changes requested → 3,
 * Approved → 4, Converted → 5, Archived → 6
 */
const QUOTE_LIST_STATUS_TO_API_ID: Record<string, number> = {
  [QuoteListStatusFilter.Draft]: 1,
  [QuoteListStatusFilter.AwaitingResponse]: 2,
  [QuoteListStatusFilter.ChangesRequested]: 3,
  [QuoteListStatusFilter.Approved]: 4,
  [QuoteListStatusFilter.Converted]: 5,
  [QuoteListStatusFilter.Archived]: 6,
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
    filterValue: QuoteListStatusFilter.AwaitingResponse,
    labelKey: "quotes.filter.status.awaitingResponse",
    dotColor: "#EAB308",
    countFromStats: (s) => s.awaiting_response,
  },
  {
    filterValue: QuoteListStatusFilter.ChangesRequested,
    labelKey: "quotes.filter.status.changesRequested",
    dotColor: "#F97316",
    countFromStats: (s) => s.changes_requested,
  },
  {
    filterValue: QuoteListStatusFilter.Approved,
    labelKey: "quotes.filter.status.approved",
    dotColor: "#15803D",
    countFromStats: (s) => s.approved,
  },
  {
    filterValue: QuoteListStatusFilter.Converted,
    labelKey: "quotes.filter.status.converted",
    dotColor: "#15803D",
    countFromStats: (s) => s.converted,
  },
  {
    filterValue: QuoteListStatusFilter.Archived,
    labelKey: "quotes.filter.status.archived",
    dotColor: "#6B7280",
    countFromStats: (s) => s.archived,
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
