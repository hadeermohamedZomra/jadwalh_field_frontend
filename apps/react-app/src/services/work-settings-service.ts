/**
 * Work settings — GET `…/member/settings/work` → `{ data: { quotes, jobs, invoices, statements } }`.
 * PUT sends `multipart/form-data` with flat keys (`has_quotes_reminder`, `arrival_window`, `billing_history_sort`, …).
 * Payment terms CRUD — `…/member/settings/payment-terms` (POST JSON, PUT multipart, DELETE).
 */

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { WorkApiPaymentTerm } from "@/modules/settings/components/workSettings/paymentTermModel";
import { normalizePaymentTermsFromApi } from "@/modules/settings/components/workSettings/paymentTermModel";
import { getBackendErrorMessage } from "@/utils/form-errors";

const workSettingsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/work`;

const paymentTermsListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/payment-terms`;

const paymentTermItemUrl = (id: string | number) =>
  `${paymentTermsListUrl()}/${encodeURIComponent(String(id))}`;

export interface WorkSettingsCustomVisitTitleTemplate {
  label: string;
  value: string;
}

export interface WorkSettingsApiJobs {
  arrival_window_key: number;
  arrival_window_value: string;
  arrival_window_style_key: number;
  arrival_window_style_value: string;
  calendar_visit_title: string;
  custom_visit_title_templates: WorkSettingsCustomVisitTitleTemplate[];
}

export interface WorkSettingsApiInvoices {
  invoice_subject: string;
  use_quote_or_job_title: number;
  default_residential_term_id: number;
  default_commercial_term_id: number;
  reassign_incomplete_invoice_reminders: number;
  assigned_user_ids: number[];
  payment_terms: WorkApiPaymentTerm[];
}

export interface WorkSettingsApiQuotes {
  has_quotes_reminder: number;
  quotes_reminder_days: number;
  contract_disclaimer?: string;
}

export interface WorkSettingsApiStatements {
  billing_history_sort_key: number;
  billing_history_sort_value: string;
  contract_disclaimer: string;
}

