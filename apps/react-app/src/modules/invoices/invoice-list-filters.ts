import type { FilterMultiselectOption, FilterSelectOption } from "@jadwalh-field/ui";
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
  AwaitingPastDue: "awaiting_past_due",
  AwaitingNotDue: "awaiting_not_due",
  AwaitingAll: "awaiting_all",
  Draft: "draft",
  Paid: "paid",
  BadDebt: "bad_debt",
} as const;

/** Backend invoice status ids for list `status[n]` query params. */
export const InvoiceBackendListStatus = {
  Draft: 1,
  Sent: 2,
  Viewed: 3,
  PartiallyPaid: 4,
  Paid: 5,
  Overdue: 6,
  Voided: 7,
} as const;

/**
 * Overview / toolbar slugs → backend status id(s).
 * Awaiting buckets map to the closest invoice statuses; `awaiting_all` expands.
 */
const INVOICE_LIST_STATUS_TO_API_ID: Record<string, number | readonly number[]> =
  {
    [InvoiceListStatusFilter.AwaitingPastDue]: InvoiceBackendListStatus.Overdue,
    [InvoiceListStatusFilter.AwaitingNotDue]: InvoiceBackendListStatus.Sent,
    [InvoiceListStatusFilter.AwaitingAll]: [
      InvoiceBackendListStatus.Sent,
      InvoiceBackendListStatus.Viewed,
      InvoiceBackendListStatus.PartiallyPaid,
      InvoiceBackendListStatus.Overdue,
    ],
    [InvoiceListStatusFilter.Draft]: InvoiceBackendListStatus.Draft,
    [InvoiceListStatusFilter.Paid]: InvoiceBackendListStatus.Paid,
    [InvoiceListStatusFilter.BadDebt]: InvoiceBackendListStatus.Voided,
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
    if (mapped == null) continue;
    if (typeof mapped === "number") out.push(mapped);
    else out.push(...mapped);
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
    filterValue: InvoiceListStatusFilter.AwaitingPastDue,
    labelKey: "invoices.filter.status.awaitingPastDue",
    dotColor: "#EF4444",
    countFromStats: (s) => s.past_due,
  },
  {
    filterValue: InvoiceListStatusFilter.AwaitingNotDue,
    labelKey: "invoices.filter.status.awaitingNotDue",
    dotColor: "#EAB308",
    countFromStats: (s) => s.sent_not_due,
  },
  {
    filterValue: InvoiceListStatusFilter.AwaitingAll,
    labelKey: "invoices.filter.status.awaitingAll",
    dotColor: "#F59E0B",
    countFromStats: (s) => s.awaiting_all,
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

export function datePeriodFilterIsActive(filter: InvoiceDatePeriodFilter): boolean {
  if (!filter.period) return false;
  if (filter.period === InvoiceDatePeriodPreset.Custom) {
    return !!(filter.from?.trim() || filter.to?.trim());
  }
  return true;
}

export function buildDatePeriodApiParams(
  prefix: "due_date" | "issue_date",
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
