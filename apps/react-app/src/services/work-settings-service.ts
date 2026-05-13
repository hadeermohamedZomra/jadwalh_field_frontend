/**
 * Work settings — GET/PUT `…/member/settings/work-settings`.
 * Payload uses snake_case; response may be `{ data: … }` or a flat object.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import {
  DEFAULT_PAYMENT_TERMS,
  type PaymentTermRow,
} from "@/modules/settings/components/workSettings/paymentTermModel";
import { getBackendErrorMessage } from "@/utils/form-errors";

const workSettingsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/work-settings`;

const QUOTES_REMINDER_OPTIONS = [
  "none",
  "15m",
  "30m",
  "1h",
  "2h",
  "3h",
  "4h",
] as const;

export type QuoteReminderWindowOption =
  (typeof QUOTES_REMINDER_OPTIONS)[number];

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

function unwrapSettingsBody(body: unknown): Record<string, unknown> {
  if (body == null) return {};
  const top = asRecord(body);
  if (top.data != null && typeof top.data === "object") {
    return asRecord(top.data);
  }
  return top;
}

function pickBool(
  r: Record<string, unknown>,
  keys: string[],
  fallback: boolean,
): boolean {
  for (const k of keys) {
    const v = r[k];
    if (v === true || v === 1 || v === "1") return true;
    if (v === false || v === 0 || v === "0") return false;
  }
  return fallback;
}

function pickStr(
  r: Record<string, unknown>,
  keys: string[],
  fallback: string,
): string {
  for (const k of keys) {
    const v = r[k];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return fallback;
}

function pickReminderWindow(v: unknown): QuoteReminderWindowOption {
  const s = String(v ?? "").trim() as QuoteReminderWindowOption;
  return (QUOTES_REMINDER_OPTIONS as readonly string[]).includes(s)
    ? s
    : "none";
}

function pickArrivalStyle(v: unknown): "add" | "center" {
  const s = String(v ?? "")
    .trim()
    .toLowerCase();
  return s === "center" ? "center" : "add";
}

function parsePaymentTerms(raw: unknown): PaymentTermRow[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const out: PaymentTermRow[] = [];
  for (const item of raw) {
    const o = asRecord(item);
    const id = pickStr(o, ["id", "uuid"], "");
    const name = pickStr(o, ["name", "title"], "");
    if (!id || !name) continue;
    let days: number | null = null;
    const dRaw = o.days ?? o.number_of_days ?? o.numberOfDays;
    if (dRaw === null || dRaw === "" || String(dRaw).toLowerCase() === "null") {
      days = null;
    } else {
      const n = Number(dRaw);
      days = Number.isFinite(n) ? n : null;
    }
    const locked = pickBool(o, ["locked", "is_locked", "isLocked"], false);
    out.push({ id, name, days, locked });
  }
  return out.length ? out : null;
}

export interface WorkSettingsFormValues {
  quotesReminderEnabled: boolean;
  quotesReminderRecipient: string;
  quotesReminderWindow: QuoteReminderWindowOption;
  arrivalWindowStyle: "add" | "center";
  visitTitle: string;
  quoteInvoiceSort: string;
  billingHistorySort: string;
  quoteAsJobTitle: boolean;
  reassignInvoiceReminders: boolean;
  chemicalTrackingEnabled: boolean;
  assignedUsers: Record<number, boolean>;
  paymentTerms: PaymentTermRow[];
  defaultResidentialId: string;
  defaultCommercialId: string;
  contractDisclaimer: string;
}

export function parseWorkSettingsResponse(
  body: unknown,
): WorkSettingsFormValues {
  const r = unwrapSettingsBody(body);

  const assignedFromApi = r.assigned_user_ids ?? r.assignedUserIds;
  const assignedUsers: Record<number, boolean> = {};
  if (Array.isArray(assignedFromApi)) {
    for (const x of assignedFromApi) {
      const n = typeof x === "string" ? parseInt(x, 10) : Number(x);
      if (Number.isFinite(n)) assignedUsers[n] = true;
    }
  }

  const terms =
    parsePaymentTerms(r.payment_terms ?? r.paymentTerms) ??
    DEFAULT_PAYMENT_TERMS;

  const termIds = new Set(terms.map((t) => t.id));
  const defaultResRaw = pickStr(
    r,
    [
      "default_payment_term_residential_id",
      "defaultPaymentTermResidentialId",
      "default_residential_payment_term_id",
    ],
    "pt-net-30",
  );
  const defaultComRaw = pickStr(
    r,
    [
      "default_payment_term_commercial_id",
      "defaultPaymentTermCommercialId",
      "default_commercial_payment_term_id",
    ],
    "pt-net-30",
  );
  const defaultRes = termIds.has(defaultResRaw)
    ? defaultResRaw
    : (terms[0]?.id ?? defaultResRaw);
  const defaultCom = termIds.has(defaultComRaw)
    ? defaultComRaw
    : (terms[0]?.id ?? defaultComRaw);

  return {
    quotesReminderEnabled: pickBool(
      r,
      ["quotes_reminder_enabled", "quotesReminderEnabled"],
      true,
    ),
    quotesReminderRecipient: pickStr(
      r,
      ["quotes_reminder_recipient", "quotesReminderRecipient"],
      "placeholder",
    ),
    quotesReminderWindow: pickReminderWindow(
      r.jobs_quotes_reminder_window ??
        r.quotes_reminder_window ??
        r.quotesReminderWindow,
    ),
    arrivalWindowStyle: pickArrivalStyle(
      r.arrival_window_style ?? r.arrivalWindowStyle,
    ),
    visitTitle: pickStr(
      r,
      ["visit_title_template", "visitTitle", "visit_title"],
      "{{CLIENT_NAME}} - {{JOB_TITLE}}",
    ),
    quoteInvoiceSort: pickStr(
      r,
      ["quote_invoice_sort", "quoteInvoiceSort"],
      "newest-first",
    ),
    billingHistorySort: pickStr(
      r,
      ["billing_history_sort", "billingHistorySort"],
      "newest-first",
    ),
    quoteAsJobTitle: pickBool(
      r,
      ["quote_as_job_title", "quoteAsJobTitle"],
      false,
    ),
    reassignInvoiceReminders: pickBool(
      r,
      [
        "reassign_invoice_reminders",
        "reassignInvoiceReminders",
        "reassign_incomplete_invoice_reminders",
      ],
      true,
    ),
    chemicalTrackingEnabled: pickBool(
      r,
      ["chemical_tracking_enabled", "chemicalTrackingEnabled"],
      true,
    ),
    assignedUsers,
    paymentTerms: terms,
    defaultResidentialId: defaultRes,
    defaultCommercialId: defaultCom,
    contractDisclaimer: pickStr(
      r,
      ["contract_disclaimer", "contractDisclaimer"],
      "",
    ),
  };
}

export function buildWorkSettingsPayload(
  v: WorkSettingsFormValues,
): Record<string, unknown> {
  const assigned_user_ids = Object.entries(v.assignedUsers)
    .filter(([, on]) => on)
    .map(([id]) => Number(id))
    .filter((n) => Number.isFinite(n));

  return {
    quotes_reminder_enabled: v.quotesReminderEnabled,
    quotes_reminder_recipient: v.quotesReminderRecipient,
    jobs_quotes_reminder_window: v.quotesReminderWindow,
    arrival_window_style: v.arrivalWindowStyle,
    visit_title_template: v.visitTitle,
    quote_invoice_sort: v.quoteInvoiceSort,
    billing_history_sort: v.billingHistorySort,
    quote_as_job_title: v.quoteAsJobTitle,
    reassign_invoice_reminders: v.reassignInvoiceReminders,
    chemical_tracking_enabled: v.chemicalTrackingEnabled,
    assigned_user_ids,
    payment_terms: v.paymentTerms.map((t) => ({
      id: t.id,
      name: t.name,
      days: t.days,
      locked: t.locked,
    })),
    default_payment_term_residential_id: v.defaultResidentialId,
    default_payment_term_commercial_id: v.defaultCommercialId,
    contract_disclaimer: v.contractDisclaimer,
  };
}

async function updateWorkSettings(
  payload: Record<string, unknown>,
): Promise<unknown> {
  const { data } = await instance.post<{ data?: unknown }>(
    `${workSettingsUrl()}?_method=PUT`,
    payload,
  );
  return data;
}

export function useGetWorkSettings() {
  return useQuery({
    queryKey: ["settings", "work-settings"],
    queryFn: async () => {
      const { data } = await instance.get<unknown>(workSettingsUrl());
      return parseWorkSettingsResponse(data);
    },
    enabled: !!getAuthTenant(),
  });
}

export function useUpdateWorkSettings() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: WorkSettingsFormValues) => {
    const payload = buildWorkSettingsPayload(values);
    await updateWorkSettings(payload);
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

export const workSettingsService = {
  updateWorkSettings,
  parseWorkSettingsResponse,
  buildWorkSettingsPayload,
};
