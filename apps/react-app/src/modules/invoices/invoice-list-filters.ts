import type {
  FilterMultiselectOption,
  FilterSelectOption,
} from "@jadwalh-field/ui";
import type { IntlShape } from "react-intl";
import type { InvoicesListOverviewStats } from "./types";

/** Page size for invoices list infinite scroll (`limit` query param). */
export const INVOICES_LIST_PAGE_LIMIT = 6;

/** Preset keys for due/issued date period filters (sent as API `due_date` / `issue_date`). */
export const InvoiceDatePeriodPreset = {
  All: "",
  LastWeek: "last_week",
  Last30Days: "last_30_days",
  LastMonth: "last_month",
  ThisMonth: "this_month",
  ThisYear: "this_year",
  Last12Months: "last_12_months",
  Custom: "custom",
} as const;

/** Status filter values for the invoices list (URL + UI; mapped to API `status[n]`). */
export const InvoiceListStatusFilter = {
  PastDue: "past_due",
  NotYetDue: "not_yet_due",
  Draft: "draft",
  Paid: "paid",
  BadDebt: "bad_debt",
  Verified: "verified",
  PartiallyPaid: "partially_paid",
  Canceled: "canceled",
} as const;

/**
 * Backend `invoice_filter_enum` ids for `status[n]` query params.
 * Draft → 1, Paid → 2, Bad Debt → 3, Verified → 4, Partially Paid → 5,
 * Canceled → 6, Past Due → 7, Not Yet Due → 8
 */
export const InvoiceListFilterStatusId = {
  Draft: 1,
  Paid: 2,
  BadDebt: 3,
  Verified: 4,
  PartiallyPaid: 5,
  Canceled: 6,
  AwaitingPastDue: 7,
  AwaitingNotDue: 8,
} as const;

/** Overview / toolbar slugs → backend list-filter status id. */
const INVOICE_LIST_STATUS_TO_API_ID: Record<string, number> = {
  [InvoiceListStatusFilter.PastDue]: InvoiceListFilterStatusId.AwaitingPastDue,
  [InvoiceListStatusFilter.NotYetDue]: InvoiceListFilterStatusId.AwaitingNotDue,
  [InvoiceListStatusFilter.Draft]: InvoiceListFilterStatusId.Draft,
  [InvoiceListStatusFilter.Paid]: InvoiceListFilterStatusId.Paid,
  [InvoiceListStatusFilter.BadDebt]: InvoiceListFilterStatusId.BadDebt,
  [InvoiceListStatusFilter.Verified]: InvoiceListFilterStatusId.Verified,
  [InvoiceListStatusFilter.PartiallyPaid]:
    InvoiceListFilterStatusId.PartiallyPaid,
  [InvoiceListStatusFilter.Canceled]: InvoiceListFilterStatusId.Canceled,
};

export function resolveInvoiceListStatusApiIds(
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
    const mapped = INVOICE_LIST_STATUS_TO_API_ID[trimmed];
    if (mapped != null) out.push(mapped);
  }
  return [...new Set(out)];
}

/** Backend date-period ids for `due_date` / `issue_date` query params. */
export const InvoiceDatePeriodBackend = {
  All: 1,
  LastWeek: 2,
  Last30Days: 3,
  LastMonth: 4,
  ThisMonth: 5,
  ThisYear: 6,
  Last12Months: 7,
  Custom: 8,
} as const;

const DATE_PERIOD_UI_TO_API: Record<string, number> = {
  [InvoiceDatePeriodPreset.LastWeek]: InvoiceDatePeriodBackend.LastWeek,
  [InvoiceDatePeriodPreset.Last30Days]: InvoiceDatePeriodBackend.Last30Days,
  [InvoiceDatePeriodPreset.LastMonth]: InvoiceDatePeriodBackend.LastMonth,
  [InvoiceDatePeriodPreset.ThisMonth]: InvoiceDatePeriodBackend.ThisMonth,
  [InvoiceDatePeriodPreset.ThisYear]: InvoiceDatePeriodBackend.ThisYear,
  [InvoiceDatePeriodPreset.Last12Months]: InvoiceDatePeriodBackend.Last12Months,
  [InvoiceDatePeriodPreset.Custom]: InvoiceDatePeriodBackend.Custom,
};

