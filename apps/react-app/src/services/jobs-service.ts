/**
 * Jobs list API — separate from service requests (`request-service`).
 * Endpoint: GET `.../member/jobs` with query `page`, `search`, `date`, repeated `status` (see `jobsListQueryParams`).
 * Row shape matches `ServiceRequestApi` for mapping; backend may wrap rows as `jobs` or Laravel `data` + `meta`.
 */

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { getAuthTenant, getAuthToken } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { ClientCustomFieldViewRow, NoteApi, ServiceRequestApi } from "./types";
import type { ServiceRequestsListResponse } from "./types";
import type {
  Job,
  JobProductLineAttachment,
  JobProductLineItem,
} from "@/modules/jobs/types";
import type { Note } from "@/modules/requests/components/note/types";
import { resolveJobStatus } from "@/modules/requests/service-request-status";
import {
  mapApiToRequest,
  mapNoteApiToNote,
  normalizeServiceRequestListRow,
} from "./request-service";
import { parseMemberPaginatedList, readMemberListStatsRaw } from "./member-list-parse";
import { serializeVisitsListQueryParams } from "@/utils/visits-list-query";
import {
  JOB_FORM_DEFAULT_VALUES,
  parseInvoiceFrequencyValue,
  type AddJobFormData,
  visitEndAfterUnitToApi,
} from "@/modules/jobs/components/addJob/constants";
import {
  CUSTOM_SCHEDULE_MONTH_WEEK_TYPE,
  CUSTOM_SCHEDULE_UNIT_API,
  normalizeCustomSchedule,
} from "@/modules/jobs/components/addJob/customScheduleHelpers";
import {
  JOB_REPEAT_TYPE_API,
  JOB_REPEAT_TYPE_KEYS,
  repeatKeyFromApiValue,
  type JobRepeatTypeKey,
} from "@/modules/jobs/components/addJob/jobScheduleHelpers";
import { NOTE_RELATED_LINK_KEYS } from "@/modules/requests/components/note/noteRelatedLinks";
import type { RequestNote } from "@/modules/requests/components/note/types";
import type {
  ProductAttachment,
  ProductServiceItem,
} from "@/modules/requests/components/types";
import { appendProductLineToFormData } from "@/modules/requests/components/productService/productLineSerialization";
import { resolvePrivateLineItemType } from "@/utils/private-line-item-type";
import { clientBadgeStatus } from "@/modules/clients/utils/clientListMapper";
import { JobsStatusEnum } from "@/modules/jobs/jobs-list-filters";
import {
  appendCustomFieldsToFormData,
  type CustomFieldRenderDefinition,
  type CustomFieldsFormMap,
} from "@/modules/customFields/form/customFieldFormValues";

const jobsListUrl = () => `${getApiBase()}/${getAuthTenant()}/member/jobs`;

/**
 * Overview counts for the jobs list stats row (from GET member/jobs `stats` on the response).
 * Backend may use snake_case; unknown keys default to 0 in the UI.
 */
export interface JobsListOverviewStats {
  ending_soon: number;
  late: number;
  /** "Requires invoices" / invoicing column */
  invoicing: number;
  action_required: number;
  unscheduled: number;
}

export interface JobVisitsCount {
  total: number;
  past: number;
  future: number;
}

export type OpenCloseJobPayload =
  | { action: 0; close_action?: never }
  | { action: 1; close_action: 1 | 2 };

function numStat(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const x = Number.parseInt(v, 10);
    return Number.isNaN(x) ? 0 : x;
  }
  return 0;
}

/**
 * Reads `stats` from list payload: top-level `stats`, or `data.stats` when nested.
 */
function extractJobsOverviewStats(
  body: unknown,
): JobsListOverviewStats | undefined {
  const raw = readMemberListStatsRaw(body);
  if (!raw) return undefined;

  const pick = (...keys: (string | number)[]): number => {
    for (const key of keys) {
      const v = raw[String(key)];
      if (v != null) return numStat(v);
    }
    return 0;
  };

  return {
    ending_soon: pick("ending_soon", "endingSoon"),
    late: pick("late", "late_count", JobsStatusEnum.Late),
    invoicing: pick(
      "invoicing",
      "requires_invoices",
      "requiresInvoices",
      JobsStatusEnum["Requires Invoices"],
    ),
    action_required: pick(
      "action_required",
      "actionRequired",
      JobsStatusEnum["Action Required"],
    ),
    unscheduled: pick(
      "unscheduled",
      "unscheduled_count",
      JobsStatusEnum.Unscheduled,
    ),
  };
}

/** Multipart field prefix for job lines: `products[0][product_id]`, etc. */
export const JOB_PRODUCTS_FORM_KEY = "products";

export function mapJobTeamReminderToApi(value: string | number): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  const numericValue = Number(value);
  if (Number.isFinite(numericValue) && String(value).trim() !== "") {
    return numericValue;
  }
  const m: Record<string, number> = {
    none: 0,
    at_start: 1,
    "30_min": 2,
    "1_hr": 3,
    "2_hr": 4,
    "5_hr": 5,
    "24_hr": 6,
  };
  return m[value] ?? 0;
}

/** Maps show/create API reminder (0–6 or legacy slug) to form select value. */
export function mapApiTeamReminderToForm(raw: unknown): number {
  const legacy: Record<string, number> = {
    none: 0,
    at_start: 1,
    "30_min": 2,
    "1_hr": 3,
    "2_hr": 4,
    "5_hr": 5,
    "24_hr": 6,
  };
  const rawString = raw == null ? "" : String(raw).trim();
  if (rawString in legacy) return legacy[rawString]!;

  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  return n >= 0 && n <= 6 ? n : 0;
}

function visitAppendFormField(formData: FormData, key: string, val: string) {
  formData.append(`visit[${key}]`, val);
}

function appendJobVisitToFormData(formData: FormData, data: AddJobFormData) {
  visitAppendFormField(
    formData,
    "start_date",
    data.visit_start_date?.trim() ?? "",
  );
  if (data.visit_end_condition === "at") {
    visitAppendFormField(
      formData,
      "end_date",
      data.visit_end_date?.trim() ?? "",
    );
  }
  visitAppendFormField(
    formData,
    "start_time",
    data.visit_start_time?.trim() ?? "",
  );
  visitAppendFormField(formData, "end_time", data.visit_end_time?.trim() ?? "");
  visitAppendFormField(
    formData,
    "is_schedule_later",
    data.visit_is_schedule_later ? "1" : "0",
  );
  visitAppendFormField(
    formData,
    "is_any_time",
    data.visit_is_any_time ? "1" : "0",
  );
  visitAppendFormField(formData, "job_type", data.visit_job_type);
  const rawRepeatType = data.visit_repeat_type;
  const repeatType: JobRepeatTypeKey = JOB_REPEAT_TYPE_KEYS.includes(
    rawRepeatType as JobRepeatTypeKey,
  )
    ? (rawRepeatType as JobRepeatTypeKey)
    : "does_not_repeat";
  visitAppendFormField(
    formData,
    "repeat_type",
    JOB_REPEAT_TYPE_API[repeatType],
  );
  visitAppendFormField(
    formData,
    "instructions",
    data.visit_instructions?.trim() ?? "",
  );
  const durationHours = data.visit_duration_in_hours?.trim() ?? "";
  if (durationHours !== "") {
    visitAppendFormField(formData, "duration_in_hours", durationHours);
  }
  visitAppendFormField(
    formData,
    "is_send_email_for_users",
    data.visit_is_send_email_for_users ? "1" : "0",
  );
  visitAppendFormField(
    formData,
    "reminder",
    String(mapJobTeamReminderToApi(data.visit_team_reminder ?? "none")),
  );

  const notDoesNot = repeatType !== "does_not_repeat";
  if (notDoesNot) {
    if (repeatType === "custom") {
      const custom = normalizeCustomSchedule(data.visit_custom_schedule);
      formData.append("visit[custom_schedule][interval]", custom.interval);
      formData.append("visit[custom_schedule][unit]", custom.unit);
      if (custom.unit === CUSTOM_SCHEDULE_UNIT_API.week) {
        custom.days_of_week.forEach((day, index) => {
          formData.append(
            `visit[custom_schedule][days_of_week][${index}]`,
            day,
          );
        });
      } else if (custom.unit === CUSTOM_SCHEDULE_UNIT_API.month) {
        formData.append(
          "visit[custom_schedule][month_week_type]",
          custom.month_week_type,
        );
        if (
          custom.month_week_type === CUSTOM_SCHEDULE_MONTH_WEEK_TYPE.day_of_week
        ) {
          custom.weeks_days.forEach((entry, index) => {
            formData.append(
              `visit[custom_schedule][weeks_days][${index}][week]`,
              entry.week,
            );
            entry.days.forEach((day, dayIndex) => {
              formData.append(
                `visit[custom_schedule][weeks_days][${index}][days][${dayIndex}]`,
                day,
              );
            });
          });
        } else {
          custom.days_of_month.forEach((day, index) => {
            formData.append(
              `visit[custom_schedule][days_of_month][${index}]`,
              day,
            );
          });
        }
      }
    }
    if (data.visit_end_condition === "after") {
      visitAppendFormField(
        formData,
        "end_after",
        data.visit_end_after?.trim() ?? "",
      );
      visitAppendFormField(
        formData,
        "end_after_unit",
        visitEndAfterUnitToApi(data.visit_end_after_unit),
      );
    }
  }
  (data.visit_user_ids ?? []).forEach((id, i) => {
    formData.append(`visit[user_ids][${i}]`, String(id));
  });
}

