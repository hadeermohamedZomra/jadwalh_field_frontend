import type {
  QuoteListItem,
  QuotesListMetrics,
  QuotesListOverviewStats,
} from "./types";
import { QuoteListStatusFilter } from "./quote-list-filters";
import { QuoteRecordStatusKey } from "./quote-status";

/** Toggle mock list data until `GET …/member/quotes` is available. */
export const USE_QUOTES_DUMMY_DATA = true;

export const DUMMY_QUOTES_METRICS: QuotesListMetrics = {
  conversion_rate: "10%",
  conversion_rate_delta: "+2%",
  sent: "12 SAR",
  sent_delta: "+210%",
  converted: "12 SAR",
  converted_delta: "+210%",
};

const STATUS_SLUG_BY_KEY: Record<number, string> = {
  [QuoteRecordStatusKey.Draft]: QuoteListStatusFilter.Draft,
  [QuoteRecordStatusKey.AwaitingResponse]: QuoteListStatusFilter.AwaitingResponse,
  [QuoteRecordStatusKey.ChangesRequested]: QuoteListStatusFilter.ChangesRequested,
  [QuoteRecordStatusKey.Approved]: QuoteListStatusFilter.Approved,
  [QuoteRecordStatusKey.Converted]: QuoteListStatusFilter.Converted,
  [QuoteRecordStatusKey.Archived]: QuoteListStatusFilter.Archived,
  [QuoteRecordStatusKey.OnHold]: QuoteListStatusFilter.OnHold,
};

function buildQuote(partial: QuoteListItem): QuoteListItem {
  return partial;
}

export const DUMMY_QUOTES: QuoteListItem[] = [
  buildQuote({
    id: 1001,
    status: "pending",
    statusKey: QuoteRecordStatusKey.Draft,
    statusLabel: "Draft",
    quoteTitle: "Kitchen renovation estimate",
    clientName: "Ahmed Al-Rashid",
    clientTitle: "Mr.",
    clientTitleKey: 1,
    clientId: 101,
    clientStatus: "active",
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "12 King Fahd Road, Riyadh",
    createdAt: "2026-03-01",
    createdDate: "2026-03-01",
    totalAmount: 4850,
    totalDisplay: "4,850.00 SAR",
    salesPersonId: 1,
    salesPerson: "Sara Al-Mutairi",
  }),
  buildQuote({
    id: 1002,
    status: "new",
    statusKey: QuoteRecordStatusKey.AwaitingResponse,
    statusLabel: "Awaiting response",
    quoteTitle: "Annual HVAC maintenance",
    clientName: "Fatima Hassan",
    clientTitle: "Ms.",
    clientTitleKey: 2,
    clientId: 102,
    clientStatus: "lead",
    clientStatusKey: 0,
    clientStatusLabel: "Lead",
    propertyLine: "45 Al Olaya St, Riyadh",
    createdAt: "2026-02-28",
    createdDate: "2026-02-28",
    totalAmount: 2200,
    totalDisplay: "2,200.00 SAR",
    salesPersonId: 2,
    salesPerson: "Omar Al-Qahtani",
  }),
  buildQuote({
    id: 1003,
    status: "assessment_complete",
    statusKey: QuoteRecordStatusKey.ChangesRequested,
    statusLabel: "Changes requested",
    quoteTitle: "Office deep cleaning package",
    clientName: "Khalid Trading Co.",
    clientTitleKey: 0,
    clientId: 103,
    clientStatus: "client",
    clientStatusKey: 2,
    clientStatusLabel: "Client",
    propertyLine: "Industrial Area, Dammam",
    createdAt: "2026-02-25",
    createdDate: "2026-02-25",
    totalAmount: 8900,
    totalDisplay: "8,900.00 SAR",
    salesPersonId: 1,
    salesPerson: "Sara Al-Mutairi",
  }),
  buildQuote({
    id: 1004,
    status: "converted",
    statusKey: QuoteRecordStatusKey.Approved,
    statusLabel: "Approved",
    quoteTitle: "Landscape design — Phase 1",
    clientName: "Noura Al-Saud",
    clientTitle: "Mrs.",
    clientTitleKey: 3,
    clientId: 104,
    clientStatus: "active",
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "Villa 8, Al Nakheel, Jeddah",
    createdAt: "2026-02-20",
    createdDate: "2026-02-20",
    totalAmount: 15750,
    totalDisplay: "15,750.00 SAR",
    salesPersonId: 3,
    salesPerson: "Layla Al-Harbi",
  }),
  buildQuote({
    id: 1005,
    status: "unscheduled",
    statusKey: QuoteRecordStatusKey.OnHold,
    statusLabel: "On hold",
    quoteTitle: "Electrical rewiring — Block B",
    clientName: "Mohammed Al-Farsi",
    clientTitleKey: 0,
    clientId: 105,
    clientStatus: "active",
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    propertyLine: "Block B, Al Malaz, Riyadh",
    createdAt: "2026-02-18",
    createdDate: "2026-02-18",
    totalAmount: 6200,
    totalDisplay: "6,200.00 SAR",
    salesPersonId: 2,
    salesPerson: "Omar Al-Qahtani",
  }),
  buildQuote({
    id: 1006,
    status: "converted",
    statusKey: QuoteRecordStatusKey.Converted,
    statusLabel: "Converted",
    quoteTitle: "Plumbing repair — emergency",
    clientName: "Reem Al-Dossary",
    clientTitle: "Ms.",
    clientTitleKey: 2,
    clientId: 106,
    clientStatus: "client",
    clientStatusKey: 2,
    clientStatusLabel: "Client",
    propertyLine: "22 Prince Sultan Rd, Khobar",
    createdAt: "2026-02-15",
    createdDate: "2026-02-15",
    totalAmount: 1850,
    totalDisplay: "1,850.00 SAR",
    salesPersonId: 1,
    salesPerson: "Sara Al-Mutairi",
  }),
  buildQuote({
    id: 1007,
    status: "archived",
    statusKey: QuoteRecordStatusKey.Archived,
    statusLabel: "Archived",
    quoteTitle: "Window installation — cancelled",
    clientName: "Youssef Al-Malki",
    clientTitleKey: 0,
    clientId: 107,
    clientStatus: "archived",
    clientStatusKey: 3,
    clientStatusLabel: "Archived",
    propertyLine: "7 Al Urubah Rd, Riyadh",
    createdAt: "2026-01-30",
    createdDate: "2026-01-30",
    totalAmount: 3400,
    totalDisplay: "3,400.00 SAR",
    salesPersonId: 3,
    salesPerson: "Layla Al-Harbi",
  }),
  buildQuote({
    id: 1008,
    status: "new",
    statusKey: QuoteRecordStatusKey.AwaitingResponse,
    statusLabel: "Awaiting response",
    quoteTitle: "Pool maintenance contract",
    clientName: "Hala Investments",
    clientTitleKey: 0,
    clientId: 108,
    clientStatus: "lead",
    clientStatusKey: 0,
    clientStatusLabel: "Lead",
    propertyLine: "2 addresses",
    addressLines: ["North Compound, Riyadh", "South Tower, Riyadh"],
    createdAt: "2026-02-10",
    createdDate: "2026-02-10",
    totalAmount: 12000,
    totalDisplay: "12,000.00 SAR",
    salesPersonId: 2,
    salesPerson: "Omar Al-Qahtani",
  }),
];

