import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { InvoicesListOverviewStats } from "./types";
import { InvoiceListFilterStatusId } from "./invoice-list-filters";

/** Legacy record keys (1–7) — kept local to avoid circular imports with invoice-status. */
const LegacyInvoiceRecordStatusKey = {
  Draft: 1,
  Sent: 2,
  Viewed: 3,
  PartiallyPaid: 4,
  Paid: 5,
  Overdue: 6,
  Voided: 7,
} as const;

/** Invoice record `status_key` 1–6 matches `invoice_filter_enum` 1–6. */
const INVOICE_RECORD_STATUS_KEY_MAX = 6;

export const INVOICE_LIST_STATUS_STRING_TO_ID: Record<string, number> = {
  draft: InvoiceListFilterStatusId.Draft,
  paid: InvoiceListFilterStatusId.Paid,
  bad_debt: InvoiceListFilterStatusId.BadDebt,
  baddebt: InvoiceListFilterStatusId.BadDebt,
  verified: InvoiceListFilterStatusId.Verified,
  partially_paid: InvoiceListFilterStatusId.PartiallyPaid,
  partiallypaid: InvoiceListFilterStatusId.PartiallyPaid,
  canceled: InvoiceListFilterStatusId.Canceled,
  cancelled: InvoiceListFilterStatusId.Canceled,
  past_due: InvoiceListFilterStatusId.AwaitingPastDue,
  pastdue: InvoiceListFilterStatusId.AwaitingPastDue,
  awaiting_past_due: InvoiceListFilterStatusId.AwaitingPastDue,
  awaitingpastdue: InvoiceListFilterStatusId.AwaitingPastDue,
  not_yet_due: InvoiceListFilterStatusId.AwaitingNotDue,
  notyetdue: InvoiceListFilterStatusId.AwaitingNotDue,
  awaiting_not_due: InvoiceListFilterStatusId.AwaitingNotDue,
  awaitingnotdue: InvoiceListFilterStatusId.AwaitingNotDue,
};

const LIST_FILTER_BADGE: Record<number, StatusBadgeStatus> = {
  [InvoiceListFilterStatusId.Draft]: "pending",
  [InvoiceListFilterStatusId.Paid]: "converted",
  [InvoiceListFilterStatusId.BadDebt]: "archived",
  [InvoiceListFilterStatusId.Verified]: "converted",
  [InvoiceListFilterStatusId.PartiallyPaid]: "converted",
  [InvoiceListFilterStatusId.Canceled]: "canceled",
  [InvoiceListFilterStatusId.AwaitingPastDue]: "overdue",
  [InvoiceListFilterStatusId.AwaitingNotDue]: "new",
};