export interface BuildJobFormDataInput {
  data: AddJobFormData;
  notes: RequestNote[];
  serviceItems: ProductServiceItem[];
  customFieldDefinitions?: CustomFieldRenderDefinition[];
  customFieldValues?: CustomFieldsFormMap;
  /** Service request id when creating a job from request prefill. */
  serviceRequestId?: string;
  /** Quote id when creating a job from quote conversion. */
  quoteId?: string | number;
  /** When set, includes update-only fields (note ids, product line ids, delete_attachments, etc.). */
  editJobId?: string;
  /** Existing line ids the user removed in the editor (multipart `deleted_products[]`). */
  deletedProductLineIds?: number[];
}

export interface GetVisitsParams {
  page?: number;
  search?: string;
  date?: string;
  status?: number[];
  limit?: number;
}
/**
 * Multipart body for POST `.../member/jobs` or PUT `.../member/jobs/:id`.
 * FormData keys must match the API exactly (e.g. `products[0][unit_price]`, `markup`, not camelCase).
 */
export function buildJobFormData(input: BuildJobFormDataInput): FormData {
  const {
    data,
    notes,
    serviceItems,
    customFieldDefinitions,
    customFieldValues,
    serviceRequestId,
    quoteId,
    editJobId,
    deletedProductLineIds,
  } = input;
  const isEdit = editJobId != null && editJobId !== "";

  const formData = new FormData();

  formData.append("title", data.name.trim());
  formData.append("number", data.number.replace(/\D/g, ""));
  formData.append("client_id", data.client_id);
  formData.append("address_id", data.address_id);
  if (serviceRequestId != null && serviceRequestId.trim() !== "") {
    formData.append("service_request_id", serviceRequestId.trim());
  }
  if (quoteId != null && String(quoteId).trim() !== "") {
    formData.append("quote_id", String(quoteId).trim());
  }
  if (data.user_id.trim() !== "") {
    formData.append("user_id", data.user_id);
  }

  notes.forEach((note, i) => {
    const noteText = note.content?.trim() ?? "";
    if (isEdit && note.id && /^\d+$/.test(note.id)) {
      formData.append(`notes[${i}][id]`, note.id);
    }
    formData.append(`notes[${i}][details]`, noteText);
    if (isEdit) {
      formData.append(`notes[${i}][content]`, noteText);
    }
    if (
      isEdit &&
      note.deletedAttachmentIds != null &&
      note.deletedAttachmentIds.length > 0
    ) {
      note.deletedAttachmentIds.forEach((id, j) =>
        formData.append(`notes[${i}][delete_attachments][${j}]`, String(id)),
      );
    }
    (note.attachments ?? [])
      .filter((img): img is typeof img & { file: File } => img.file != null)
      .forEach((img, j) => {
        formData.append(
          `notes[${i}][attachments][${j}]`,
          img.file,
          img.name || img.file.name,
        );
      });
    const links = note.related_links;
    if (links) {
      let linkIdx = 0;
      for (const key of NOTE_RELATED_LINK_KEYS) {
        const v = links[key];
        if (v != null && Number.isFinite(v)) {
          formData.append(`notes[${i}][related_links][${linkIdx}]`, String(v));
          linkIdx += 1;
        }
      }
    }
  });

  serviceItems.forEach((item, i) => {
    appendProductLineToFormData(
      formData,
      `${JOB_PRODUCTS_FORM_KEY}[${i}]`,
      item,
    );
  });

  if (
    isEdit &&
    deletedProductLineIds != null &&
    deletedProductLineIds.length > 0
  ) {
    deletedProductLineIds.forEach((id, j) => {
      formData.append(`deleted_products[${j}]`, String(id));
    });
  }

  if (!isEdit) {
    appendJobVisitToFormData(formData, data);
  }
  if (data.visit_job_type === "2") {
    formData.append(
      "billing_type",
      data.visit_billing_type === "2" ? "2" : "1",
    );
    formData.append(
      "frequency",
      parseInvoiceFrequencyValue(data.frequency),
    );
  }
  if (data.visit_job_type === "1") {
    formData.append(
      "remind_to_invoice_on_close",
      data.remind_to_invoice_on_close ? "1" : "0",
    );
  }

  appendCustomFieldsToFormData(
    formData,
    customFieldDefinitions ?? [],
    customFieldValues ?? data.custom_fields,
  );

  return formData;
}

export function buildCreateJobFormData(
  input: Omit<BuildJobFormDataInput, "editJobId">,
): FormData {
  return buildJobFormData(input);
}

export async function createJob(
  formData: FormData,
  options?: { fromCalendar?: boolean },
): Promise<unknown> {
  const url = options?.fromCalendar
    ? `${jobsListUrl()}?calendar=true`
    : jobsListUrl();
  const { data } = await instance.post<unknown>(url, formData, {
    headers: { Accept: "application/json" },
  });
  return data;
}

export async function updateJob(
  jobId: string | number,
  formData: FormData,
): Promise<unknown> {
  const { data } = await instance.put<unknown>(
    `${jobsListUrl()}/${jobId}`,
    formData,
    { headers: { Accept: "application/json" } },
  );
  return data;
}

export async function updateJobStatus(
  jobId: string,
  status?: number,
): Promise<unknown> {
  const { data } = await instance.put<unknown>(
    `${jobsListUrl()}/${jobId}/status`,
    { status },
    { headers: { Accept: "application/json" } },
  );
  return data;
}

function normalizeJobVisitsCount(body: unknown): JobVisitsCount {
  const source =
    body != null &&
    typeof body === "object" &&
    "data" in (body as Record<string, unknown>) &&
    (body as { data?: unknown }).data != null
      ? (body as { data: unknown }).data
      : body;
  const record = source as Record<string, unknown> | null;
  const toNum = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  return {
    total: toNum(record?.total),
    past: toNum(record?.past),
    future: toNum(record?.future),
  };
}

export async function getJobVisitsCount(id: string): Promise<JobVisitsCount> {
  const { data } = await instance.get<unknown>(
    `${jobsListUrl()}/${id}/visits/count`,
    {
      headers: { Accept: "application/json" },
    },
  );
  return normalizeJobVisitsCount(data);
}

export async function openCloseJob(
  jobId: string,
  payload: OpenCloseJobPayload,
): Promise<unknown> {
  const { data } = await instance.put<unknown>(
    `${jobsListUrl()}/${jobId}/open-close`,
    payload,
    { headers: { Accept: "application/json" } },
  );
  return data;
}

export async function deleteJob(jobId: string): Promise<unknown> {
  const { data } = await instance.delete<unknown>(`${jobsListUrl()}/${jobId}`, {
    headers: { Accept: "application/json" },
  });
  return data;
}

export function useGetJobVisitsCount(
  id: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["job-visits-count", id],
    queryFn: () => getJobVisitsCount(id),
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

export function useOpenCloseJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      jobId,
      payload,
    }: {
      jobId: string;
      payload: OpenCloseJobPayload;
    }) => openCloseJob(jobId, payload),
    onSuccess: (_, { jobId }) => {
      queryClient.invalidateQueries({ queryKey: ["jobs", "view", jobId] });
      queryClient.invalidateQueries({ queryKey: ["jobs", "infinite"] });
      queryClient.invalidateQueries({ queryKey: ["job-visits-count", jobId] });
      queryClient.invalidateQueries({
        queryKey: ["visits", "infinite", jobId],
      });
    },
  });
}

export function useDeleteJob() {
  return useMutation({
    mutationFn: (jobId: string) => deleteJob(jobId),
  });
}

function extractJobNumberDigitsFromPayload(payload: unknown): string | null {
  if (payload == null) return null;
  if (typeof payload === "number" && Number.isFinite(payload)) {
    return String(Math.trunc(payload));
  }
  if (typeof payload === "string") {
    const digits = payload.replace(/\D/g, "");
    return digits.length > 0 ? digits : null;
  }
  if (typeof payload === "object") {
    const o = payload as Record<string, unknown>;
    for (const k of ["number", "next_number", "job_number", "value"]) {
      if (k in o) {
        const inner = extractJobNumberDigitsFromPayload(o[k]);
        if (inner != null) return inner;
      }
    }
  }
  return null;
}

