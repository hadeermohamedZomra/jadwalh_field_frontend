/**
 * Work settings — GET/PUT `…/member/settings/work` with body `{ data: { jobs, invoices } }`.
 * Payment terms CRUD — `…/member/settings/payment-terms` (POST JSON, PUT multipart, DELETE).
 */

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { WorkApiPaymentTerm } from "@/modules/settings/components/workSettings/paymentTermModel";
import { getBackendErrorMessage } from "@/utils/form-errors";

const workSettingsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/work`;

const paymentTermsListUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/payment-terms`;

const paymentTermItemUrl = (id: string | number) =>
  `${paymentTermsListUrl()}/${encodeURIComponent(String(id))}`;

export interface WorkSettingsCustomVisitTitleTemplate {
  name: string;
  template: string;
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

/** Inner `data` object from GET/PUT work settings. */
export interface WorkSettingsApiData {
  jobs: WorkSettingsApiJobs;
  invoices: WorkSettingsApiInvoices;
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

export function defaultWorkSettingsApiData(): WorkSettingsApiData {
  return {
    jobs: {
      arrival_window_key: 0,
      arrival_window_value: "None",
      arrival_window_style_key: 0,
      arrival_window_style_value: "Add window after",
      calendar_visit_title: "{{CLIENT_NAME}} - {{JOB_TITLE}}",
      custom_visit_title_templates: [
        { name: "Client name", template: "{{CLIENT_NAME}}" },
        { name: "Client last name", template: "{{CLIENT_LAST_NAME}}" },
        { name: "Job number", template: "{{JOB_NUMBER}}" },
        { name: "Job title", template: "{{JOB_TITLE}}" },
        { name: "Street", template: "{{STREET}}" },
        { name: "City", template: "{{CITY}}" },
        { name: "State or province", template: "{{STATE_OR_PROVINCE}}" },
        { name: "Postal code", template: "{{POSTAL_CODE}}" },
        { name: "Phone number", template: "{{PHONE_NUMBER}}" },
      ],
    },
    invoices: {
      invoice_subject: "",
      use_quote_or_job_title: 0,
      default_residential_term_id: 0,
      default_commercial_term_id: 0,
      reassign_incomplete_invoice_reminders: 0,
      assigned_user_ids: [],
      payment_terms: [],
    },
  };
}

/** Read `data` from API body; shallow-merge with defaults for missing `jobs` / `invoices`. */
export function extractWorkSettingsData(body: unknown): WorkSettingsApiData {
  const defaults = defaultWorkSettingsApiData();
  if (body == null || typeof body !== "object") return defaults;
  const root = body as { data?: unknown };
  const inner = root.data;
  if (inner == null || typeof inner !== "object" || Array.isArray(inner)) {
    return defaults;
  }
  const d = inner as Partial<WorkSettingsApiData>;
  const j = { ...defaults.jobs, ...(d.jobs ?? {}) };
  const inv = { ...defaults.invoices, ...(d.invoices ?? {}) };
  const invLoose = inv as Record<string, unknown>;
  const assigned_user_ids = normalizeAssignedUserIdsFromApi(invLoose);

  const invoicesOut: WorkSettingsApiInvoices = {
    ...inv,
    assigned_user_ids,
    payment_terms: Array.isArray(inv.payment_terms)
      ? inv.payment_terms
      : defaults.invoices.payment_terms,
  };
  delete (invoicesOut as unknown as Record<string, unknown>).assigned_user_id;

  return {
    jobs: {
      ...j,
      custom_visit_title_templates: Array.isArray(j.custom_visit_title_templates)
        ? j.custom_visit_title_templates
        : defaults.jobs.custom_visit_title_templates,
    },
    invoices: invoicesOut,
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
  const id = Number(o.id);
  if (!Number.isFinite(id)) return null;
  const name = String(o.name ?? "").trim();
  if (!name) return null;
  const dRaw = o.number_of_days ?? o.days;
  const number_of_days = Number(dRaw);
  if (!Number.isFinite(number_of_days)) return null;
  const is_system =
    o.is_system === 1 ||
    o.is_system === true
    ? 1
    : 0;
  return { id, name, number_of_days, is_system };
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

async function sendWorkSettingsPut(payload: {
  data: WorkSettingsApiData;
}): Promise<unknown> {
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
      return extractWorkSettingsData(data);
    },
    enabled: !!getAuthTenant(),
  });
}

export function useUpdateWorkSettings() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: WorkSettingsApiData) => {
      await sendWorkSettingsPut({ data: values });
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

function invalidateWorkSettingsQuery(qc: QueryClient) {
  return qc.invalidateQueries({ queryKey: ["settings", "work-settings"] });
}

export function useCreatePaymentTerm() {
  const intl = useIntl();
  return useMutation({
    mutationFn: createPaymentTerm,
    onSuccess: () => {
      toast.success(intl.formatMessage({ id: "savedSuccessfully" }));
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      toast.error(
        msg ||
          intl.formatMessage({ id: "settings.workSettings.paymentTerms.saveFailed" }),
      );
    },
  });
}

export function useUpdatePaymentTerm() {
  const queryClient = useQueryClient();
  const intl = useIntl();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: { id: string | number; name: string; number_of_days: number }) =>
      updatePaymentTerm(id, body),
    onSuccess: () => {
      void invalidateWorkSettingsQuery(queryClient);
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      toast.error(
        msg ||
          intl.formatMessage({ id: "settings.workSettings.paymentTerms.saveFailed" }),
      );
    },
  });
}

export function useDeletePaymentTerm() {
  const queryClient = useQueryClient();
  const intl = useIntl();
  return useMutation({
    mutationFn: deletePaymentTerm,
    onSuccess: () => {
      void invalidateWorkSettingsQuery(queryClient);
    },
    onError: (error: unknown) => {
      const msg = getBackendErrorMessage(error);
      toast.error(
        msg ||
          intl.formatMessage({ id: "settings.workSettings.paymentTerms.deleteFailed" }),
      );
    },
  });
}

export const workSettingsService = {
  sendWorkSettingsPut,
  extractWorkSettingsData,
  defaultWorkSettingsApiData,
  createPaymentTerm,
  updatePaymentTerm,
  deletePaymentTerm,
};
