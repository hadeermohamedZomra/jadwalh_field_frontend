import type { FilterSelectOption } from "@jadwalh-field/ui";
import type { IntlShape } from "react-intl";
import type { QuotesListOverviewStats } from "./types";
import { QUOTE_RECORD_STATUS_KEY, QUOTE_STATUS_STRING_TO_KEY } from "./quote-status";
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

/** Status filter values for the quotes list (URL + toolbar; API `status[n]` ids). */
export const QuoteListStatusFilter = {
  Draft: String(QUOTE_RECORD_STATUS_KEY.Draft),
  AwaitingResponse: String(QUOTE_RECORD_STATUS_KEY.AwaitingResponse),
  ChangesRequested: String(QUOTE_RECORD_STATUS_KEY.ChangesRequested),
  Approved: String(QUOTE_RECORD_STATUS_KEY.Approved),
  Converted: String(QUOTE_RECORD_STATUS_KEY.Converted),
  Archived: String(QUOTE_RECORD_STATUS_KEY.Archived),
} as const;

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
    const normalized = trimmed.toLowerCase();
    const compact = normalized.replace(/_/g, "");
    const mapped =
      QUOTE_STATUS_STRING_TO_KEY[normalized] ??
      QUOTE_STATUS_STRING_TO_KEY[compact];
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
  ALL_STATUS_FILTER_CONFIG.filter(
    (row) =>
      row.filterValue !== QuoteListStatusFilter.Converted &&
      row.filterValue !== QuoteListStatusFilter.Archived,
  );

export function getQuoteListStatusFilterOptions(
  intl: IntlShape,
): FilterSelectOption[] {
  return ALL_STATUS_FILTER_CONFIG.map((row) => ({
    value: row.filterValue,
    label: intl.formatMessage({ id: row.labelKey }),
  }));
}

/** Overview counts derived from loaded list rows (`statusKey`), recalculated as pages load. */
export function countQuotesOverviewFromList(
  items: ReadonlyArray<{ statusKey: number }>,
): QuotesListOverviewStats {
  const stats: QuotesListOverviewStats = { ...EMPTY_QUOTES_LIST_STATS };
  for (const item of items) {
    switch (item.statusKey) {
      case QUOTE_RECORD_STATUS_KEY.Draft:
        stats.draft++;
        break;
      case QUOTE_RECORD_STATUS_KEY.AwaitingResponse:
        stats.awaiting_response++;
        break;
      case QUOTE_RECORD_STATUS_KEY.ChangesRequested:
        stats.changes_requested++;
        break;
      case QUOTE_RECORD_STATUS_KEY.Approved:
        stats.approved++;
        break;
      case QUOTE_RECORD_STATUS_KEY.Converted:
        stats.converted++;
        break;
      case QUOTE_RECORD_STATUS_KEY.Archived:
        stats.archived++;
        break;
      default:
        break;
    }
  }
  return stats;
}