/**
 * GET `.../member/next-number?module=job` — suggested next job number (digits only).
 * Uses `fetch` directly instead of the axios instance to avoid the server's broken 302 redirect
 * (the backend mis-builds the Location header with a duplicate `/api/api/` path segment).
 * `redirect: "error"` ensures we never silently follow a bad redirect.
 * Accepts common response shapes: plain number/string, or `{ data: ... }` with nested fields.
 */
export async function fetchNextJobNumber(): Promise<string> {
  const tenant = getAuthTenant();
  if (!tenant) {
    throw new Error("No tenant");
  }
  const token = getAuthToken();
  const urlObj = new URL(`${getApiBase()}/${tenant}/member/next-number`);
  urlObj.searchParams.set("module", "job");
  const url = urlObj.toString();
  const lang =
    localStorage.getItem("lang") ??
    document.documentElement?.getAttribute?.("lang") ??
    "ar";

  const res = await fetch(url, {
    method: "GET",
    redirect: "error",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "Accept-Language": lang,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!res.ok) {
    throw new Error(`next-number request failed (${res.status})`);
  }

  let data: unknown = await res.json();
  if (data && typeof data === "object" && "data" in data) {
    data = (data as { data: unknown }).data;
  }
  const digits = extractJobNumberDigitsFromPayload(data);
  if (digits == null || digits === "") {
    throw new Error("Invalid next-number response");
  }
  return digits;
}

/** Query params for the jobs index (aligned with service-requests filters where applicable). */
export interface GetJobsParams {
  page?: number;
  search?: string;
  date?: string;
  status?: number[];
  /** Job type filter values (e.g. one-off vs recurring); sent as `type=…` (see `jobsListQueryParams`). */
  type?: string[];
  /** Narrow member jobs list to an invoice (delete confirmation deep link). */
  invoice?: number;
  /** Narrow member jobs list to a client (same query param as service-requests). */
  client?: number;
  address?: number;
}

function pickNumericCost(
  raw: Record<string, unknown>,
  keys: string[],
): number | undefined {
  for (const k of keys) {
    const v = raw[k];
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "") {
      const n = parseFloat(v.replace(/,/g, ""));
      if (!Number.isNaN(n)) return n;
    }
  }
  return undefined;
}

function pickString(
  raw: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const k of keys) {
    const v = raw[k];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return undefined;
}