const DATE_PERIOD_API_TO_UI: Record<number, string> = {
  [InvoiceDatePeriodBackend.LastWeek]: InvoiceDatePeriodPreset.LastWeek,
  [InvoiceDatePeriodBackend.Last30Days]: InvoiceDatePeriodPreset.Last30Days,
  [InvoiceDatePeriodBackend.LastMonth]: InvoiceDatePeriodPreset.LastMonth,
  [InvoiceDatePeriodBackend.ThisMonth]: InvoiceDatePeriodPreset.ThisMonth,
  [InvoiceDatePeriodBackend.ThisYear]: InvoiceDatePeriodPreset.ThisYear,
  [InvoiceDatePeriodBackend.Last12Months]: InvoiceDatePeriodPreset.Last12Months,
  [InvoiceDatePeriodBackend.Custom]: InvoiceDatePeriodPreset.Custom,
};

function datePeriodUiFromUrlValue(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const asNum = Number.parseInt(trimmed, 10);
  if (!Number.isNaN(asNum) && DATE_PERIOD_API_TO_UI[asNum]) {
    return DATE_PERIOD_API_TO_UI[asNum];
  }
  return trimmed;
}

function datePeriodApiIdFromUi(period: string): number | undefined {
  const trimmed = period.trim();
  if (!trimmed) return undefined;
  const asNum = Number.parseInt(trimmed, 10);
  if (!Number.isNaN(asNum) && asNum > 0) return asNum;
  return DATE_PERIOD_UI_TO_API[trimmed];
}

export interface InvoiceDatePeriodFilter {
  period: string;
  from: string;
  to: string;
}

export const EMPTY_DATE_PERIOD_FILTER: InvoiceDatePeriodFilter = {
  period: "",
  from: "",
  to: "",
};

export function getInvoiceDatePeriodFilterOptions(
  intl: IntlShape,
): FilterSelectOption[] {
  return [
    {
      value: InvoiceDatePeriodPreset.All,
      label: intl.formatMessage({ id: "invoices.filter.datePeriod.all" }),
    },
    {
      value: InvoiceDatePeriodPreset.LastWeek,
      label: intl.formatMessage({ id: "invoices.filter.datePeriod.lastWeek" }),
    },
    {
      value: InvoiceDatePeriodPreset.Last30Days,
      label: intl.formatMessage({
        id: "invoices.filter.datePeriod.last30Days",
      }),
    },
    {
      value: InvoiceDatePeriodPreset.LastMonth,
      label: intl.formatMessage({ id: "invoices.filter.datePeriod.lastMonth" }),
    },
    {
      value: InvoiceDatePeriodPreset.ThisMonth,
      label: intl.formatMessage({ id: "invoices.filter.datePeriod.thisMonth" }),
    },
    {
      value: InvoiceDatePeriodPreset.ThisYear,
      label: intl.formatMessage({ id: "invoices.filter.datePeriod.thisYear" }),
    },
    {
      value: InvoiceDatePeriodPreset.Last12Months,
      label: intl.formatMessage({
        id: "invoices.filter.datePeriod.last12Months",
      }),
    },
    {
      value: InvoiceDatePeriodPreset.Custom,
      label: intl.formatMessage({ id: "invoices.filter.datePeriod.custom" }),
    },
  ];
}

/** Overview row + filter toolbar share the same status values and labels. */
export interface InvoiceOverviewStatusConfig {
  filterValue: string;
  labelKey: string;
  dotColor: string;
  countFromStats: (stats: InvoicesListOverviewStats) => number;
}

