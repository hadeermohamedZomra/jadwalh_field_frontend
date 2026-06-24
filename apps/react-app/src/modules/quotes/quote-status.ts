import type { StatusBadgeStatus } from "@jadwalh-field/ui";

/** Quote record `status_key` from GET `…/member/quotes` list rows. */
const QuoteRecordStatusKey = {
  Draft: 1,
  Sent: 2,
  Accepted: 3,
  Declined: 4,
} as const;

export const QUOTE_STATUS_STRING_TO_KEY: Record<string, number> = {
  draft: QuoteRecordStatusKey.Draft,
  sent: QuoteRecordStatusKey.Sent,
  accepted: QuoteRecordStatusKey.Accepted,
  declined: QuoteRecordStatusKey.Declined,
  // Legacy aliases from older API payloads
  awaiting_response: QuoteRecordStatusKey.Sent,
  awaitingresponse: QuoteRecordStatusKey.Sent,
  approved: QuoteRecordStatusKey.Accepted,
  converted: QuoteRecordStatusKey.Accepted,
  changes_requested: QuoteRecordStatusKey.Declined,
  changesrequested: QuoteRecordStatusKey.Declined,
  archived: QuoteRecordStatusKey.Declined,
  on_hold: QuoteRecordStatusKey.Draft,
  onhold: QuoteRecordStatusKey.Draft,
};

const BADGE_BY_RECORD_KEY: Record<number, StatusBadgeStatus> = {
  [QuoteRecordStatusKey.Draft]: "pending",
  [QuoteRecordStatusKey.Sent]: "new",
  [QuoteRecordStatusKey.Accepted]: "converted",
  [QuoteRecordStatusKey.Declined]: "archived",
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