/** Strip leading `#` from API job numbers before we normalize display. */
function stripLeadingHash(s: string): string {
  return s.replace(/^#+\s*/, "").trim();
}

/** Human-readable job number for EN/AR (same `#` glyph), for use inside full sentences. */
function formatJobDisplayId(digits: string): string {
  const d = String(digits ?? "").trim();
  if (d === "") return "";
  return `#${d}`;
}

function mapJobExtraFields(
  item: ServiceRequestApi,
): Pick<
  Job,
  "totalCost" | "firstVisitDate" | "isRecurring" | "title_key" | "title_value"
> {
  const raw = item as unknown as Record<string, unknown>;
  const totalCost = pickNumericCost(raw, [
    "total_cost",
    "grand_total",
    "total",
    "total_amount",
    "amount",
  ]);
  const firstVisitDate =
    pickString(raw, [
      "first_visit_date",
      "next_visit_date",
      "first_incomplete_visit_date",
    ]) ?? null;

  /** List/detail APIs use `type_key`: 1 = one-off, 2 = recurring (see `type_value`). */
  const typeKeyRaw = raw.type_key ?? raw.job_type_key ?? raw.typeKey;
  const typeKeyNum =
    typeKeyRaw != null && String(typeKeyRaw).trim() !== ""
      ? Number(typeKeyRaw)
      : NaN;

  let isRecurring: boolean;
  if (typeKeyNum === 2) {
    isRecurring = true;
  } else if (typeKeyNum === 1) {
    isRecurring = false;
  } else {
    isRecurring =
      raw.is_recurring === true ||
      raw.is_recurring === 1 ||
      (typeof raw.recurrence_type === "string" &&
        /recurr|repeat|subscription/i.test(raw.recurrence_type));
  }

  const titleKeyRaw = raw.title_key;
  const title_key =
    typeof titleKeyRaw === "number" && Number.isFinite(titleKeyRaw)
      ? titleKeyRaw
      : Number(titleKeyRaw) || 0;

  return {
    totalCost: totalCost ?? null,
    firstVisitDate,
    isRecurring,
    title_key,
    title_value: raw.title_value != null ? String(raw.title_value) : "",
  };
}

export function mapApiToJob(item: ServiceRequestApi): Job {
  const normalized = normalizeServiceRequestListRow(item);
  const r = mapApiToRequest(normalized);
  const jobStatus = resolveJobStatus({
    status_key: normalized.status_key,
    status_value: normalized.status_value,
    status: normalized.status,
  });
  const extra = mapJobExtraFields(normalized);
  const raw = normalized as unknown as Record<string, unknown>;

  const fromListNumber = pickString(raw, ["number", "job_number", "jobNumber"]);
  const fromIds = pickString(raw, ["job_id", "request_id", "requestId"]);
  const jobIdDigits =
    (fromListNumber != null && fromListNumber !== ""
      ? stripLeadingHash(fromListNumber)
      : "") ||
    (fromIds != null && fromIds !== "" ? stripLeadingHash(fromIds) : "") ||
    String(r.id);
  const jobId = formatJobDisplayId(jobIdDigits);

  const updatedAt = pickString(raw, ["updated_at"]) ?? r.createdAt ?? "";

  const description =
    pickString(raw, ["overview_details", "description"]) ?? "";

  const notesSource = raw.notes;
  const notes: Note[] = Array.isArray(notesSource)
    ? notesSource.map((n) => mapNoteApiToNote(n as NoteApi))
    : [];

  return {
    id: r.id,
    jobId,
    createdAt: r.createdAt,
    updatedAt,
    description,
    status: jobStatus.status,
    statusKey: jobStatus.statusKey,
    statusLabel: jobStatus.statusLabel,
    clientName: r.clientName,
    clientTitle: r.clientTitle,
    clientStatus: clientBadgeStatus(r.clientStatusKey, r.clientStatusLabel),
    clientStatusKey: r.clientStatusKey,
    clientStatusLabel: r.clientStatusLabel,
    companyName: r.companyName,
    street: r.street ?? "",
    city: r.city ?? "",
    province: r.province ?? "",
    location: r.location ?? "",
    title: r.title,
    clientId: r.clientId ? Number(r.clientId) : undefined,
    clientImageUrl: r.clientImageUrl,
    jobValue: pickString(raw, ["job_value", "jobValue"]) ?? "",
    frequency_value: pickString(raw, ["frequency_value"]) ?? "",
    notes,
    ...extra,
  };
}

/** Query string: `status=1&status=2` (no `status[]=…` from axios array encoding). */
function jobsListQueryParams(params?: GetJobsParams): URLSearchParams {
  const sp = new URLSearchParams();
  const p = params ?? {};
  sp.set("page", String(p.page ?? 1));
  if (p.search) sp.set("search", p.search);
  if (p.date) sp.set("date", p.date);
  if (p.client != null && Number.isFinite(p.client)) {
    sp.set("client", String(p.client));
  }
  if (p.invoice != null && Number.isFinite(p.invoice)) {
    sp.set("invoice", String(p.invoice));
  }
  if (p.address != null && Number.isFinite(p.address)) {
    sp.set("address", String(p.address));
  }
  for (const s of p.status ?? []) {
    sp.append("status", String(s));
  }
  for (const t of p.type ?? []) {
    const v = String(t).trim();
    if (v) sp.append("type", v);
  }
  return sp;
}

async function fetchJobsPaginated(params?: GetJobsParams): Promise<{
  rows: ServiceRequestApi[];
  meta: ServiceRequestsListResponse["meta"];
  stats?: JobsListOverviewStats;
}> {
  const listParams = { page: 1, ...params };
  const sp = jobsListQueryParams(listParams);
  const { data: body } = await instance.get<unknown>(
    `${jobsListUrl()}?${sp.toString()}`,
  );
  const parsed = parseMemberPaginatedList(body, "jobs");
  const stats = extractJobsOverviewStats(body);
  return { ...parsed, stats };
}

export async function getJobs(params?: GetJobsParams): Promise<{
  data: Job[];
  meta: ServiceRequestsListResponse["meta"];
  stats?: JobsListOverviewStats;
}> {
  const { rows, meta, stats } = await fetchJobsPaginated(params);
  return {
    data: rows.map((row) => mapApiToJob(row)),
    meta,
    stats,
  };
}

/**
 * Snake_case job payload from API (shared shape for view + show responses).
 * - Detail page: `GET .../member/jobs/view/:id`
 * - Edit form hydrate: `GET .../member/jobs/:id`
 */
export interface JobDetailApiResponse {
  id: number;
  title?: string | null;
  name?: string | null;
  /** e.g. `"#49"` or `"49"` */
  number?: string | null;
  client_id?: number | null;
  address_id?: number | null;
  user_id?: number | null;
  status_key?: number | null;
  status_value?: string | null;
  client?: {
    id?: number | null;
    title_key?: number | null;
    title_value?: string | null;
    first_name?: string | null;
    last_name?: string | null;
    company_name?: string | null;
    status_key?: number | null;
    status_value?: string | null;
  } | null;
  address?: {
    id?: number | null;
    title?: string | null;
    street?: string | null;
    city?: string | null;
    province?: string | null;
  } | null;
  sales_person?: string | null | Record<string, unknown>;
  /** Quote this job was created from (job view API). */
  quote?: {
    id?: number | null;
    number?: string | number | null;
    service_request?: {
      id?: number | null;
      created_at?: string | null;
    } | null;
  } | null;
  /** Source service request when the job was converted directly from a request (job view API). */
  service_request?: {
    id?: number | null;
    created_at?: string | null;
  } | null;
  /** Job lines from GET job show (preferred). */
  products_and_services?: unknown;
  /** Legacy/alternate key some payloads may use. */
  products?: unknown;
  notes?: unknown;
  custom_fields?: unknown;
  /** Embedded visit / schedule payload (shape may vary by endpoint). */
  visit?: unknown;
  first_visit?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
  description?: string | null;
  job_value?: string | null;
  /** 1 = open, 0 = closed (legacy; prefer `is_closed` on view). */
  is_open?: number | boolean | null;
  is_open_job?: number | boolean | null;
  /** 1 / true = closed, 0 / false = open — returned by GET member/jobs/view/:id. */
  is_closed?: number | boolean | null;
  /** Recurring jobs: `1` = visit based, `2` = fixed price (top-level on job, not under `visit`). */
  billing_type?: number | string | null;
  billing_type_key?: number | null;
  billing_type_value?: string | null;
  /** 1 = one-off, 2 = recurring (job view). */
  type_key?: number | null;
  /** Recurring jobs: invoice frequency (`2` = monthly, `3` = per visit, `4` = never). */
  frequency?: number | string | null;

  frequency_key?: number | string | null;
  frequency_value?: string | null;
  invoice_frequency?: number | string | null;
  remind_to_invoice_on_close?: number | boolean | null;
}

/** Parses API boolean flags sent as 0/1 or true/false. */
export function parseJobApiBool(
  value: number | boolean | string | null | undefined,
): boolean {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1") return true;
  if (value === 0 || value === "0") return false;
  return Boolean(value);
}

/** Reads `is_closed` from the job view response when the backend sends it. */
export function readJobIsClosedFromViewResponse(
  raw: JobDetailApiResponse | undefined | null,
): boolean | undefined {
  if (raw?.is_closed == null) return undefined;
  return parseJobApiBool(raw.is_closed);
}

function buildJobDetailClientName(
  client: JobDetailApiResponse["client"],
): string {
  if (!client) return "";
  const first = client.first_name?.trim() ?? "";
  const last = client.last_name?.trim() ?? "";
  const name = [first, last].filter(Boolean).join(" ").trim();
  return name;
}

function formatJobDetailLocation(
  address: JobDetailApiResponse["address"],
): string {
  if (!address) return "";
  const parts = [address.street, address.city, address.province]
    .map((s) => (s != null ? String(s).trim() : ""))
    .filter(Boolean);
  return parts.join(", ");
}

function normalizeJobDetailNumber(
  numberField: string | null | undefined,
  id: number,
): string {
  if (numberField == null || String(numberField).trim() === "")
    return String(id);
  const s = String(numberField).trim();
  return s.startsWith("#") ? s.slice(1) : s;
}

function mapSalesPerson(
  raw: JobDetailApiResponse["sales_person"],
): string | undefined {
  if (raw == null) return undefined;

  const n =
    (raw as { first_name: unknown }).first_name +
    " " +
    (raw as { last_name: unknown }).last_name;
  if (typeof n === "string" && n.trim()) return n.trim();

  return undefined;
}

function mapJobDetailServiceRequest(
  raw: JobDetailApiResponse["service_request"],
): Job["serviceRequest"] {
  if (raw == null || typeof raw !== "object") return undefined;
  const id = pickNum(raw.id);
  if (id == null) return undefined;
  return {
    id,
    createdAt:
      raw.created_at != null && String(raw.created_at).trim() !== ""
        ? String(raw.created_at).trim()
        : undefined,
  };
}

function mapJobDetailQuote(
  raw: JobDetailApiResponse["quote"],
): Job["quote"] {
  if (raw == null || typeof raw !== "object") return undefined;
  const id = pickNum(raw.id);
  if (id == null) return undefined;

  const numberRaw = raw.number;
  const number =
    numberRaw != null && String(numberRaw).trim() !== ""
      ? String(numberRaw).trim()
      : undefined;

  const serviceRequest = mapJobDetailServiceRequest(raw.service_request);

  return { id, number, serviceRequest };
}

function pickNum(v: unknown): number | undefined;
function pickNum(v: unknown, fallback: number): number;
function pickNum(v: unknown, fallback?: number): number | undefined {
  if (v == null || v === "") {
    return fallback !== undefined ? fallback : undefined;
  }
  const n = Number(v);
  if (Number.isFinite(n)) return n;
  return fallback !== undefined ? fallback : undefined;
}

/** Maps job view `billing_type_key` / `billing_type_value` to form `visit_billing_type`. */
function mapJobBillingTypeToFormValue(
  rec: Record<string, unknown>,
  visit?: Record<string, unknown> | null,
): "1" | "2" | undefined {
  const src = visit ?? {};
  const key =
    pickNum(rec["billing_type_key"]) ??
    pickNum(src["billing_type_key"]) ??
    pickNum(rec["billing_type"]) ??
    pickNum(src["billing_type"]);
  if (key === 2) return "2";
  if (key === 1) return "1";

  const label = (
    pickString(rec, ["billing_type_value"]) ||
    pickString(src, ["billing_type_value"]) ||
    pickString(rec, ["billing_type"]) ||
    pickString(src, ["billing_type"]) ||
    ""
  ).toLowerCase();
  if (label.includes("fixed")) return "2";
  if (label.includes("visit")) return "1";
  return undefined;
}

function readJobFrequencyRaw(
  rec: Record<string, unknown>,
  visit?: Record<string, unknown> | null,
): unknown {
  const src = visit ?? {};
  return (
    rec["frequency"] ??
    rec["frequency_key"] ??
    rec["frequency_value"] ??
    rec["invoice_frequency"] ??
    src["frequency"] ??
    src["frequency_key"] ??
    src["frequency_value"] ??
    src["invoice_frequency"]
  );
}

function mapJobFrequencyToFormValue(
  rec: Record<string, unknown>,
  visit?: Record<string, unknown> | null,
): AddJobFormData["frequency"] | undefined {
  const raw = readJobFrequencyRaw(rec, visit);
  if (raw == null || String(raw).trim() === "") return undefined;
  return parseInvoiceFrequencyValue(raw);
}

function mapJobTypeToFormValue(
  rec: Record<string, unknown>,
  visit: Record<string, unknown> | null,
): "1" | "2" | undefined {
  const src = visit ?? {};
  const key =
    pickNum(rec["type_key"]) ??
    pickNum(src["job_type"]) ??
    pickNum(src["job_type_key"]) ??
    pickNum(rec["job_type"]) ??
    pickNum(rec["job_type_key"]);
  if (key === 2) return "2";
  if (key === 1) return "1";
  return undefined;
}

function extractJobAssigneeUserId(
  raw: JobDetailApiResponse["sales_person"],
): number | undefined {
  if (raw == null || typeof raw !== "object") return undefined;
  return pickNum((raw as { id?: unknown }).id);
}

function asRecord(v: unknown): Record<string, unknown> | null {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function pickAttachmentSize(v: unknown): string | number | undefined {
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "string") return v.trim() !== "" ? v : undefined;
  return undefined;
}

function imageAttachmentFromUrl(
  urlRaw: unknown,
  nameRaw?: unknown,
  sizeRaw?: unknown,
): ProductAttachment | null {
  if (typeof urlRaw !== "string" || !urlRaw.trim()) return null;
  const url = urlRaw.trim();
  const explicitName =
    typeof nameRaw === "string" && nameRaw.trim() ? nameRaw.trim() : undefined;
  const size = pickAttachmentSize(sizeRaw);
  return {
    url,
    name: explicitName ?? url.split("/").filter(Boolean).pop() ?? "image",
    ...(size !== undefined ? { size } : {}),
  };
}

function productAttachmentsFromLineApi(
  p: Record<string, unknown>,
): ProductAttachment[] {
  const fromImageUrl = imageAttachmentFromUrl(
    p.image_url,
    p.image_name,
    p.image_size,
  );
  if (fromImageUrl) return [fromImageUrl];

  const imageFile = asRecord(p.image_file);
  if (imageFile) {
    const fromImageFile = imageAttachmentFromUrl(
      imageFile.url ?? imageFile.image_url,
      imageFile.name ?? imageFile.image_name,
      imageFile.size ?? imageFile.image_size,
    );
    if (fromImageFile) return [fromImageFile];
  }

  const fromImageString = imageAttachmentFromUrl(p.image);
  if (fromImageString) return [fromImageString];

  const imageObj = asRecord(p.image);
  if (imageObj) {
    const fromImageObject = imageAttachmentFromUrl(
      imageObj.url ?? imageObj.image_url,
      imageObj.name ?? imageObj.image_name,
      imageObj.size ?? imageObj.image_size,
    );
    if (fromImageObject) return [fromImageObject];
  }

  return [];
}

function pickJobProductLinesArray(rec: Record<string, unknown>): unknown[] {
  const keys = [
    "products",
    "products_and_services",
    "product_services",
    "services",
  ];
  for (const k of keys) {
    const v = rec[k];
    if (Array.isArray(v)) return v;
  }
  return [];
}

function mapJobProductLineApiToServiceItem(
  row: unknown,
  index: number,
): ProductServiceItem {
  const p = asRecord(row) ?? {};
  const nestedProduct =
    asRecord(p.product) ?? asRecord(p.product_service) ?? asRecord(p.service);

  const pid =
    pickNum(p.product_id) ??
    (nestedProduct ? pickNum(nestedProduct.id) : undefined);

  let title = typeof p.title === "string" ? p.title : "";
  if (!title.trim() && nestedProduct) {
    const nName =
      typeof nestedProduct.name === "string" ? nestedProduct.name : "";
    const nTitle =
      typeof nestedProduct.title === "string" ? nestedProduct.title : "";
    title = (nName || nTitle || title).trim();
  }
  if (!title.trim() && typeof p.name === "string") title = p.name;
  if (!title.trim() && typeof p.product_name === "string") {
    title = p.product_name;
  }

  const qty = pickNum(p.quantity) ?? pickNum(p.qty) ?? pickNum(p.amount) ?? 0;
  let unitPrice =
    pickNum(p.unit_price) ??
    pickNum(p.unitPrice) ??
    pickNum(p.price) ??
    pickNum(p.sale_price) ??
    0;
  const lineTotal =
    pickNum(p.total) ??
    pickNum(p.line_item_totals) ??
    pickNum(p.subtotal) ??
    pickNum(p.grand_total);
  if (unitPrice === 0 && qty > 0 && lineTotal != null && lineTotal > 0) {
    unitPrice = Math.round((lineTotal / qty) * 100) / 100;
  }
  const unitCost = pickNum(p.unit_cost) ?? pickNum(p.unitCost) ?? 0;
  const markup =
    pickNum(p.markup) ?? pickNum(p.mark_up) ?? pickNum(p.mark_up_percent) ?? 0;

  const pivot = asRecord(p.pivot);
  const lineId =
    pickNum(p.id) ??
    pickNum(p.job_product_id) ??
    pickNum(p.job_product_line_id) ??
    (pivot ? pickNum(pivot.id) : undefined);

  const privateNameRaw =
    pickString(p, ["private_name", "typed_name", "custom_name"]) ??
    (typeof p.name === "string" ? p.name : undefined);
  const privateName = privateNameRaw?.trim() ?? "";

  const isPrivateRaw = p.is_private ?? p.isPrivate;
  const isPrivate =
    isPrivateRaw === true ||
    isPrivateRaw === 1 ||
    isPrivateRaw === "1" ||
    String(isPrivateRaw).toLowerCase() === "true";

  const itemTypeRaw =
    p.item_type ??
    p.item_type_key ??
    nestedProduct?.item_type ??
    nestedProduct?.item_type_key;

  const hasCatalogProduct = pid != null && Number.isFinite(pid) && pid > 0;
  const treatAsPrivate =
    !hasCatalogProduct && (isPrivate || privateName !== "");

  return {
    id: lineId != null ? `job-prod-${lineId}` : `job-prod-new-${index}`,
    productId: pid,
    ...(treatAsPrivate && privateName !== ""
      ? {
          name: privateName,
          is_private: true,
          item_type: resolvePrivateLineItemType(itemTypeRaw, 1),
        }
      : {}),
    title: title.trim(),
    description: typeof p.description === "string" ? p.description : "",
    qty,
    unitPrice,
    unitCost,
    markupPercent: markup,
    attachments: productAttachmentsFromLineApi(p),
  };
}

function truthyVisitFlag(v: unknown): boolean {
  return (
    v === true || v === 1 || v === "1" || String(v).toLowerCase() === "true"
  );
}

function extractVisitRecord(
  rec: Record<string, unknown>,
): Record<string, unknown> | null {
  const tryKey = (k: string) => {
    const v = rec[k];
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return v as Record<string, unknown>;
    }
    return null;
  };
  return tryKey("visit") ?? tryKey("first_visit") ?? tryKey("default_visit");
}

function pickUserIdStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => (x == null ? "" : String(x).trim()))
    .filter((s) => s !== "");
}

function mapVisitRecordToFormPartial(
  rec: Record<string, unknown>,
  visit: Record<string, unknown> | null,
): Partial<AddJobFormData> {
  const src = visit ?? {};
  const startDate =
    pickString(src, ["start_date", "startDate"]) ||
    pickString(rec, ["start_date", "startDate"]);
  const endDate =
    pickString(src, ["end_date", "endDate"]) ||
    pickString(rec, ["end_date", "endDate"]);
  const startTime =
    pickString(src, ["start_time", "startTime"]) ||
    pickString(rec, ["start_time", "startTime"]);
  const endTime =
    pickString(src, ["end_time", "endTime"]) ||
    pickString(rec, ["end_time", "endTime"]);

  const billingTypeFormValue = mapJobBillingTypeToFormValue(rec, visit);
  const jobTypeFormValue = mapJobTypeToFormValue(rec, visit);
  const frequencyFromApi = mapJobFrequencyToFormValue(rec, visit);

  if (!visit && !startDate && !endDate && !startTime && !endTime) {
    if (
      billingTypeFormValue != null ||
      jobTypeFormValue != null ||
      frequencyFromApi != null
    ) {
      return {
        ...(jobTypeFormValue != null ? { visit_job_type: jobTypeFormValue } : {}),
        ...(billingTypeFormValue != null
          ? { visit_billing_type: billingTypeFormValue }
          : {}),
        ...(frequencyFromApi != null ? { frequency: frequencyFromApi } : {}),
      };
    }
    return {};
  }

  const scheduleLater = truthyVisitFlag(
    src.is_schedule_later ?? src.schedule_later ?? rec.is_schedule_later,
  );
  const anyTime = truthyVisitFlag(
    src.is_any_time ?? src.is_anytime ?? rec.is_any_time,
  );

  const jtNum =
    pickNum(rec["type_key"]) ??
    pickNum(src["job_type"]) ??
    pickNum(src["job_type_key"]) ??
    pickNum(src["jobType"]) ??
    pickNum(rec["job_type"]) ??
    pickNum(rec["job_type_key"]);
  const visit_job_type: "1" | "2" =
    jobTypeFormValue ?? (jtNum === 2 ? "2" : "1");

  const repeatTypeRaw =
    src["repeat_type"] ??
    src["repeat_type_key"] ??
    src["repeatType"] ??
    rec["repeat_type"] ??
    rec["repeat_type_key"];
  const visit_repeat_type = repeatKeyFromApiValue(repeatTypeRaw);
  const customSchedule = normalizeCustomSchedule(src["custom_schedule"], {
    ...JOB_FORM_DEFAULT_VALUES.visit_custom_schedule,
    unit:
      visit_repeat_type === "custom"
        ? CUSTOM_SCHEDULE_UNIT_API.day
        : JOB_FORM_DEFAULT_VALUES.visit_custom_schedule.unit,
  });

  const endsOnStr =
    pickString(src, ["ends_on", "ends_at", "end_on", "recurrence_end_date"]) ??
    pickString(rec, ["ends_on", "ends_at"]) ??
    (visit_repeat_type !== "does_not_repeat"
      ? (pickString(src, ["end_date", "endDate"]) ??
        pickString(rec, ["end_date", "endDate"]))
      : null);
  const hasEndsOn = endsOnStr != null && String(endsOnStr).trim() !== "";
  const endAfterStr =
    pickString(src, ["end_after"]) ?? pickString(rec, ["end_after"]) ?? "";
  const endAfterNum = pickNum(src["end_after"]) ?? pickNum(rec["end_after"]);
  const hasEndAfterValue =
    (endAfterStr && endAfterStr !== "") ||
    (endAfterNum != null && endAfterNum > 0);
  const visit_end_condition: "" | "after" | "at" = hasEndAfterValue
    ? "after"
    : hasEndsOn
      ? "at"
      : "";

  const visit_end_after =
    endAfterStr && endAfterStr !== ""
      ? endAfterStr
      : endAfterNum != null
        ? String(endAfterNum)
        : "1";

  const rawEndAfterUnit =
    src["end_after_unit"] ??
    src["end_after_unit_key"] ??
    rec["end_after_unit"] ??
    rec["end_after_unit_key"];
  const visit_end_after_unit =
    rawEndAfterUnit != null && String(rawEndAfterUnit).trim() !== ""
      ? String(rawEndAfterUnit).trim()
      : "";

  const visit_is_send_email_for_users = truthyVisitFlag(
    src["is_send_email_for_users"] ?? rec["is_send_email_for_users"],
  );

  const userIds = pickUserIdStringArray(
    src["user_ids"] ?? src["assigned_user_ids"] ?? rec["user_ids"],
  );

  const instructions =
    pickString(src, ["instructions", "visit_instructions"]) ||
    pickString(rec, ["visit_instructions", "instructions"]) ||
    "";

  const reminderRaw =
    src["reminder"] ??
    src["reminder_key"] ??
    src["team_reminder"] ??
    rec["reminder_key"] ??
    rec["team_reminder"] ??
    rec["visit_reminder"] ??
    rec["visit_reminder_key"] ??
    rec["reminder"];
  const visit_team_reminder = mapApiTeamReminderToForm(reminderRaw);

  const visit_billing_type: "1" | "2" = billingTypeFormValue ?? "1";

  const frequency = frequencyFromApi ?? parseInvoiceFrequencyValue(undefined);

  return {
    ...(startDate != null && startDate !== ""
      ? { visit_start_date: startDate }
      : {}),
    ...(hasEndsOn && String(endsOnStr ?? "").trim() !== ""
      ? { visit_end_date: String(endsOnStr).trim() }
      : {}),
    ...(startTime != null && startTime !== ""
      ? { visit_start_time: startTime }
      : {}),
    ...(endTime != null && endTime !== "" ? { visit_end_time: endTime } : {}),
    visit_is_schedule_later: scheduleLater,
    visit_is_any_time: anyTime,
    visit_job_type,
    visit_repeat_type,
    visit_custom_schedule: customSchedule,
    visit_end_condition,
    visit_end_after,
    visit_end_after_unit,
    visit_instructions: instructions,
    visit_user_ids: userIds,
    visit_is_send_email_for_users,
    visit_team_reminder,
    visit_billing_type,
    frequency,
  };
}

