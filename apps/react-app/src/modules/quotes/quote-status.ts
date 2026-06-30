import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { IntlShape } from "react-intl";

/**
 * Quote `status_key` enum from the API:
 * 1 Draft · 2 Awaiting Response · 3 Changes Requested · 4 Approved · 5 Converted · 6 Archived
 */
export const QUOTE_STATUS_ENUM = {
  Draft: "مسودة",
  "Awaiting Response": "بانتظار الرد",
  "Changes Requested": "التغييرات المطلوبة",
  Approved: "موافقة",
  Converted: "تم التحويل",
  Archived: "مؤرشف",
} as const;

export const QUOTE_RECORD_STATUS_KEY = {
  Draft: QUOTE_STATUS_ENUM.Draft,
  AwaitingResponse: QUOTE_STATUS_ENUM["Awaiting Response"],
  ChangesRequested: QUOTE_STATUS_ENUM["Changes Requested"],
  Approved: QUOTE_STATUS_ENUM.Approved,
  Converted: QUOTE_STATUS_ENUM.Converted,
  Archived: QUOTE_STATUS_ENUM.Archived,
} as const;

/** Backend enum labels (Arabic / English) → `status_key`. */
export const QUOTE_STATUS_ARABIC_LABEL_TO_KEY: Record<string, number> = {
  مسودة: 1,
  "بانتظار الرد": 2,
  "التغييرات المطلوبة": 3,
  Approved: 4,
  "تم التحويل": 5,
  Archived: 6,
};

export const QUOTE_STATUS_MESSAGE_ID_BY_KEY: Record<number, string> = {
  [QUOTE_RECORD_STATUS_KEY.Draft]: "quotes.filter.status.draft",
  [QUOTE_RECORD_STATUS_KEY.AwaitingResponse]:
    "quotes.filter.status.awaitingResponse",
  [QUOTE_RECORD_STATUS_KEY.ChangesRequested]:
    "quotes.filter.status.changesRequested",
  [QUOTE_RECORD_STATUS_KEY.Approved]: "quotes.filter.status.approved",
  [QUOTE_RECORD_STATUS_KEY.Converted]: "quotes.filter.status.converted",
  [QUOTE_RECORD_STATUS_KEY.Archived]: "quotes.filter.status.archived",
};

export function getQuoteStatusMessageId(statusKey: number): string {
  return (
    QUOTE_STATUS_MESSAGE_ID_BY_KEY[statusKey] ??
    QUOTE_STATUS_MESSAGE_ID_BY_KEY[QUOTE_RECORD_STATUS_KEY.Draft]! as string
  );
}

export function formatQuoteStatusLabel(
  intl: IntlShape,
  statusKey: number,
): string {
  return intl.formatMessage({ id: getQuoteStatusMessageId(statusKey) });
}

/** Legacy URL slugs → `status_key` (backward compatibility). */
export const QUOTE_STATUS_STRING_TO_KEY: Record<string, number> = {
  draft: QUOTE_RECORD_STATUS_KEY.Draft,
  awaiting_response: QUOTE_RECORD_STATUS_KEY.AwaitingResponse,
  awaitingresponse: QUOTE_RECORD_STATUS_KEY.AwaitingResponse,
  sent: QUOTE_RECORD_STATUS_KEY.AwaitingResponse,
  changes_requested: QUOTE_RECORD_STATUS_KEY.ChangesRequested,
  changesrequested: QUOTE_RECORD_STATUS_KEY.ChangesRequested,
  approved: QUOTE_RECORD_STATUS_KEY.Approved,
  accepted: QUOTE_RECORD_STATUS_KEY.Approved,
  converted: QUOTE_RECORD_STATUS_KEY.Converted,
  archived: QUOTE_RECORD_STATUS_KEY.Archived,
  declined: QUOTE_RECORD_STATUS_KEY.Archived,
};

const BADGE_BY_RECORD_KEY: Record<number, StatusBadgeStatus> = {
  [QUOTE_RECORD_STATUS_KEY.Draft]: "pending",
  [QUOTE_RECORD_STATUS_KEY.AwaitingResponse]: "new",
  [QUOTE_RECORD_STATUS_KEY.ChangesRequested]: "assessment_complete",
  [QUOTE_RECORD_STATUS_KEY.Approved]: "converted",
  [QUOTE_RECORD_STATUS_KEY.Converted]: "converted",
  [QUOTE_RECORD_STATUS_KEY.Archived]: "archived",
};

function pickFiniteInt(v: unknown): number | null {
  if (v == null) return null;
  const n = typeof v === "string" ? parseInt(v, 10) : Number(v);
  return Number.isFinite(n) ? n : null;
}

function isKnownQuoteStatusKey(key: number): boolean {
  return key in QUOTE_STATUS_MESSAGE_ID_BY_KEY;
}

function resolveStatusKeyFromLabel(rawStatus: string): number | null {
  const trimmed = rawStatus.trim();
  if (!trimmed) return null;

  if (trimmed in QUOTE_STATUS_ARABIC_LABEL_TO_KEY) {
    return QUOTE_STATUS_ARABIC_LABEL_TO_KEY[trimmed]!;
  }

  const normalized = trimmed.toLowerCase();
  const compact = normalized.replace(/_/g, "");
  if (normalized in QUOTE_STATUS_STRING_TO_KEY) {
    return QUOTE_STATUS_STRING_TO_KEY[normalized]!;
  }
  if (compact in QUOTE_STATUS_STRING_TO_KEY) {
    return QUOTE_STATUS_STRING_TO_KEY[compact]!;
  }

  return null;
}

function resolveStatusKeyFromApi(input: {
  status_key?: unknown;
  status?: unknown;
}): number {
  const fromKey = pickFiniteInt(input.status_key);
  if (fromKey != null && isKnownQuoteStatusKey(fromKey)) return fromKey;

  const rawStatus = input.status;
  if (typeof rawStatus === "string") {
    const fromLabel = resolveStatusKeyFromLabel(rawStatus);
    if (fromLabel != null) return fromLabel;
  }

  const fromNumeric = pickFiniteInt(rawStatus);
  if (fromNumeric != null && isKnownQuoteStatusKey(fromNumeric)) {
    return fromNumeric;
  }

  return QUOTE_RECORD_STATUS_KEY.Draft;
}

export function resolveQuoteStatus(input: {
  status_key?: unknown;
  status_value?: unknown;
  status?: unknown;
}): { status: StatusBadgeStatus; statusKey: number; statusLabel: string } {
  const statusKey = resolveStatusKeyFromApi(input);

  const rawLabel =
    typeof input.status_value === "string" && input.status_value.trim() !== ""
      ? input.status_value.trim()
      : "";

  return {
    status: BADGE_BY_RECORD_KEY[statusKey] ?? "pending",
    statusKey,
    statusLabel: rawLabel,
  };
}