const OVERVIEW_STATUS_CONFIG: InvoiceOverviewStatusConfig[] = [
  {
    filterValue: InvoiceListStatusFilter.PastDue,
    labelKey: "invoices.filter.status.awaitingPastDue",
    dotColor: "#EF4444",
    countFromStats: (s) => s.past_due,
  },
  {
    filterValue: InvoiceListStatusFilter.NotYetDue,
    labelKey: "invoices.filter.status.awaitingNotDue",
    dotColor: "#EAB308",
    countFromStats: (s) => s.sent_not_due,
  },
  {
    filterValue: InvoiceListStatusFilter.Draft,
    labelKey: "invoices.filter.status.draft",
    dotColor: "#3B82F6",
    countFromStats: (s) => s.draft,
  },
  {
    filterValue: InvoiceListStatusFilter.Paid,
    labelKey: "invoices.filter.status.paid",
    dotColor: "#15803D",
    countFromStats: (s) => s.paid,
  },
  {
    filterValue: InvoiceListStatusFilter.BadDebt,
    labelKey: "invoices.filter.status.badDebt",
    dotColor: "#6B7280",
    countFromStats: (s) => s.bad_debt,
  },
  {
    filterValue: InvoiceListStatusFilter.Verified,
    labelKey: "invoices.filter.status.verified",
    dotColor: "#15803D",
    countFromStats: (s) => s.verified,
  },
  {
    filterValue: InvoiceListStatusFilter.PartiallyPaid,
    labelKey: "invoices.filter.status.partiallyPaid",
    dotColor: "#15803D",
    countFromStats: (s) => s.partially_paid,
  },
  {
    filterValue: InvoiceListStatusFilter.Canceled,
    labelKey: "invoices.filter.status.canceled",
    dotColor: "#6B7280",
    countFromStats: (s) => s.canceled,
  },
];

export function getInvoiceOverviewStatusConfig(): readonly InvoiceOverviewStatusConfig[] {
  return OVERVIEW_STATUS_CONFIG;
}

export function getInvoiceListStatusFilterOptions(
  intl: IntlShape,
): FilterMultiselectOption[] {
  return getInvoiceOverviewStatusConfig().map((row) => ({
    value: row.filterValue,
    label: intl.formatMessage({ id: row.labelKey }),
  }));
}

export function isoDateTodayLocal(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function parseDatePeriodFromSearchParams(
  periodKey: string,
  fromKey: string,
  toKey: string,
  params: URLSearchParams,
): InvoiceDatePeriodFilter {
  const period = datePeriodUiFromUrlValue(params.get(periodKey) ?? "");
  const from = params.get(fromKey) ?? "";
  const to = params.get(toKey) ?? "";
  if (period === InvoiceDatePeriodPreset.Custom) {
    const today = isoDateTodayLocal();
    return {
      period,
      from: from || today,
      to: to || today,
    };
  }
  return { period, from: "", to: "" };
}

export function writeDatePeriodToSearchParams(
  periodKey: string,
  fromKey: string,
  toKey: string,
  filter: InvoiceDatePeriodFilter,
  params: URLSearchParams,
): void {
  params.delete(periodKey);
  params.delete(fromKey);
  params.delete(toKey);
  if (!filter.period) return;
  params.set(periodKey, filter.period);
  if (filter.period === InvoiceDatePeriodPreset.Custom) {
    if (filter.from) params.set(fromKey, filter.from);
    if (filter.to) params.set(toKey, filter.to);
  }
}

export function datePeriodFilterIsActive(
  filter: InvoiceDatePeriodFilter,
): boolean {
  if (!filter.period) return false;
  if (filter.period === InvoiceDatePeriodPreset.Custom) {
    return !!(filter.from?.trim() || filter.to?.trim());
  }
  return true;
}

export function buildDatePeriodApiParams(
  prefix: "due_date" | "issue_date" | "created_date",
  filter: InvoiceDatePeriodFilter,
): Record<string, string | undefined> {
  if (!filter.period) {
    return {
      [prefix]: undefined,
      [`${prefix}_start`]: undefined,
      [`${prefix}_end`]: undefined,
    };
  }
  const apiId = datePeriodApiIdFromUi(filter.period);
  if (apiId == null) {
    return {
      [prefix]: undefined,
      [`${prefix}_start`]: undefined,
      [`${prefix}_end`]: undefined,
    };
  }
  if (apiId === InvoiceDatePeriodBackend.Custom) {
    return {
      [prefix]: String(apiId),
      [`${prefix}_start`]: filter.from?.trim() || undefined,
      [`${prefix}_end`]: filter.to?.trim() || undefined,
    };
  }
  return {
    [prefix]: String(apiId),
    [`${prefix}_start`]: undefined,
    [`${prefix}_end`]: undefined,
  };
}