/** Maps job view API to add/edit job form state (multipart field names align with `buildJobFormData`). */
export function mapJobDetailApiToEditFormState(raw: JobDetailApiResponse): {
  form: AddJobFormData;
  notes: RequestNote[];
  serviceItems: ProductServiceItem[];
  selectedClientName: string | null;
  selectedPropertyText: string | null;
} {
  const rec = raw as unknown as Record<string, unknown>;
  const client = raw.client ?? null;
  const address = raw.address ?? null;

  const clientId =
    pickNum(rec.client_id) ??
    (client && typeof client === "object"
      ? pickNum((client as { id?: unknown }).id)
      : undefined);

  const addressId =
    pickNum(rec.address_id) ??
    (address && typeof address === "object"
      ? pickNum((address as { id?: unknown }).id)
      : undefined);

  const userId =
    pickNum(rec.user_id) ?? extractJobAssigneeUserId(raw.sales_person);

  const titleStr = (raw.title ?? rec.name ?? "").toString().trim();
  const numberDigits = normalizeJobDetailNumber(raw.number ?? null, raw.id)
    .replace(/\D/g, "")
    .trim();

  const notesRaw = raw.notes;
  const notes: RequestNote[] = Array.isArray(notesRaw)
    ? notesRaw.map((n) => {
        const mapped = mapNoteApiToNote(n as NoteApi);
        return {
          id: mapped.id,
          content: mapped.content,
          attachments: mapped.attachments?.map((a) => ({
            id: a.id,
            url: a.url,
            name: a.name ?? "",
            size: a.size,
          })),
          related_links: mapped.related_links,
        };
      })
    : [];

  const productsRaw = pickJobProductLinesArray(rec);
  const serviceItems: ProductServiceItem[] = productsRaw.map((row, i) =>
    mapJobProductLineApiToServiceItem(row, i),
  );

  const addressTitle =
    address && typeof address === "object"
      ? pickString(address as Record<string, unknown>, ["title"])
      : undefined;

  const visit = extractVisitRecord(rec);
  const visitPartial = mapVisitRecordToFormPartial(rec, visit);
  const billingFromJobRoot = mapJobBillingTypeToFormValue(rec, visit);
  const jobTypeFromJobRoot = mapJobTypeToFormValue(rec, visit);
  const frequencyFromJobRoot = mapJobFrequencyToFormValue(rec, visit);

  return {
    form: {
      ...JOB_FORM_DEFAULT_VALUES,
      name: titleStr,
      client_id: clientId != null ? String(clientId) : "",
      address_id: addressId != null ? String(addressId) : "",
      number: numberDigits || "",
      user_id: userId != null ? String(userId) : "",
      ...visitPartial,
      ...(jobTypeFromJobRoot != null
        ? { visit_job_type: jobTypeFromJobRoot }
        : {}),
      ...(billingFromJobRoot != null
        ? { visit_billing_type: billingFromJobRoot }
        : {}),
      ...(frequencyFromJobRoot != null
        ? { frequency: frequencyFromJobRoot }
        : {}),
      remind_to_invoice_on_close: truthyVisitFlag(
        rec["remind_to_invoice_on_close"],
      ),
    },
    notes,
    serviceItems,
    selectedClientName: buildJobDetailClientName(client) || null,
    selectedPropertyText:
      (addressTitle != null && addressTitle !== "" ? addressTitle : null) ||
      formatJobDetailLocation(address) ||
      null,
  };
}

export interface JobDetailsBundle {
  job: Job;
  raw: JobDetailApiResponse;
}

/** Maps job view API (snake_case) to app `Job` for detail screens. */
export function mapJobDetailApiToJob(raw: JobDetailApiResponse): Job {
  const client = raw.client ?? undefined;
  const address = raw.address ?? undefined;
  const resolved = resolveJobStatus({
    status_key: raw.status_key ?? undefined,
    status_value: raw.status_value ?? undefined,
  });

  const titleKeyRaw = client?.title_key;
  const title_key =
    typeof titleKeyRaw === "number" && Number.isFinite(titleKeyRaw)
      ? titleKeyRaw
      : Number(titleKeyRaw) || 0;
  const title_value =
    client?.title_value != null ? String(client.title_value) : "";

  const rawRecord = raw as unknown as Record<string, unknown>;
  const createdAt = pickString(rawRecord, ["created_at", "createdAt"]) ?? "";
  const updatedAt = pickString(rawRecord, ["updated_at", "updatedAt"]) ?? "";
  const description =
    pickString(rawRecord, ["description", "overview_details"]) ?? "";
  const notesRaw = raw.notes;
  const notes: Note[] = Array.isArray(notesRaw)
    ? notesRaw.map((n) => mapNoteApiToNote(n as NoteApi))
    : [];
  const customFieldsRaw = raw.custom_fields;
  const customFields: ClientCustomFieldViewRow[] = Array.isArray(customFieldsRaw)
    ? customFieldsRaw.map((cf) => cf as ClientCustomFieldViewRow)
    : []; 
  return {
    id: raw.id,
    jobId: formatJobDisplayId(
      normalizeJobDetailNumber(raw.number ?? null, raw.id),
    ),
    frequency_value: raw.frequency_value ?? "",
    title: raw.title?.trim() ?? "",
    createdAt,
    updatedAt,
    description,
    status: resolved.status,
    statusKey: resolved.statusKey,
    statusLabel: resolved.statusLabel,
    clientName: buildJobDetailClientName(client),
    clientTitle:
      Number(client?.title_key) !== 0 ? (client?.title_value ?? "") : "",
    clientStatus: clientBadgeStatus(client?.status_key, client?.status_value),
    clientStatusKey: client?.status_key ?? 0,
    clientStatusLabel: client?.status_value ?? "",
    companyName: client?.company_name?.trim() || undefined,
    street: address?.street?.trim() ?? "",
    city: address?.city?.trim() ?? "",
    province: address?.province?.trim() ?? "",
    location: formatJobDetailLocation(address),
    title_key,
    title_value,
    totalCost: null,
    firstVisitDate: null,
    isRecurring: undefined,
    isClosed: readJobIsClosedFromViewResponse(raw),
    clientId: client?.id ?? undefined,
    clientImageUrl: undefined,
    scheduleAssessments: undefined,
    notes,
    salesPerson: mapSalesPerson(raw.sales_person),
    quote: mapJobDetailQuote(raw.quote),
    serviceRequest: mapJobDetailServiceRequest(raw.service_request),
    jobValue: pickString(rawRecord, ["type_value"]) ?? "",
    customFields,
  };
}

