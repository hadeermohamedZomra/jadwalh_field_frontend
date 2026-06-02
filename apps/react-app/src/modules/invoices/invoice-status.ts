import type {
  FilterMultiselectOption,
  StatusBadgeStatus,
} from "@jadwalh-field/ui";
import {
  badgeForInvoiceListFilterStatusKey,
  resolveInvoiceListFilterStatusKey,
} from "./invoice-list-status";

/** Invoice record `status_key` from GET `…/member/invoices/:id` (and list rows). */
export const InvoiceRecordStatusKey = {
  Draft: 1,
  Sent: 2,
  Viewed: 3,
  PartiallyPaid: 4,
  Paid: 5,
  Overdue: 6,
  Voided: 7,
} as const;

/** @deprecated Legacy 0-based keys — prefer `InvoiceRecordStatusKey`. */
export const InvoiceStatusEnum = {
  Draft: 0,
  Sent: 1,
  Partial: 2,
  Paid: 3,
  Overdue: 4,
  Void: 5,
} as const;

/** Backend `status` string values on invoice records. */
export const INVOICE_STATUS_STRING_TO_KEY: Record<string, number> = {
  draft: InvoiceRecordStatusKey.Draft,
  sent: InvoiceRecordStatusKey.Sent,
  viewed: InvoiceRecordStatusKey.Viewed,
  partiallypaid: InvoiceRecordStatusKey.PartiallyPaid,
  partially_paid: InvoiceRecordStatusKey.PartiallyPaid,
  paid: InvoiceRecordStatusKey.Paid,
  overdue: InvoiceRecordStatusKey.Overdue,
  voided: InvoiceRecordStatusKey.Voided,
};

export type InvoiceStatusKey =
  (typeof InvoiceRecordStatusKey)[keyof typeof InvoiceRecordStatusKey];

const LABEL_BY_RECORD_KEY: Record<number, string> = {
  [InvoiceRecordStatusKey.Draft]: "Draft",
  [InvoiceRecordStatusKey.Sent]: "Sent",
  [InvoiceRecordStatusKey.Viewed]: "Viewed",
  [InvoiceRecordStatusKey.PartiallyPaid]: "Partially paid",
  [InvoiceRecordStatusKey.Paid]: "Paid",
  [InvoiceRecordStatusKey.Overdue]: "Overdue",
  [InvoiceRecordStatusKey.Voided]: "Voided",
};

const BADGE_BY_RECORD_KEY: Record<number, StatusBadgeStatus> = {
  [InvoiceRecordStatusKey.Draft]: "pending",
  [InvoiceRecordStatusKey.Sent]: "new",
  [InvoiceRecordStatusKey.Viewed]: "new",
  [InvoiceRecordStatusKey.PartiallyPaid]: "assessment_complete",
  [InvoiceRecordStatusKey.Paid]: "converted",
  [InvoiceRecordStatusKey.Overdue]: "overdue",
  [InvoiceRecordStatusKey.Voided]: "archived",
};

export const INVOICE_STATUS_FILTER_OPTIONS: FilterMultiselectOption[] =
  (
    [
      InvoiceRecordStatusKey.Draft,
      InvoiceRecordStatusKey.Sent,
      InvoiceRecordStatusKey.Viewed,
      InvoiceRecordStatusKey.PartiallyPaid,
      InvoiceRecordStatusKey.Paid,
      InvoiceRecordStatusKey.Overdue,
      InvoiceRecordStatusKey.Voided,
    ] as const
  ).map((key) => ({
    value: String(key),
    label: LABEL_BY_RECORD_KEY[key],
  }));

type ApiEnumRow = {
  value?: string | number;
  key?: string | number;
  label?: string;
  name?: string;
  id?: string | number;
};

/**
 * Status filter options from `system/member/enums` when the API exposes invoice statuses.
 */
export function getInvoiceStatusFilterOptionsFromEnums(
  enums: Record<string, unknown> | undefined | null,
): FilterMultiselectOption[] {
  const raw =
    (enums?.invoice_status_enums as unknown) ??
    (enums?.invoice_status_enum as unknown);

  if (Array.isArray(raw) && raw.length > 0) {
    const opts = raw
      .filter((o: ApiEnumRow | null) => o != null)
      .map((o: ApiEnumRow) => {
        const id = o.key ?? o.value ?? o.id;
        const label = o.label ?? o.name ?? String(id ?? "");
        return { value: String(id ?? ""), label };
      })
      .filter((o) => o.value !== "");
    return opts.sort(
      (a, b) => Number(a.value) - Number(b.value) || a.label.localeCompare(b.label),
    );
  }

  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return Object.entries(raw as Record<string, number | string>)
      .map(([text, val]) => ({
        value: String(val),
        label: text.replace(/_/g, " "),
      }))
      .filter((o) => o.value !== "");
  }

  return INVOICE_STATUS_FILTER_OPTIONS;
}

function pickFiniteInt(v: unknown): number | null {
  if (v == null) return null;
  const n = typeof v === "string" ? parseInt(v, 10) : Number(v);
  return Number.isFinite(n) ? n : null;
}

function resolveStatusKeyFromApi(input: {
  status_key?: unknown;
  status_value?: unknown;
  status?: unknown;
}): number {
  const fromKey = pickFiniteInt(input.status_key);
  if (fromKey != null) return fromKey;

  const rawStatus = input.status;
  if (typeof rawStatus === "string") {
    const normalized = rawStatus.trim().toLowerCase();
    const compact = normalized.replace(/_/g, "");
    if (normalized in INVOICE_STATUS_STRING_TO_KEY) {
      return INVOICE_STATUS_STRING_TO_KEY[normalized]!;
    }
    if (compact in INVOICE_STATUS_STRING_TO_KEY) {
      return INVOICE_STATUS_STRING_TO_KEY[compact]!;
    }
  }

  const fromNumeric = pickFiniteInt(rawStatus);
  if (fromNumeric != null) return fromNumeric;

  return InvoiceRecordStatusKey.Draft;
}

export function resolveInvoiceStatus(input: {
  status_key?: unknown;
  status_value?: unknown;
  status?: unknown;
}): { status: StatusBadgeStatus; statusKey: number; statusLabel: string } {
  const listStatusKey = resolveInvoiceListFilterStatusKey(input);

  const rawLabel =
    input.status_value != null && String(input.status_value).trim() !== ""
      ? String(input.status_value).trim()
      : LABEL_BY_RECORD_KEY[listStatusKey] ??
        LABEL_BY_RECORD_KEY[resolveStatusKeyFromApi(input)] ??
        "—";

  const badge = badgeForInvoiceListFilterStatusKey(listStatusKey);

  return {
    status: badge,
    statusKey: listStatusKey,
    statusLabel: rawLabel,
  };
}