function pickFiniteInt(v: unknown): number | null {
  if (v == null) return null;
  const n = typeof v === "string" ? parseInt(v, 10) : Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function normalizeStatusLabel(label: string | undefined): string {
  return (label ?? "").trim().toLowerCase();
}

function isDraftLabel(label: string): boolean {
  return label.includes("draft") || label.includes("مسودة");
}

function isPaidLabel(label: string): boolean {
  return (
    label.includes("paid") &&
    !label.includes("partially") &&
    !label.includes("جزئ")
  );
}

function isBadDebtLabel(label: string): boolean {
  return (
    label.includes("bad debt") ||
    label.includes("bad_debt") ||
    label.includes("ديون معدومة") ||
    label.includes("معدومة")
  );
}

function isAwaitingPaymentLabel(label: string): boolean {
  return (
    label.includes("awaiting") ||
    label.includes("بانتظار الدفع") ||
    label.includes("past due") ||
    label.includes("overdue") ||
    label.includes("متأخر") ||
    label.includes("not yet due") ||
    label.includes("لم تستحق")
  );
}

function isVerifiedLabel(label: string): boolean {
  return (
    label.includes("verified") ||
    label.includes("موثقة") ||
    label.includes("موثق")
  );
}

function isPartiallyPaidLabel(label: string): boolean {
  return (
    label.includes("partially paid") ||
    label.includes("partially_paid") ||
    label.includes("مدفوعة جزئياً") ||
    label.includes("جزئياً")
  );
}

function isCanceledLabel(label: string): boolean {
  return (
    label.includes("canceled") ||
    label.includes("cancelled") ||
    label.includes("ملغاة") ||
    label.includes("ملغي")
  );
}

function isListFilterStatusId(key: number): boolean {
  return (
    key === InvoiceListFilterStatusId.Draft ||
    key === InvoiceListFilterStatusId.Paid ||
    key === InvoiceListFilterStatusId.BadDebt ||
    key === InvoiceListFilterStatusId.Verified ||
    key === InvoiceListFilterStatusId.PartiallyPaid ||
    key === InvoiceListFilterStatusId.Canceled ||
    key === InvoiceListFilterStatusId.AwaitingPastDue ||
    key === InvoiceListFilterStatusId.AwaitingNotDue
  );
}

/** Prefer localized status labels when they clearly identify list-filter status (1–8). */
function resolveListFilterStatusIdFromLabel(label: string): number | null {
  if (!label) return null;
  if (isBadDebtLabel(label)) return InvoiceListFilterStatusId.BadDebt;
  if (isDraftLabel(label)) return InvoiceListFilterStatusId.Draft;
  if (isPartiallyPaidLabel(label)) return InvoiceListFilterStatusId.PartiallyPaid;
  if (isPaidLabel(label)) return InvoiceListFilterStatusId.Paid;
  if (isVerifiedLabel(label)) return InvoiceListFilterStatusId.Verified;
  if (isCanceledLabel(label)) return InvoiceListFilterStatusId.Canceled;
  if (isAwaitingPaymentLabel(label)) {
    if (
      label.includes("past due") ||
      label.includes("overdue") ||
      label.includes("متأخر")
    ) {
      return InvoiceListFilterStatusId.AwaitingPastDue;
    }
    return InvoiceListFilterStatusId.AwaitingNotDue;
  }
  return null;
}

function resolveStatusStringToListId(rawStatus: unknown): number | null {
  if (typeof rawStatus !== "string") return null;
  const normalized = rawStatus.trim().toLowerCase();
  const compact = normalized.replace(/_/g, "").replace(/\s+/g, "");
  if (normalized in INVOICE_LIST_STATUS_STRING_TO_ID) {
    return INVOICE_LIST_STATUS_STRING_TO_ID[normalized]!;
  }
  if (compact in INVOICE_LIST_STATUS_STRING_TO_ID) {
    return INVOICE_LIST_STATUS_STRING_TO_ID[compact]!;
  }
  return null;
}

function resolveLegacyRecordStatusKeyToListFilter(
  fromKey: number,
  label: string,
): number | null {
  switch (fromKey) {
    case LegacyInvoiceRecordStatusKey.Draft:
      return InvoiceListFilterStatusId.Draft;
    case LegacyInvoiceRecordStatusKey.Sent:
    case LegacyInvoiceRecordStatusKey.Viewed:
      return InvoiceListFilterStatusId.AwaitingNotDue;
    case LegacyInvoiceRecordStatusKey.PartiallyPaid:
      return InvoiceListFilterStatusId.PartiallyPaid;
    case LegacyInvoiceRecordStatusKey.Paid:
      if (isBadDebtLabel(label)) return InvoiceListFilterStatusId.BadDebt;
      return InvoiceListFilterStatusId.Paid;
    case LegacyInvoiceRecordStatusKey.Overdue:
      return InvoiceListFilterStatusId.AwaitingPastDue;
    case LegacyInvoiceRecordStatusKey.Voided:
      return InvoiceListFilterStatusId.Canceled;
    default:
      return null;
  }
}

/**
 * Normalizes API status fields to `invoice_filter_enum` id (1–8).
 * Record `status_key` 1–6 matches filter ids 1–6; awaiting payment uses 7–8.
 */
export function resolveInvoiceListFilterStatusKey(input: {
  status_key?: unknown;
  status_value?: unknown;
  status?: unknown;
}): number {
  const fromStatusString = resolveStatusStringToListId(input.status);
  if (fromStatusString != null) return fromStatusString;

  const fromKey = pickFiniteInt(input.status_key);
  const label = normalizeStatusLabel(
    input.status_value != null ? String(input.status_value) : undefined,
  );

  const fromLabel = resolveListFilterStatusIdFromLabel(label);
  if (fromLabel != null) return fromLabel;

  if (fromKey != null) {
    if (
      fromKey >= 1 &&
      fromKey <= INVOICE_RECORD_STATUS_KEY_MAX &&
      !isAwaitingPaymentLabel(label)
    ) {
      return fromKey;
    }

    if (isListFilterStatusId(fromKey)) {
      return fromKey;
    }

    const fromLegacy = resolveLegacyRecordStatusKeyToListFilter(fromKey, label);
    if (fromLegacy != null) return fromLegacy;
  }

  const fromNumericStatus = pickFiniteInt(input.status);
  if (fromNumericStatus != null && isListFilterStatusId(fromNumericStatus)) {
    return fromNumericStatus;
  }

  if (fromKey != null && fromKey > 0) return fromKey;

  return InvoiceListFilterStatusId.Draft;
}

export function badgeForInvoiceListFilterStatusKey(
  listStatusKey: number,
): StatusBadgeStatus {
  return LIST_FILTER_BADGE[listStatusKey] ?? "new";
}

const EMPTY_INVOICES_LIST_STATS: InvoicesListOverviewStats = {
  past_due: 0,
  sent_not_due: 0,
  draft: 0,
  awaiting_all: 0,
  paid: 0,
  bad_debt: 0,
  verified: 0,
  partially_paid: 0,
  canceled: 0,
};

/** Overview counts derived from loaded list rows, recalculated as pages load. */
export function countInvoicesOverviewFromList(
  items: ReadonlyArray<{ statusKey: number; statusLabel?: string }>,
): InvoicesListOverviewStats {
  const stats: InvoicesListOverviewStats = { ...EMPTY_INVOICES_LIST_STATS };
  for (const item of items) {
    const key = isListFilterStatusId(item.statusKey)
      ? item.statusKey
      : resolveInvoiceListFilterStatusKey({
          status_key: item.statusKey,
          status_value: item.statusLabel,
        });
    switch (key) {
      case InvoiceListFilterStatusId.AwaitingPastDue:
        stats.past_due++;
        break;
      case InvoiceListFilterStatusId.AwaitingNotDue:
        stats.sent_not_due++;
        break;
      case InvoiceListFilterStatusId.Draft:
        stats.draft++;
        break;
      case InvoiceListFilterStatusId.Paid:
        stats.paid++;
        break;
      case InvoiceListFilterStatusId.BadDebt:
        stats.bad_debt++;
        break;
      case InvoiceListFilterStatusId.Verified:
        stats.verified++;
        break;
      case InvoiceListFilterStatusId.PartiallyPaid:
        stats.partially_paid++;
        break;
      case InvoiceListFilterStatusId.Canceled:
        stats.canceled++;
        break;
      default:
        break;
    }
  }
  return stats;
}