/** Inner `data` object from GET/PUT work settings. */
export interface WorkSettingsApiData {
  quotes: WorkSettingsApiQuotes;
  jobs: WorkSettingsApiJobs;
  invoices: WorkSettingsApiInvoices;
  statements: WorkSettingsApiStatements;
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

/**
 * Backend `arrival_window` integer (Arabic UI labels in product copy).
 * 0 بدون, 1 15 دقيقة, 2 30 دقيقة, 3 ساعة واحدة, 4 ساعتين, 5 ثلاث ساعات, 6 أربع ساعات.
 */
export const ARRIVAL_WINDOW_API = {
  none: 0,
  _15m: 1,
  _30m: 2,
  _1h: 3,
  _2h: 4,
  _3h: 5,
  _4h: 6,
} as const;

/** Backend `arrival_window_style`: 0 بعد وقت البدء, 1 قبل وقت البدء */
export const ARRIVAL_WINDOW_STYLE_API = {
  afterStart: 0,
  beforeStart: 1,
} as const;

const ARRIVAL_WINDOW_VALUE_BY_KEY: Record<number, string> = {
  0: "None",
  1: "15m",
  2: "30m",
  3: "1h",
  4: "2h",
  5: "3h",
  6: "4h",
};

const ARRIVAL_WINDOW_STYLE_VALUE_BY_KEY: Record<number, string> = {
  0: "Add window after",
  1: "Center window on start time",
};

function readFiniteNumber(
  obj: Record<string, unknown>,
  ...keys: string[]
): number | undefined {
  for (const k of keys) {
    if (!(k in obj)) continue;
    const raw = obj[k];
    if (raw === "" || raw == null) continue;
    const n = Number(raw);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function readTrimmedString(
  obj: Record<string, unknown>,
  key: string,
): string | undefined {
  if (!(key in obj)) return undefined;
  const s = String(obj[key] ?? "").trim();
  return s;
}

function readFiniteInt01(
  obj: Record<string, unknown>,
  ...keys: string[]
): 0 | 1 | undefined {
  const n = readFiniteNumber(obj, ...keys);
  if (n === 0 || n === 1) return n;
  return undefined;
}

function mergeQuotesFromFlat(
  root: Record<string, unknown>,
  quotes: WorkSettingsApiQuotes,
): WorkSettingsApiQuotes {
  let q = { ...quotes };
  const has = readFiniteInt01(root, "has_quotes_reminder");
  if (has !== undefined) {
    q = { ...q, has_quotes_reminder: has };
  }
  const days = readFiniteNumber(root, "quotes_reminder_days");
  if (days !== undefined && Number.isFinite(days) && days >= 0) {
    q = { ...q, quotes_reminder_days: Math.trunc(days) };
  }
  if ("quote_contract_disclaimer" in root) {
    q = {
      ...q,
      contract_disclaimer: String(root.quote_contract_disclaimer ?? "").slice(
        0,
        MAX_CONTRACT_DISCLAIMER_LEN,
      ),
    };
  }
  return q;
}

function mergeStatementsFromFlat(
  root: Record<string, unknown>,
  statements: WorkSettingsApiStatements,
): WorkSettingsApiStatements {
  let s = { ...statements };
  const sortKey = readFiniteNumber(
    root,
    "billing_history_sort",
    "billing_history_sort_key",
  );
  if (sortKey !== undefined && Number.isFinite(sortKey)) {
    s = { ...s, billing_history_sort_key: Math.trunc(sortKey) };
  }
  if ("contract_disclaimer" in root) {
    s = { ...s, contract_disclaimer: String(root.contract_disclaimer ?? "") };
  }
  const sortVal = readTrimmedString(root, "billing_history_sort_value");
  if (sortVal !== undefined) {
    s = { ...s, billing_history_sort_value: sortVal };
  }
  return s;
}

/** Merge flat `data.*` fields when the API omits nested `jobs` / `invoices`. */
function applyFlatWorkSettingsFromDataRoot(
  root: Record<string, unknown>,
  jobs: WorkSettingsApiJobs,
  invoices: WorkSettingsApiInvoices,
): { jobs: WorkSettingsApiJobs; invoices: WorkSettingsApiInvoices } {
  let j = { ...jobs };
  let inv = { ...invoices };

  const aw = readFiniteNumber(root, "arrival_window", "arrival_window_key");
  if (aw !== undefined && aw >= 0 && aw <= 6) {
    j = {
      ...j,
      arrival_window_key: aw,
      arrival_window_value: ARRIVAL_WINDOW_VALUE_BY_KEY[aw] ?? "None",
    };
  }

  const aws = readFiniteInt01(
    root,
    "arrival_window_style",
    "arrival_window_style_key",
  );
  if (aws !== undefined) {
    j = {
      ...j,
      arrival_window_style_key: aws,
      arrival_window_style_value:
        ARRIVAL_WINDOW_STYLE_VALUE_BY_KEY[aws] ?? j.arrival_window_style_value,
    };
  }

  const visitTitle = readTrimmedString(root, "calendar_visit_title");
  if (visitTitle !== undefined) {
    j = { ...j, calendar_visit_title: visitTitle };
  }

  const invSubject = readTrimmedString(root, "invoice_subject");
  if (invSubject !== undefined) {
    inv = { ...inv, invoice_subject: invSubject };
  }

  const uq = readFiniteNumber(root, "use_quote_or_job_title");
  if (uq !== undefined && (uq === 0 || uq === 1)) {
    inv = { ...inv, use_quote_or_job_title: uq };
  }

  const resTerm = readFiniteNumber(root, "default_residential_term_id");
  if (resTerm !== undefined && Number.isFinite(resTerm)) {
    inv = { ...inv, default_residential_term_id: resTerm };
  }

  const comTerm = readFiniteNumber(root, "default_commercial_term_id");
  if (comTerm !== undefined && Number.isFinite(comTerm)) {
    inv = { ...inv, default_commercial_term_id: comTerm };
  }

  const reassign = readFiniteNumber(
    root,
    "reassign_incomplete_invoice_reminders",
  );
  if (reassign !== undefined && (reassign === 0 || reassign === 1)) {
    inv = { ...inv, reassign_incomplete_invoice_reminders: reassign };
  }

  return { jobs: j, invoices: inv };
}

const MAX_VISIT_TITLE_LEN = 500;
const MAX_INVOICE_SUBJECT_LEN = 100;
const MAX_CONTRACT_DISCLAIMER_LEN = 500;

/** Letters (Latin + Arabic), digits, and spaces only — no special characters. */
export const INVOICE_SUBJECT_PATTERN = /^[a-zA-Z0-9\u0600-\u06FF\s]*$/;

const INVOICE_SUBJECT_DISALLOWED_CHARS = /[^a-zA-Z0-9\u0600-\u06FF\s]/g;

export function sanitizeInvoiceSubjectInput(raw: string): string {
  return String(raw ?? "")
    .replace(INVOICE_SUBJECT_DISALLOWED_CHARS, "")
    .slice(0, MAX_INVOICE_SUBJECT_LEN);
}

/** Syncfusion `input` runs every keystroke; sync DOM when chars are stripped. */
export function syncInvoiceSubjectInputToDom(
  args: { value?: string; event?: Event },
): string {
  const raw = String(args.value ?? "");
  const sanitized = sanitizeInvoiceSubjectInput(raw);
  if (sanitized !== raw) {
    const target = args.event?.target;
    if (target instanceof HTMLInputElement) {
      target.value = sanitized;
    }
  }
  return sanitized;
}

/** Coerce quotes + trim lengths before PUT (server-aligned). */
export function normalizeWorkSettingsForSubmit(
  v: WorkSettingsApiData,
): WorkSettingsApiData {
  const hasQ = v.quotes.has_quotes_reminder === 1 ? 1 : 0;
  let qDays = Math.trunc(Number(v.quotes.quotes_reminder_days));
  if (!Number.isFinite(qDays)) qDays = 3;
  if (hasQ === 1) {
    qDays = Math.min(365, Math.max(1, qDays));
  } else {
    qDays = Math.min(365, Math.max(0, qDays));
  }

  return {
    ...v,
    quotes: {
      has_quotes_reminder: hasQ,
      quotes_reminder_days: qDays,
    },
    jobs: {
      ...v.jobs,
      calendar_visit_title: String(v.jobs.calendar_visit_title ?? "").slice(
        0,
        MAX_VISIT_TITLE_LEN,
      ),
    },
    invoices: {
      ...v.invoices,
      invoice_subject: sanitizeInvoiceSubjectInput(v.invoices.invoice_subject),
    },
    statements: {
      ...v.statements,
      contract_disclaimer: String(
        v.statements.contract_disclaimer ?? "",
      ).slice(0, MAX_CONTRACT_DISCLAIMER_LEN),
    },
  };
}

export function defaultWorkSettingsApiData(): WorkSettingsApiData {
  return {
    quotes: {
      has_quotes_reminder: 1,
      quotes_reminder_days: 3,
    },
    jobs: {
      arrival_window_key: 0,
      arrival_window_value: "None",
      arrival_window_style_key: 0,
      arrival_window_style_value: "Add window after",
      calendar_visit_title: "{{CLIENT_NAME}} - {{JOB_TITLE}}",
      custom_visit_title_templates: [],
    },
    invoices: {
      invoice_subject: "For Services Rendered",
      use_quote_or_job_title: 0,
      default_residential_term_id: 0,
      default_commercial_term_id: 0,
      reassign_incomplete_invoice_reminders: 0,
      assigned_user_ids: [],
      payment_terms: [],
    },
    statements: {
      billing_history_sort_key: 0,
      billing_history_sort_value: "",
      contract_disclaimer: "",
    },
  };
}

/** Read `data` from API body; shallow-merge with defaults for missing sections. */
export function extractWorkSettingsData(body: unknown): WorkSettingsApiData {
  const defaults = defaultWorkSettingsApiData();
  if (body == null || typeof body !== "object") return defaults;
  const root = body as { data?: unknown };
  const inner = root.data;
  if (inner == null || typeof inner !== "object" || Array.isArray(inner)) {
    return defaults;
  }
  const d = inner as Partial<WorkSettingsApiData>;
  const innerLoose = inner as Record<string, unknown>;
  let q = { ...defaults.quotes, ...(d.quotes ?? {}) };
  let stm = { ...defaults.statements, ...(d.statements ?? {}) };
  q = mergeQuotesFromFlat(innerLoose, q);
  stm = mergeStatementsFromFlat(innerLoose, stm);

  let j = { ...defaults.jobs, ...(d.jobs ?? {}) };
  let inv = { ...defaults.invoices, ...(d.invoices ?? {}) };
  const mergedFlat = applyFlatWorkSettingsFromDataRoot(innerLoose, j, inv);
  j = mergedFlat.jobs;
  inv = mergedFlat.invoices;

  const invLoose = inv as Record<string, unknown>;
  const assigned_user_ids = normalizeAssignedUserIdsFromApi(invLoose);

  const invoicesOut: WorkSettingsApiInvoices = {
    ...inv,
    assigned_user_ids,
    payment_terms: normalizePaymentTermsFromApi(inv.payment_terms),
  };
  delete (invoicesOut as unknown as Record<string, unknown>).assigned_user_id;

  const hasQuotesR = Number(q.has_quotes_reminder) === 1 ? 1 : 0;
  let quoteDays = Number.isFinite(Number(q.quotes_reminder_days))
    ? Math.trunc(Number(q.quotes_reminder_days))
    : defaults.quotes.quotes_reminder_days;
  if (hasQuotesR === 1) {
    quoteDays = Math.min(365, Math.max(1, quoteDays));
  } else {
    quoteDays = Math.min(365, Math.max(0, quoteDays));
  }

  let invoicesOutMut: WorkSettingsApiInvoices = invoicesOut;
  const termsList = invoicesOutMut.payment_terms;
  if (termsList.length > 0) {
    const firstId = termsList[0]!.id;
    const resOk = termsList.some(
      (t) => t.id === invoicesOutMut.default_residential_term_id,
    );
    const comOk = termsList.some(
      (t) => t.id === invoicesOutMut.default_commercial_term_id,
    );
    if (
      !resOk ||
      invoicesOutMut.default_residential_term_id === 0
    ) {
      invoicesOutMut = {
        ...invoicesOutMut,
        default_residential_term_id: firstId,
      };
    }
    if (
      !comOk ||
      invoicesOutMut.default_commercial_term_id === 0
    ) {
      invoicesOutMut = {
        ...invoicesOutMut,
        default_commercial_term_id: firstId,
      };
    }
  }

  const quoteContractDisclaimer = String(
    (d.quotes as { contract_disclaimer?: string } | undefined)
      ?.contract_disclaimer ??
      q.contract_disclaimer ??
      "",
  ).slice(0, MAX_CONTRACT_DISCLAIMER_LEN);

  return {
    quotes: {
      has_quotes_reminder: hasQuotesR,
      quotes_reminder_days: quoteDays,
      ...(quoteContractDisclaimer
        ? { contract_disclaimer: quoteContractDisclaimer }
        : {}),
    },
    jobs: {
      ...j,
      custom_visit_title_templates: Array.isArray(
        j.custom_visit_title_templates,
      )
        ? j.custom_visit_title_templates
        : defaults.jobs.custom_visit_title_templates,
    },
    invoices: invoicesOutMut,
    statements: {
      ...stm,
      contract_disclaimer: String(stm.contract_disclaimer ?? "").slice(
        0,
        MAX_CONTRACT_DISCLAIMER_LEN,
      ),
    },
  };
}

/** Prefer `assigned_user_ids`; accept legacy `assigned_user_id` from older responses. */
function normalizeAssignedUserIdsFromApi(
  inv: Record<string, unknown>,
): number[] {
  const arr = inv.assigned_user_ids;
  if (Array.isArray(arr)) {
    const ids = arr
      .map((x) => Number(x))
      .filter((n) => Number.isFinite(n) && n > 0);
    return [...new Set(ids)];
  }
  const single = inv.assigned_user_id;
  if (single != null && single !== "" && single !== 0 && single !== "0") {
    const n = Number(single);
    if (Number.isFinite(n) && n > 0) return [n];
  }
  return [];
}

/** Map one payment term object from API / mutation response. */
export function paymentTermFromApiRecord(
  o: Record<string, unknown>,
): WorkApiPaymentTerm | null {
  const normalized = normalizePaymentTermsFromApi([o]);
  return normalized[0] ?? null;
}

function termFromPaymentTermMutationResponse(
  body: unknown,
): WorkApiPaymentTerm | null {
  const r = asRecord(body);
  const inner =
    r.data != null && typeof r.data === "object" && !Array.isArray(r.data)
      ? asRecord(r.data)
      : r;
  return paymentTermFromApiRecord(inner);
}

/**
 * Flat `multipart/form-data` body for work settings PUT (matches backend field names).
 * Example: `arrival_window`, `assigned_user_ids[0]`, …
 */
export function buildWorkSettingsFormData(values: WorkSettingsApiData): FormData {
  const fd = new FormData();
  const { quotes, jobs, invoices, statements } = values;

  fd.append("has_quotes_reminder", String(quotes.has_quotes_reminder));
  fd.append("quotes_reminder_days", String(quotes.quotes_reminder_days));

  fd.append("arrival_window", String(jobs.arrival_window_key));
  fd.append("arrival_window_style", String(jobs.arrival_window_style_key));
  fd.append("calendar_visit_title", jobs.calendar_visit_title ?? "");
  fd.append("invoice_subject", invoices.invoice_subject ?? "");
  fd.append("use_quote_or_job_title", String(invoices.use_quote_or_job_title));
  fd.append(
    "default_residential_term_id",
    String(invoices.default_residential_term_id),
  );
  fd.append(
    "default_commercial_term_id",
    String(invoices.default_commercial_term_id),
  );
  fd.append(
    "reassign_incomplete_invoice_reminders",
    String(invoices.reassign_incomplete_invoice_reminders),
  );

  for (let i = 0; i < invoices.assigned_user_ids.length; i += 1) {
    fd.append(
      `assigned_user_ids[${i}]`,
      String(invoices.assigned_user_ids[i]),
    );
  }

  fd.append(
    "billing_history_sort",
    String(statements.billing_history_sort_key),
  );
  fd.append("contract_disclaimer", statements.contract_disclaimer ?? "");

  return fd;
}

async function sendWorkSettingsPut(values: WorkSettingsApiData): Promise<unknown> {
  const fd = buildWorkSettingsFormData(normalizeWorkSettingsForSubmit(values));
  const { data } = await instance.post<{ data?: unknown }>(
    `${workSettingsUrl()}?_method=PUT`,
    fd,
  );
  return data;
}

export function useGetWorkSettings() {
  return useQuery({
    queryKey: ["settings", "work-settings"],
    queryFn: async () => {
      const { data } = await instance.get<unknown>(workSettingsUrl());
      return extractWorkSettingsData(data);
    },
    enabled: !!getAuthTenant(),
  });
}

/** Matches `useUpdateWorkSettings` — use with `useIsMutating` for header loading UI. */
export const WORK_SETTINGS_UPDATE_MUTATION_KEY = [
  "settings",
  "work-settings",
  "update",
] as const;

export function useUpdateWorkSettings() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [...WORK_SETTINGS_UPDATE_MUTATION_KEY],
    mutationFn: async (values: WorkSettingsApiData) => {
      await sendWorkSettingsPut(values);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["settings", "work-settings"],
      });
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
    onError: (error: unknown) => {
      toast.error(getBackendErrorMessage(error));
    },
  });
}

