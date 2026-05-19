import type {
  FilterMultiselectOption,
  StatusBadgeStatus,
} from "@jadwalh-field/ui";

/**
 * Default invoice status ids (adjust when backend `invoice_status_enums` is wired).
 * Matches common draft → paid flows.
 */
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
  draft: InvoiceStatusEnum.Draft,
  sent: InvoiceStatusEnum.Sent,
  viewed: InvoiceStatusEnum.Sent,
  partiallypaid: InvoiceStatusEnum.Partial,
  partially_paid: InvoiceStatusEnum.Partial,
  paid: InvoiceStatusEnum.Paid,
  overdue: InvoiceStatusEnum.Overdue,
  voided: InvoiceStatusEnum.Void,
};

export type InvoiceStatusKey =
  (typeof InvoiceStatusEnum)[keyof typeof InvoiceStatusEnum];

const LABEL_BY_KEY: Record<number, string> = {
  [InvoiceStatusEnum.Draft]: "Draft",
  [InvoiceStatusEnum.Sent]: "Sent",
  [InvoiceStatusEnum.Partial]: "Partially paid",
  [InvoiceStatusEnum.Paid]: "Paid",
  [InvoiceStatusEnum.Overdue]: "Overdue",
  [InvoiceStatusEnum.Void]: "Void",
};

const BADGE_BY_KEY: Record<number, StatusBadgeStatus> = {
  [InvoiceStatusEnum.Draft]: "pending",
  [InvoiceStatusEnum.Sent]: "new",
  [InvoiceStatusEnum.Partial]: "assessment_complete",
  [InvoiceStatusEnum.Paid]: "converted",
  [InvoiceStatusEnum.Overdue]: "overdue",
  [InvoiceStatusEnum.Void]: "archived",
};

export const INVOICE_STATUS_FILTER_OPTIONS: FilterMultiselectOption[] =
  (
    [
      InvoiceStatusEnum.Draft,
      InvoiceStatusEnum.Sent,
      InvoiceStatusEnum.Partial,
      InvoiceStatusEnum.Paid,
      InvoiceStatusEnum.Overdue,
      InvoiceStatusEnum.Void,
    ] as const
  ).map((key) => ({
    value: String(key),
    label: LABEL_BY_KEY[key],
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

  return InvoiceStatusEnum.Draft;
}

export function resolveInvoiceStatus(input: {
  status_key?: unknown;
  status_value?: unknown;
  status?: unknown;
}): { status: StatusBadgeStatus; statusKey: number; statusLabel: string } {
  const statusKey = resolveStatusKeyFromApi(input);

  const rawLabel =
    input.status_value != null && String(input.status_value).trim() !== ""
      ? String(input.status_value).trim()
      : LABEL_BY_KEY[statusKey] ?? "—";

  const badge = BADGE_BY_KEY[statusKey] ?? "new";

  return {
    status: badge,
    statusKey,
    statusLabel: rawLabel,
  };
}