export function computeDummyQuoteStats(
  quotes: QuoteListItem[],
): QuotesListOverviewStats {
  const countByKey = (key: number) =>
    quotes.filter((q) => q.statusKey === key).length;

  return {
    draft: countByKey(QuoteRecordStatusKey.Draft),
    awaiting_response: countByKey(QuoteRecordStatusKey.AwaitingResponse),
    changes_requested: countByKey(QuoteRecordStatusKey.ChangesRequested),
    approved: countByKey(QuoteRecordStatusKey.Approved),
    converted: countByKey(QuoteRecordStatusKey.Converted),
    archived: countByKey(QuoteRecordStatusKey.Archived),
    on_hold: countByKey(QuoteRecordStatusKey.OnHold),
  };
}

export const DUMMY_QUOTES_STATS = computeDummyQuoteStats(DUMMY_QUOTES);

export interface DummyQuotesFilterInput {
  search?: string;
  status?: string;
  salesperson?: string;
}

export function filterDummyQuotes(
  quotes: QuoteListItem[],
  filters: DummyQuotesFilterInput,
): QuoteListItem[] {
  const search = filters.search?.trim().toLowerCase() ?? "";
  const statusSlug = filters.status?.trim() ?? "";
  const salespersonId = Number(filters.salesperson);

  return quotes.filter((quote) => {
    if (statusSlug) {
      const expectedKey = Object.entries(STATUS_SLUG_BY_KEY).find(
        ([, slug]) => slug === statusSlug,
      )?.[0];
      if (expectedKey != null && quote.statusKey !== Number(expectedKey)) {
        return false;
      }
    }

    if (Number.isFinite(salespersonId) && salespersonId > 0) {
      if (quote.salesPersonId !== salespersonId) return false;
    }

    if (!search) return true;

    const haystack = [
      quote.clientName,
      quote.clientTitle,
      quote.quoteTitle,
      quote.propertyLine,
      quote.statusLabel,
      quote.salesPerson,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(search);
  });
}
