import type { WorkApiPaymentTerm } from "@/modules/settings/components/workSettings/paymentTermModel";
import type { WorkSettingsApiInvoices } from "@/services/work-settings-service";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Local calendar date as `yyyy-MM-dd`. */
export function isoDateToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseIsoDate(iso: string): Date | null {
  const v = iso.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(v)) return null;
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function addCalendarDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

function endOfCalendarMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

function normalizeTermName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Built-in “Custom date” payment term — due date is entered manually on the invoice form. */
export function isCustomDatePaymentTermLabel(name: string): boolean {
  const normalized = normalizeTermName(name);
  return (
    normalized === "custom date" ||
    normalized === "custom due date" ||
    normalized.includes("custom date") ||
    normalized.includes("custom due") ||
    normalized.includes("تاريخ مخصص") ||
    normalized.includes("موعد مخصص") ||
    normalized.includes("تاريخ استحقاق")
  );
}

export function isCustomDatePaymentTerm(
  term: Pick<WorkApiPaymentTerm, "id" | "name"> | undefined,
): boolean {
  if (!term) return false;
  return isCustomDatePaymentTermLabel(term.name);
}

export function isCustomDatePaymentTermId(
  termId: number | null | undefined,
  catalog: ReadonlyArray<{ id: number; name: string }> | undefined,
): boolean {
  if (termId == null || termId <= 0 || !catalog?.length) return false;
  const term = catalog.find((row) => row.id === termId);
  return isCustomDatePaymentTerm(term);
}

export function findPaymentTermByFormValue(
  formValue: string,
  catalog: ReadonlyArray<{ id: number; name: string }> | undefined,
): Pick<WorkApiPaymentTerm, "id" | "name"> | undefined {
  const trimmed = formValue.trim();
  if (!trimmed || !catalog?.length) return undefined;
  const asId = Number.parseInt(trimmed, 10);
  if (Number.isFinite(asId) && catalog.some((t) => t.id === asId)) {
    return catalog.find((t) => t.id === asId);
  }
  const exact = catalog.find((t) => t.name.trim() === trimmed);
  if (exact) return exact;
  const normalized = normalizeTermName(trimmed);
  return catalog.find((t) => normalizeTermName(t.name) === normalized);
}

export function isCustomDatePaymentTermFormValue(
  formValue: string,
  catalog: ReadonlyArray<{ id: number; name: string }> | undefined,
): boolean {
  if (isCustomDatePaymentTermLabel(formValue)) return true;
  return isCustomDatePaymentTerm(findPaymentTermByFormValue(formValue, catalog));
}

/** True when the invoice form should treat the payment term as “Custom date”. */
export function isInvoiceCustomDatePaymentTermSelected(input: {
  paymentTermsFormValue: string;
  catalog?: ReadonlyArray<{ id: number; name: string }>;
  stalePaymentTermLabel?: string | null;
  editPaymentTermId?: number | null;
}): boolean {
  if (
    isCustomDatePaymentTermFormValue(
      input.paymentTermsFormValue,
      input.catalog,
    )
  ) {
    return true;
  }
  const staleLabel = input.stalePaymentTermLabel?.trim();
  if (staleLabel && isCustomDatePaymentTermLabel(staleLabel)) {
    return true;
  }
  return isCustomDatePaymentTermId(input.editPaymentTermId, input.catalog);
}

function isCommercialClientFlag(value: unknown): boolean {
  return value === 1 || value === true || value === "1";
}

/** Work-settings default payment term for residential vs commercial clients. */
export function resolveSettingsDefaultPaymentTermId(
  invoicesSettings: WorkSettingsApiInvoices | undefined,
  isCommercialClient: boolean,
  catalogFallback?: ReadonlyArray<{ id: number; name: string }>,
): number | null {
  const embeddedTerms = invoicesSettings?.payment_terms ?? [];
  const terms =
    embeddedTerms.length > 0 ? embeddedTerms : (catalogFallback ?? []);
  if (terms.length === 0) return null;

  let configuredId = isCommercialClient
    ? invoicesSettings?.default_commercial_term_id
    : invoicesSettings?.default_residential_term_id;

  if (
    configuredId == null ||
    configuredId <= 0 ||
    !terms.some((term) => term.id === configuredId)
  ) {
    configuredId = terms[0]!.id;
  }

  return configuredId ?? null;
}

/** Reads `default_payment_term_id` from GET …/member/clients/list row. */
export function readClientDefaultPaymentTermIdFromListItem(
  client: {
    default_payment_term_id?: number | null;
    defaultPaymentTermId?: number | null;
  } | null | undefined,
): number | null {
  if (client == null) return null;
  const raw = client.default_payment_term_id ?? client.defaultPaymentTermId;
  if (raw == null) return null;
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return Math.trunc(raw);
  }
  if (typeof raw === "string" && raw.trim() !== "") {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return null;
}

export function isCommercialClientFromListItem(
  client: {
    is_company?: number | boolean;
    isCompany?: number | boolean;
    company_name?: string | null;
  } | null | undefined,
): boolean {
  if (client == null) return false;
  if (isCommercialClientFromApi(client as Record<string, unknown>)) return true;
  return Boolean(client.company_name?.trim());
}

/**
 * Payment term **name** for the invoice form after client selection:
 * client `default_payment_term_id` when set and in catalog, else Work Settings default.
 */