function unwrapJobDetailBody(
  body: { data: JobDetailApiResponse } | JobDetailApiResponse,
): JobDetailApiResponse {
  return body &&
    typeof body === "object" &&
    "data" in body &&
    (body as { data: JobDetailApiResponse }).data != null
    ? (body as { data: JobDetailApiResponse }).data
    : (body as JobDetailApiResponse);
}

/** Job detail screen — `GET .../member/jobs/view/:id`. */
async function fetchJobDetailsViewBundle(
  jobId: string,
): Promise<JobDetailsBundle> {
  const { data: body } = await instance.get<
    { data: JobDetailApiResponse } | JobDetailApiResponse
  >(`${jobsListUrl()}/view/${jobId}`);
  const raw = unwrapJobDetailBody(body);
  return { job: mapJobDetailApiToJob(raw), raw };
}

/** Edit form hydrate — `GET .../member/jobs/:id` (resource show, not `/view/`). */
async function fetchJobDetailsShowBundle(
  jobId: string,
): Promise<JobDetailsBundle> {
  const { data: body } = await instance.get<
    { data: JobDetailApiResponse } | JobDetailApiResponse
  >(`${jobsListUrl()}/${jobId}`);
  const raw = unwrapJobDetailBody(body);
  return { job: mapJobDetailApiToJob(raw), raw };
}

/** GET `.../member/jobs/:jobId/products-services` — line items for the job detail Products / Services tab. */
function jobProductsServicesUrl(jobId: string) {
  return `${jobsListUrl()}/${encodeURIComponent(jobId)}/products-services`;
}

function mapJobProductAttachments(raw: unknown): JobProductLineAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((a, i) => {
    const o = (a ?? {}) as Record<string, unknown>;
    return {
      id: pickNum(o.id, i),
      name: String(o.name ?? ""),
      url: String(o.url ?? ""),
      size: typeof o.size === "string" ? o.size : undefined,
    };
  });
}

/** Avoid matching nested attachment rows (they have `name` + `id` but no line totals). */
function looksLikeJobProductLine(o: Record<string, unknown>): boolean {
  if (typeof o.name !== "string") return false;
  if (
    o.product_id != null ||
    o.product_and_service_id != null ||
    typeof o.quantity === "number" ||
    o.unit_price != null ||
    o.total != null
  )
    return true;
  return o.item_type_key != null;
}

/**
 * Supports `{ data: [...] }`, nested `[[{...}]]`, and mixed wrappers by walking the tree
 * and collecting objects that look like product line rows.
 */
function extractJobProductLineRows(body: unknown): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const walk = (x: unknown): void => {
    if (x == null) return;
    if (Array.isArray(x)) {
      x.forEach(walk);
      return;
    }
    if (typeof x === "object") {
      const o = x as Record<string, unknown>;
      if (looksLikeJobProductLine(o)) {
        out.push(o);
        return;
      }
      for (const v of Object.values(o)) walk(v);
    }
  };
  walk(body);
  return out;
}

function mapJobProductLineFromApi(
  raw: Record<string, unknown>,
  index: number,
): JobProductLineItem {
  const id = pickNum(raw.id, index);
  return {
    id,
    productId: pickNum(raw.product_id ?? raw.product_and_service_id, 0),
    name: String(raw.name ?? ""),
    quantity: pickNum(raw.quantity, 0),
    unitCost: pickNum(raw.unit_cost, 0),
    markup: pickNum(raw.markup, 0),
    unitPrice: pickNum(raw.unit_price, 0),
    total: pickNum(raw.total, 0),
    description: pickString(raw, ["description"]) ?? undefined,
    attachments: mapJobProductAttachments(raw.attachments),
    itemTypeKey:
      raw.item_type_key != null ? pickNum(raw.item_type_key) : undefined,
    itemTypeValue: pickString(raw, ["item_type_value"]) ?? undefined,
  };
}

export async function getJobProductsServices(
  jobId: string,
  options?: { visitId?: number },
): Promise<JobProductLineItem[]> {
  const visitId = options?.visitId;
  const url =
    visitId != null && visitId > 0
      ? `${jobProductsServicesUrl(jobId)}?visit_id=${encodeURIComponent(String(visitId))}`
      : jobProductsServicesUrl(jobId);
  const { data: body } = await instance.get<unknown>(url);
  return parseJobProductsServicesBody(body);
}

/** Parses `GET …/jobs/:id/products-services` (or grouped invoice jobs/products rows). */
export function parseJobProductsServicesBody(body: unknown): JobProductLineItem[] {
  const rows = extractJobProductLineRows(body);
  return rows.map((row, i) => mapJobProductLineFromApi(row, i));
}

export function useJobProductsServices(jobId: string | undefined) {
  return useQuery({
    queryKey: ["jobs", jobId, "products-services"],
    queryFn: () => getJobProductsServices(jobId!),
    enabled: Boolean(jobId),
  });
}

export function useUpdateJobStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ jobId, status }: { jobId: string; status?: number }) =>
      updateJobStatus(jobId, status),
    onSuccess: (_, { jobId }) => {
      queryClient.invalidateQueries({ queryKey: ["jobs", "view", jobId] });
      // toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
    },
  });
}

/** Paginated jobs list with infinite scroll (filters without `page`). */
export function useInfiniteJobs(
  params: Omit<GetJobsParams, "page"> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["jobs", "infinite", params],

    queryFn: ({ pageParam }) =>
      getJobs({
        ...params,
        page: pageParam as number,
      }),
    enabled: enabled && params != null,
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta;
      if (m == null) return undefined;
      const current = Number(m.current_page);
      const last = Number(m.last_page);
      if (!Number.isFinite(current) || !Number.isFinite(last) || last < 1) {
        return undefined;
      }
      if (current >= last) return undefined;
      return current + 1;
    },
  });
}

/** Job detail page (`/jobs/:jobId`) — uses the **view** endpoint. */
export function useGetJobDetails(jobId: string) {
  return useQuery({
    queryKey: ["jobs", "view", jobId],
    queryFn: () => fetchJobDetailsViewBundle(jobId),
    enabled: Boolean(jobId),
  });
}

export function getVisitsJob(
  jobId: string,
  params: GetVisitsParams | undefined,
) {
  return instance.get<unknown>(
    `${jobsListUrl()}/${encodeURIComponent(jobId)}/visits`,
    {
      params: params ?? {},
      paramsSerializer: (p) =>
        serializeVisitsListQueryParams(p as GetVisitsParams),
    },
  );
}

export function createVisit(jobId: string, data: unknown) {
  return instance.post(
    `${jobsListUrl()}/${encodeURIComponent(jobId)}/visits`,
    data,
  );
}

/** Bulk update schedule for all visits: `PUT .../member/jobs/:jobId/visits`. */
export function updateJobVisits(jobId: string, data: unknown) {
  return instance.put<unknown>(
    `${jobsListUrl()}/${encodeURIComponent(jobId)}/visits`,
    data,
    { headers: { Accept: "application/json" } },
  );
}

export function getVisit(jobId: string, visitId: string) {
  return instance.get(
    `${jobsListUrl()}/${encodeURIComponent(jobId)}/visits/view/${encodeURIComponent(visitId)}`,
  );
}

export function getVisitShow(jobId: string, visitId: string) {
  return instance.get(
    `${jobsListUrl()}/${encodeURIComponent(jobId)}/visits/${encodeURIComponent(visitId)}`,
  );
}

/** Laravel-style `{ data: visit }` or a raw visit object from GET visit show. */
function unwrapVisitShowBody(body: { data: unknown } | unknown): unknown {
  if (body == null) return null;
  if (typeof body !== "object") return body;
  const o = body as { data?: unknown };
  return o.data != null && typeof o.data === "object" ? o.data : body;
}

export function updateVisit(jobId: string, visitId: string, data: unknown) {
  return instance.put(
    `${jobsListUrl()}/${encodeURIComponent(jobId)}/visits/${encodeURIComponent(visitId)}`,
    data,
  );
}

export function deleteVisit(jobId: string, visitId: string) {
  return instance.delete(
    `${jobsListUrl()}/${encodeURIComponent(jobId)}/visits/${encodeURIComponent(visitId)}`,
  );
}

export const VISIT_COMPLETED_STATUS_ID = 5;

export function updateVisitStatus(
  jobId: string,
  visitId: string,
  status: number | undefined,
) {
  return instance.put(
    `${jobsListUrl()}/${encodeURIComponent(jobId)}/visits/${encodeURIComponent(visitId)}/status`,
    { status },
    { headers: { Accept: "application/json" } },
  );
}

