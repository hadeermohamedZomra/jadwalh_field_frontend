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

/**
 * Backend list/detail status ids (1–5).
 * 1 past due, 2 not yet due, 3 draft, 4 paid, 5 bad debt.
 */
export const INVOICE_LIST_STATUS_STRING_TO_ID: Record<string, number> = {
  awaiting_past_due: InvoiceListFilterStatusId.AwaitingPastDue,
  awaitingpastdue: InvoiceListFilterStatusId.AwaitingPastDue,
  awaiting_not_due: InvoiceListFilterStatusId.AwaitingNotDue,
  awaitingnotdue: InvoiceListFilterStatusId.AwaitingNotDue,
  draft: InvoiceListFilterStatusId.Draft,
  paid: InvoiceListFilterStatusId.Paid,
  bad_debt: InvoiceListFilterStatusId.BadDebt,
  baddebt: InvoiceListFilterStatusId.BadDebt,
};

const LIST_FILTER_BADGE: Record<number, StatusBadgeStatus> = {
  [InvoiceListFilterStatusId.AwaitingPastDue]: "overdue",
  [InvoiceListFilterStatusId.AwaitingNotDue]: "new",
  [InvoiceListFilterStatusId.Draft]: "pending",
  [InvoiceListFilterStatusId.Paid]: "converted",
  [InvoiceListFilterStatusId.BadDebt]: "archived",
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
    label.includes("paid") ||
    label.includes("مدفوع") ||
    label.includes("مدفوعة")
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
    label.includes("متأخر") ||
    label.includes("not yet due") ||
    label.includes("لم تستحق")
  );
}

function isListFilterStatusId(key: number): boolean {
  return (
    key === InvoiceListFilterStatusId.AwaitingPastDue ||
    key === InvoiceListFilterStatusId.AwaitingNotDue ||
    key === InvoiceListFilterStatusId.Draft ||
    key === InvoiceListFilterStatusId.Paid ||
    key === InvoiceListFilterStatusId.BadDebt
  );
}

/** Prefer localized status labels when they clearly identify list-filter status (1–5). */
function resolveListFilterStatusIdFromLabel(
  label: string,
): number | null {
  if (!label) return null;
  if (isBadDebtLabel(label)) return InvoiceListFilterStatusId.BadDebt;
  if (isDraftLabel(label)) return InvoiceListFilterStatusId.Draft;
  if (isPaidLabel(label)) return InvoiceListFilterStatusId.Paid;
  if (isAwaitingPaymentLabel(label)) {
    if (label.includes("past due") || label.includes("متأخر")) {
      return InvoiceListFilterStatusId.AwaitingPastDue;
    }
    return InvoiceListFilterStatusId.AwaitingNotDue;
  }
  return null;
}

function resolveStatusStringToListId(rawStatus: unknown): number | null {
  if (typeof rawStatus !== "string") return null;
  const normalized = rawStatus.trim().toLowerCase();
  const compact = normalized.replace(/_/g, "");
  if (normalized in INVOICE_LIST_STATUS_STRING_TO_ID) {
    return INVOICE_LIST_STATUS_STRING_TO_ID[normalized]!;
  }
  if (compact in INVOICE_LIST_STATUS_STRING_TO_ID) {
    return INVOICE_LIST_STATUS_STRING_TO_ID[compact]!;
  }
  return null;
}

/**
 * Normalizes API status fields to list-filter status id (1–5).
 * Resolves the conflict where legacy `InvoiceRecordStatusKey.Paid` was also 5 —
 * list enum 5 is always bad debt.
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
    if (fromKey === InvoiceListFilterStatusId.BadDebt) {
      return InvoiceListFilterStatusId.BadDebt;
    }
    if (isListFilterStatusId(fromKey)) {
      return fromKey;
    }

    if (fromKey === LegacyInvoiceRecordStatusKey.Draft) {
      return InvoiceListFilterStatusId.Draft;
    }
    if (fromKey === LegacyInvoiceRecordStatusKey.Paid) {
      if (isBadDebtLabel(label)) return InvoiceListFilterStatusId.BadDebt;
      return InvoiceListFilterStatusId.Paid;
    }
    if (
      fromKey === LegacyInvoiceRecordStatusKey.Sent ||
      fromKey === LegacyInvoiceRecordStatusKey.Viewed ||
      fromKey === LegacyInvoiceRecordStatusKey.PartiallyPaid ||
      fromKey === LegacyInvoiceRecordStatusKey.Overdue
    ) {
      if (fromKey === LegacyInvoiceRecordStatusKey.Overdue) {
        return InvoiceListFilterStatusId.AwaitingPastDue;
      }
      return InvoiceListFilterStatusId.AwaitingNotDue;
    }

    if (fromKey === 1 && isDraftLabel(label)) {
      return InvoiceListFilterStatusId.Draft;
    }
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
};

/** Overview counts derived from loaded list rows, recalculated as pages load. */
export function countInvoicesOverviewFromList(
  items: ReadonlyArray<{ statusKey: number; statusLabel?: string }>,
): InvoicesListOverviewStats {
  const stats: InvoicesListOverviewStats = { ...EMPTY_INVOICES_LIST_STATS };
  for (const item of items) {
    const key = resolveInvoiceListFilterStatusKey({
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
      default:
        break;
    }
  }
  return stats;
}