export function resolvePaymentTermNameForClientChange(input: {
  clientDefaultPaymentTermId?: number | null;
  invoicesSettings: WorkSettingsApiInvoices | undefined;
  isCommercialClient: boolean;
  catalog: ReadonlyArray<{ id: number; name: string }>;
}): string | null {
  const termId = resolveInvoiceDefaultPaymentTermId(input);
  if (termId == null) return null;
  const term = input.catalog.find((row) => row.id === termId);
  return term?.name.trim() || null;
}

/**
 * Default payment term for a new invoice: client override when present in catalog,
 * otherwise Work Settings default (residential / commercial).
 */
export function resolveInvoiceDefaultPaymentTermId(input: {
  clientDefaultPaymentTermId?: number | null;
  invoicesSettings: WorkSettingsApiInvoices | undefined;
  isCommercialClient: boolean;
  catalog: ReadonlyArray<{ id: number; name: string }>;
}): number | null {
  const clientTermId = input.clientDefaultPaymentTermId;
  if (
    clientTermId != null &&
    clientTermId > 0 &&
    input.catalog.some((term) => term.id === clientTermId)
  ) {
    return clientTermId;
  }
  return resolveSettingsDefaultPaymentTermId(
    input.invoicesSettings,
    input.isCommercialClient,
    input.catalog,
  );
}

/**
 * True when “Set as default for this client” should be shown.
 * Hidden when the selected term is the Work Settings default, already the
 * client default, or not in the payment-terms catalog.
 */
export function shouldShowSavePaymentTermForClientOption(input: {
  paymentTermsFormValue: string;
  settingsDefaultPaymentTermId: number | null;
  clientDefaultPaymentTermId?: number | null;
  catalog?: ReadonlyArray<{ id: number; name: string }>;
}): boolean {
  const trimmed = input.paymentTermsFormValue.trim();
  if (!trimmed || input.settingsDefaultPaymentTermId == null) return false;

  const selected = findPaymentTermByFormValue(trimmed, input.catalog);
  if (selected == null) return false;

  if (selected.id === input.settingsDefaultPaymentTermId) return false;

  const clientDefaultId = input.clientDefaultPaymentTermId;
  if (
    clientDefaultId != null &&
    clientDefaultId > 0 &&
    selected.id === clientDefaultId
  ) {
    return false;
  }

  return true;
}

/** Client-level payment term override when the API exposes it. */
export function readClientPaymentTermIdFromApi(
  client: Record<string, unknown> | null | undefined,
): number | null {
  if (client == null) return null;
  for (const key of [
    "payment_term_id",
    "payment_term_key",
    "default_payment_term_id",
  ] as const) {
    const raw = client[key];
    if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
      return Math.trunc(raw);
    }
    if (typeof raw === "string" && raw.trim() !== "") {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  const nested = client.payment_term;
  if (nested != null && typeof nested === "object" && !Array.isArray(nested)) {
    const nestedId = (nested as Record<string, unknown>).id;
    if (typeof nestedId === "number" && Number.isFinite(nestedId) && nestedId > 0) {
      return Math.trunc(nestedId);
    }
  }
  return null;
}

export function resolveEffectiveClientDefaultPaymentTermId(input: {
  invoicesSettings: WorkSettingsApiInvoices | undefined;
  isCommercialClient: boolean;
  clientPaymentTermId?: number | null;
  catalogFallback?: ReadonlyArray<{ id: number; name: string }>;
}): number | null {
  return (
    input.clientPaymentTermId ??
    resolveSettingsDefaultPaymentTermId(
      input.invoicesSettings,
      input.isCommercialClient,
      input.catalogFallback,
    )
  );
}

export function isCommercialClientFromApi(
  client: Record<string, unknown> | null | undefined,
): boolean {
  if (client == null) return false;
  return isCommercialClientFlag(client.is_company ?? client.isCompany);
}

/**
 * Computes invoice due date from issued/sent date and a payment term.
 * Supports built-in labels (Net 7, end of month, etc.) and `number_of_days` from API.
 */
export function computeDueDateFromPaymentTerm(
  issueDateIso: string,
  term: WorkApiPaymentTerm | undefined,
): string {
  const issue =
    parseIsoDate(issueDateIso) ?? parseIsoDate(isoDateToday()) ?? new Date();
  if (!term) return toIsoDate(issue);

  const name = normalizeTermName(term.name);

  if (
    name.includes("due upon receipt") ||
    name.includes("due on receipt") ||
    term.number_of_days === 0
  ) {
    return toIsoDate(issue);
  }

  if (name.includes("end of next month")) {
    const nextMonth = new Date(issue.getFullYear(), issue.getMonth() + 1, 1);
    return toIsoDate(endOfCalendarMonth(nextMonth));
  }

  if (name.includes("end of the month") || name.includes("end of month")) {
    return toIsoDate(endOfCalendarMonth(issue));
  }

  const netMatch = name.match(/^net\s*(\d+)$/);
  const days =
    netMatch != null
      ? Number.parseInt(netMatch[1]!, 10)
      : term.number_of_days != null && Number.isFinite(term.number_of_days)
        ? term.number_of_days
        : 0;

  if (days > 0) {
    return toIsoDate(addCalendarDays(issue, days));
  }

  return toIsoDate(issue);
}