export function useGetVisitsJob(
  jobId: string,
  params: Omit<GetVisitsParams, "page"> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["visits", "infinite", jobId, params],

    queryFn: async ({ pageParam }) => {
      const { data: body } = await getVisitsJob(jobId, {
        ...(params ?? {}),
        page: pageParam as number,
      });
      const { rows, meta } = parseMemberPaginatedList(body, "jobs");
      const summary = (body as { summary: Record<string, unknown> }).summary;
      return { data: rows, meta, summary };
    },
    enabled: enabled && params != null,
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta;
      if (m == null) return undefined;
      const current = Number(m.current_page);
      const last = Number(m.last_page);
      if (!Number.isFinite(current) || !Number.isFinite(last) || last < 1) {
        return undefined;
      }
      if (current >= last) return undefined;
      return current + 1;
    },
  });
}

export function useCreateVisit(jobId: string, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => createVisit(jobId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["visits", "infinite", jobId],
      });
      queryClient.invalidateQueries({ queryKey: ["job-visits-count", jobId] });
      onSuccess?.();
    },
  });
}

export type UseUpdateVisitStatusOptions = {
  onSuccess?: () => void;
  /** Client id used in `useGetClientVisits` query keys (client tab). */
  visitsListClientId?: string;
  visitsListKind?: "client" | "property";
};

function normalizeUpdateVisitStatusOptions(
  options?: UseUpdateVisitStatusOptions | (() => void),
): UseUpdateVisitStatusOptions {
  if (typeof options === "function") return { onSuccess: options };
  return options ?? {};
}

export function useUpdateVisitStatus(
  defaultJobId: string,
  options?: UseUpdateVisitStatusOptions | (() => void),
) {
  const queryClient = useQueryClient();
  const { onSuccess, visitsListClientId, visitsListKind } =
    normalizeUpdateVisitStatusOptions(options);
  return useMutation({
    mutationFn: ({
      visitId,
      status,
      jobId,
    }: {
      visitId: string;
      status: number | undefined;
      jobId?: string;
    }) => updateVisitStatus(jobId ?? defaultJobId, visitId, status),
    onSuccess: (_data, variables) => {
      const resolvedJobId = variables.jobId ?? defaultJobId;
      queryClient.invalidateQueries({
        queryKey: ["visits", "infinite", resolvedJobId],
      });
      queryClient.invalidateQueries({
        queryKey: ["jobs", "view", resolvedJobId],
      });
      if (visitsListClientId && visitsListKind === "client") {
        queryClient.invalidateQueries({
          queryKey: ["visits", "infinite", "client", visitsListClientId],
        });
      } else if (visitsListClientId && visitsListKind === "property") {
        queryClient.invalidateQueries({
          queryKey: ["visits", "infinite", visitsListClientId],
        });
      }
      queryClient.invalidateQueries({
        queryKey: ["visits", "view", resolvedJobId, variables.visitId],
      });
      queryClient.invalidateQueries({
        queryKey: ["visits", "show", resolvedJobId, variables.visitId],
      });
      onSuccess?.();
    },
  });
}

export function useGetVisit(
  id: string,
  visitId: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["visits", "view", id, visitId],
    queryFn: async () => {
      const { data: body } = await getVisit(id, visitId);
      return unwrapVisitShowBody(body);
    },
    enabled: Boolean(id) && Boolean(visitId) && (options?.enabled ?? true),
  });
}

export function useGetVisitShow(
  id: string,
  visitId: string,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["visits", "show", id, visitId],
    queryFn: async () => {
      const { data: body } = await getVisitShow(id, visitId);
      return unwrapVisitShowBody(body);
    },
    enabled: Boolean(id) && Boolean(visitId) && (options?.enabled ?? true),
  });
}

export type UseUpdateVisitOptions = {
  onSuccess?: () => void;
  /**
   * For client/property visit lists, the **client id** used in infinite-query keys
   * (`useGetClientVisits` / `useGetVisitsProperty`). The visit API still uses the visit's job id
   * (`jobIdForVisitApi`); this id is only for invalidating the list after save.
   */
  visitsListClientId?: string;
};

export function useUpdateVisit(
  jobIdForVisitApi: string,
  moduleName: string,
  options?: UseUpdateVisitOptions,
) {
  const queryClient = useQueryClient();
  const { onSuccess: onSuccessCb, visitsListClientId } = options ?? {};
  return useMutation({
    mutationFn: ({ visitId, data }: { visitId: string; data: unknown }) =>
      updateVisit(jobIdForVisitApi, visitId, data),
    onSuccess: (_data, variables) => {
      if (moduleName === "job") {
        queryClient.invalidateQueries({
          queryKey: ["visits", "infinite", jobIdForVisitApi],
        });
        queryClient.invalidateQueries({
          queryKey: ["visits", "view", jobIdForVisitApi, variables.visitId],
        });
        queryClient.invalidateQueries({
          queryKey: ["visits", "show", jobIdForVisitApi, variables.visitId],
        });
      } else if (moduleName === "client") {
        const listId = visitsListClientId ?? jobIdForVisitApi;
        queryClient.invalidateQueries({
          queryKey: ["visits", "infinite", "client", listId],
        });
        queryClient.invalidateQueries({
          queryKey: ["visits", "view", jobIdForVisitApi, variables.visitId],
        });
        queryClient.invalidateQueries({
          queryKey: ["visits", "show", jobIdForVisitApi, variables.visitId],
        });
      } else if (moduleName === "property") {
        const listId = visitsListClientId ?? jobIdForVisitApi;
        queryClient.invalidateQueries({
          queryKey: ["visits", "infinite", listId],
        });
        queryClient.invalidateQueries({
          queryKey: ["visits", "view", jobIdForVisitApi, variables.visitId],
        });
        queryClient.invalidateQueries({
          queryKey: ["visits", "show", jobIdForVisitApi, variables.visitId],
        });
      }
      onSuccessCb?.();
    },
  });
}

export function useUpdateJobVisits(jobId: string, onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => updateJobVisits(jobId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["visits", "infinite", jobId],
      });
      queryClient.invalidateQueries({ queryKey: ["job-visits-count", jobId] });
      queryClient.invalidateQueries({ queryKey: ["jobs", "view", jobId] });
      queryClient.invalidateQueries({ queryKey: ["jobs", "show", jobId] });
      onSuccess?.();
    },
  });
}

export type UseDeleteVisitOptions = {
  onSuccess?: () => void;
  /** Same as `useUpdateVisit` — client id for client/property visit infinite lists. */
  visitsListClientId?: string;
  moduleName?: string;
};

function normalizeDeleteVisitOptions(
  options?: UseDeleteVisitOptions | (() => void),
): UseDeleteVisitOptions {
  if (typeof options === "function") return { onSuccess: options };
  return options ?? {};
}

export function useDeleteVisit(
  defaultJobId: string,
  options?: UseDeleteVisitOptions | (() => void),
) {
  const queryClient = useQueryClient();
  const { onSuccess, visitsListClientId, moduleName } =
    normalizeDeleteVisitOptions(options);
  return useMutation({
    mutationFn: (variables: string | { visitId: string; jobId?: string }) => {
      const visitId =
        typeof variables === "string" ? variables : variables.visitId;
      const resolvedJobId =
        typeof variables === "string"
          ? defaultJobId
          : (variables.jobId ?? defaultJobId);
      return deleteVisit(resolvedJobId, visitId);
    },
    onSuccess: (_data, variables) => {
      const visitId =
        typeof variables === "string" ? variables : variables.visitId;
      const resolvedJobId =
        typeof variables === "string"
          ? defaultJobId
          : (variables.jobId ?? defaultJobId);
      queryClient.invalidateQueries({
        queryKey: ["visits", "infinite", resolvedJobId],
      });
      if (visitsListClientId && moduleName === "client") {
        queryClient.invalidateQueries({
          queryKey: ["visits", "infinite", "client", visitsListClientId],
        });
      } else if (visitsListClientId && moduleName === "property") {
        queryClient.invalidateQueries({
          queryKey: ["visits", "infinite", visitsListClientId],
        });
      }
      queryClient.invalidateQueries({
        queryKey: ["visits", "view", resolvedJobId, visitId],
      });
      queryClient.invalidateQueries({
        queryKey: ["visits", "show", resolvedJobId, visitId],
      });
      queryClient.invalidateQueries({
        queryKey: ["job-visits-count", resolvedJobId],
      });
      onSuccess?.();
    },
  });
}
/** Add/edit job form in edit mode — uses the normal **GET** `.../jobs/:id` show endpoint. */
export function useGetJobDetailsForEdit(jobId: string) {
  return useQuery({
    queryKey: ["jobs", "show", jobId],
    queryFn: () => fetchJobDetailsShowBundle(jobId),
    enabled: Boolean(jobId),
  });
}