// --- Payment terms (`member/settings/payment-terms`) ---

export interface CreatePaymentTermBody {
  name: string;
  number_of_days: number;
}

export async function getPaymentTerms(): Promise<WorkApiPaymentTerm[]> {
  const { data } = await instance.get<{ data: WorkApiPaymentTerm[] }>(paymentTermsListUrl());
  return normalizePaymentTermsFromApi(data.data);
}


export async function createPaymentTerm(
  body: CreatePaymentTermBody,
): Promise<WorkApiPaymentTerm> {
  const { data } = await instance.post<unknown>(paymentTermsListUrl(), body);
  const row = termFromPaymentTermMutationResponse(data);
  if (!row) {
    throw new Error("Invalid payment term response");
  }
  return row;
}

export async function updatePaymentTerm(
  id: string | number,
  body: { name: string; number_of_days: number },
): Promise<WorkApiPaymentTerm | undefined> {
  const { data } = await instance.put<unknown>(paymentTermItemUrl(id), body);
  const row = termFromPaymentTermMutationResponse(data);
  return row ?? undefined;
}

export async function deletePaymentTerm(id: string | number): Promise<void> {
  await instance.delete(paymentTermItemUrl(id));
}


export function useGetPaymentTerms() {
  return useQuery({
    queryKey: ["settings", "payment-terms"],
    queryFn: async () => {
      const data = await getPaymentTerms();
      return data as unknown as WorkApiPaymentTerm[];
    },
    enabled: !!getAuthTenant(),
  }) as { data: WorkApiPaymentTerm[] };
}
export function useCreatePaymentTerm() {
  const intl = useIntl();
  return useMutation({
    mutationFn: createPaymentTerm,
    onSuccess: () => {
      toast.success(
        intl.formatMessage({
          id: "settings.workSettings.paymentTerms.savedSuccessfully",
        }),
      );
    },
  });
}

export function useUpdatePaymentTerm() {
  const intl = useIntl();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string | number;
      name: string;
      number_of_days: number;
    }) => updatePaymentTerm(id, body),
    onSuccess: () => {
      toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
  });
}

export function useDeletePaymentTerm() {
  const intl = useIntl();
  return useMutation({
    mutationFn: deletePaymentTerm,
    onSuccess: () => {
      toast.success(intl.formatMessage({ id: "deletedSuccessfully" }));
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      toast.error(
        msg ||
          intl.formatMessage({
            id: "settings.workSettings.paymentTerms.deleteFailed",
          }),
      );
    },
  });
}

export const workSettingsService = {
  sendWorkSettingsPut,
  buildWorkSettingsFormData,
  extractWorkSettingsData,
  defaultWorkSettingsApiData,
  normalizeWorkSettingsForSubmit,
  sanitizeInvoiceSubjectInput,
  createPaymentTerm,
  updatePaymentTerm,
  deletePaymentTerm,
};
