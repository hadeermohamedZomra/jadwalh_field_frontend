import type { StatusBadgeStatus } from "@jadwalh-field/ui";

/** Quote record `status_key` from GET `…/member/quotes` list rows. */
const QuoteRecordStatusKey = {
  Draft: 1,
  AwaitingResponse: 2,
  ChangesRequested: 3,
  Approved: 4,
  Converted: 5,
  Archived: 6,
  OnHold: 7,
} as const;

export const QUOTE_STATUS_STRING_TO_KEY: Record<string, number> = {
  draft: QuoteRecordStatusKey.Draft,
  awaiting_response: QuoteRecordStatusKey.AwaitingResponse,
  awaitingresponse: QuoteRecordStatusKey.AwaitingResponse,
  sent: QuoteRecordStatusKey.AwaitingResponse,
  changes_requested: QuoteRecordStatusKey.ChangesRequested,
  changesrequested: QuoteRecordStatusKey.ChangesRequested,
  approved: QuoteRecordStatusKey.Approved,
  accepted: QuoteRecordStatusKey.Approved,
  converted: QuoteRecordStatusKey.Converted,
  archived: QuoteRecordStatusKey.Archived,
  declined: QuoteRecordStatusKey.Archived,
  on_hold: QuoteRecordStatusKey.OnHold,
  onhold: QuoteRecordStatusKey.OnHold,
};

const BADGE_BY_RECORD_KEY: Record<number, StatusBadgeStatus> = {
  [QuoteRecordStatusKey.Draft]: "pending",
  [QuoteRecordStatusKey.AwaitingResponse]: "new",
  [QuoteRecordStatusKey.ChangesRequested]: "assessment_complete",
  [QuoteRecordStatusKey.Approved]: "converted",
  [QuoteRecordStatusKey.Converted]: "converted",
  [QuoteRecordStatusKey.Archived]: "archived",
  [QuoteRecordStatusKey.OnHold]: "unscheduled",
};

function pickFiniteInt(v: unknown): number | null {
  if (v == null) return null;
  const n = typeof v === "string" ? parseInt(v, 10) : Number(v);
  return Number.isFinite(n) ? n : null;
}

function resolveStatusKeyFromApi(input: {
  status_key?: unknown;
  status?: unknown;
}): number {
  const fromKey = pickFiniteInt(input.status_key);
  if (fromKey != null) return fromKey;

  const rawStatus = input.status;
  if (typeof rawStatus === "string") {
    const normalized = rawStatus.trim().toLowerCase();
    const compact = normalized.replace(/_/g, "");
    if (normalized in QUOTE_STATUS_STRING_TO_KEY) {
      return QUOTE_STATUS_STRING_TO_KEY[normalized]!;
    }
    if (compact in QUOTE_STATUS_STRING_TO_KEY) {
      return QUOTE_STATUS_STRING_TO_KEY[compact]!;
    }
  }

  const fromNumeric = pickFiniteInt(rawStatus);
  if (fromNumeric != null) return fromNumeric;

  return QuoteRecordStatusKey.Draft;
}

export function resolveQuoteStatus(input: {
  status_key?: unknown;
  status_value?: unknown;
  status?: unknown;
}): { status: StatusBadgeStatus; statusKey: number; statusLabel: string } {
  const statusKey = resolveStatusKeyFromApi(input);
  const rawLabel =
    input.status_value != null && String(input.status_value).trim() !== ""
      ? String(input.status_value).trim()
      : "—";

  return {
    status: BADGE_BY_RECORD_KEY[statusKey] ?? "pending",
    statusKey,
    statusLabel: rawLabel,
  };
}
