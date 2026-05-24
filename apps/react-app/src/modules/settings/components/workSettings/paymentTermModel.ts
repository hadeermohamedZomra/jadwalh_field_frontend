import { getBackendValidationErrors } from "@/utils/form-errors";

/** Payment term row as returned by work settings + payment-terms API. */
export interface WorkApiPaymentTerm {
  id: number;
  name: string;
  /** `null` for built-in terms (e.g. end of month, due upon receipt). */
  number_of_days: number | null;
  /** 1 = system / locked in UI */
  is_system: number;
}

/** Letters, numbers, and spaces (supports names like "Net 30"). */
export const PAYMENT_TERM_NAME_PATTERN = /^[\p{L}\p{N}\s]+$/u;

export function isValidPaymentTermName(name: string): boolean {
  const trimmed = name.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 100 &&
    PAYMENT_TERM_NAME_PATTERN.test(trimmed)
  );
}

function normalizeIsSystemFlag(value: unknown): 0 | 1 {
  if (value === 1 || value === true || value === "1") return 1;
  return 0;
}

/** Built-in payment terms that must not be edited or deleted in settings. */
export function isLockedPaymentTerm(
  term: Pick<WorkApiPaymentTerm, "is_system" | "number_of_days">,
): boolean {
  if (term.is_system === 1) return true;
  return term.number_of_days == null || !Number.isFinite(Number(term.number_of_days));
}

/** Normalizes payment term rows from work-settings / payment-terms API payloads. */
export function normalizePaymentTermsFromApi(raw: unknown): WorkApiPaymentTerm[] {
  if (!Array.isArray(raw)) return [];
  const rows: WorkApiPaymentTerm[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const id = Number(o.id);
    if (!Number.isFinite(id)) continue;
    const name = String(o.name ?? "").trim();
    if (!name) continue;
    const dRaw = o.number_of_days ?? o.days;
    const number_of_days =
      dRaw == null || dRaw === ""
        ? null
        : Number.isFinite(Number(dRaw))
          ? Number(dRaw)
          : null;
    const is_system =
      normalizeIsSystemFlag(o.is_system) === 1 || number_of_days == null ? 1 : 0;
    rows.push({ id, name, number_of_days, is_system });
  }
  return rows;
}

export interface PaymentTermFormFieldErrors {
  name?: string;
  days?: string;
}

function firstBackendMessage(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/** Maps Laravel validation keys for payment-term create/update to modal fields. */
export function paymentTermFieldErrorsFromBackend(
  error: unknown,
): PaymentTermFormFieldErrors {
  const apiErrors = getBackendValidationErrors(error);
  if (!apiErrors) return {};

  const name =
    firstBackendMessage(apiErrors.name) ??
    firstBackendMessage(apiErrors.payment_term_name);
  const days =
    firstBackendMessage(apiErrors.number_of_days) ??
    firstBackendMessage(apiErrors.days);

  return {
    ...(name ? { name } : {}),
    ...(days ? { days } : {}),
  };
}

export function hasPaymentTermFieldErrors(errors: PaymentTermFormFieldErrors): boolean {
  return Boolean(errors.name || errors.days);
}
