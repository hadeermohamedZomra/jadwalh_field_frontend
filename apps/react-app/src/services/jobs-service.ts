/**
 * Jobs list API — separate from service requests (`request-service`).
 * Endpoint: GET `.../member/jobs` with query `page`, `search`, `date`, repeated `status` (see `jobsListQueryParams`).
 * Row shape matches `ServiceRequestApi` for mapping; backend may wrap rows as `jobs` or Laravel `data` + `meta`.
 */

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { NoteApi, ServiceRequestApi } from "./types";
import type { ServiceRequestsListResponse } from "./types";
import type {
  Job,
  JobProductLineAttachment,
  JobProductLineItem,
} from "@/modules/jobs/types";
import type { Note } from "@/modules/requests/components/note/types";
import { resolveServiceRequestStatus } from "@/modules/requests/service-request-status";
import {
  mapApiToRequest,
  mapNoteApiToNote,
  normalizeServiceRequestListRow,
} from "./request-service";
import { parseMemberPaginatedList } from "./member-list-parse";
import { mapDummyRawToJobProductLineItems } from "./job-products-dummy";

/** `false` = call GET `.../member/jobs/:jobId/products-services`. `true` = static dummy list for UI. */
const USE_DUMMY_JOB_PRODUCTS = true;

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
  if (body == null || typeof body !== "object") return undefined;
  const o = body as Record<string, unknown>;
  let raw: Record<string, unknown> | undefined;
  if (o.stats && typeof o.stats === "object" && !Array.isArray(o.stats)) {
    raw = o.stats as Record<string, unknown>;
  } else if (o.data && typeof o.data === "object" && !Array.isArray(o.data)) {
    const d = o.data as Record<string, unknown>;
    if (d.stats && typeof d.stats === "object" && !Array.isArray(d.stats)) {
      raw = d.stats as Record<string, unknown>;
    }
  }
  if (!raw) return undefined;

  return {
    ending_soon: numStat(raw.ending_soon ?? raw.endingSoon),
    late: numStat(raw.late ?? raw.late_count),
    invoicing: numStat(
      raw.invoicing ?? raw.requires_invoices ?? raw.requiresInvoices,
    ),
    action_required: numStat(raw.action_required ?? raw.actionRequired),
    unscheduled: numStat(raw.unscheduled ?? raw.unscheduled_count),
  };
}

/** Query params for the jobs index (aligned with service-requests filters where applicable). */
export interface GetJobsParams {
  page?: number;
  search?: string;
  date?: string;
  status?: number[];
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
    "amount",
  ]);
  const firstVisitDate =
    pickString(raw, [
      "first_visit_date",
      "next_visit_date",
      "first_incomplete_visit_date",
    ]) ?? null;

  const isRecurring =
    raw.is_recurring === true ||
    raw.is_recurring === 1 ||
    (typeof raw.recurrence_type === "string" &&
      /recurr|repeat|subscription/i.test(raw.recurrence_type));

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
  const extra = mapJobExtraFields(normalized);
  const raw = normalized as unknown as Record<string, unknown>;

  const jobId =
    pickString(raw, ["job_id", "request_id", "requestId"]) ?? String(r.id);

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
    status: r.status,
    statusKey: r.statusKey,
    statusLabel: r.statusLabel,
    clientName: r.clientName,
    companyName: r.companyName,
    street: r.street ?? "",
    city: r.city ?? "",
    province: r.province ?? "",
    location: r.location ?? "",
    title: r.title,
    clientId: r.clientId,
    clientImageUrl: r.clientImageUrl,
    jobValue: pickString(raw, ["job_value", "jobValue"]) ?? "",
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
  for (const s of p.status ?? []) {
    sp.append("status", String(s));
  }
  return sp;
}

async function fetchJobsPaginated(params?: GetJobsParams): Promise<{
  rows: ServiceRequestApi[];
  meta: ServiceRequestsListResponse["meta"];
  stats?: JobsListOverviewStats;
}> {
  const { data: body } = await instance.get<unknown>(jobsListUrl(), {
    params: jobsListQueryParams(params),
  });
  const parsed = parseMemberPaginatedList(body, "jobs");
  const stats = extractJobsOverviewStats(body);
  return { ...parsed, stats };
}

export async function getJobs(
  params?: GetJobsParams,
): Promise<{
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

/** GET `.../member/jobs/view/:id` — snake_case payload from API. */
export interface JobDetailApiResponse {
  id: number;
  title?: string | null;
  /** e.g. `"#49"` or `"49"` */
  number?: string | null;
  status_key?: number | null;
  status_value?: string | null;
  client?: {
    title_key?: number | null;
    title_value?: string | null;
    first_name?: string | null;
    last_name?: string | null;
    company_name?: string | null;
  } | null;
  address?: {
    street?: string | null;
    city?: string | null;
    province?: string | null;
  } | null;
  sales_person?: string | null | Record<string, unknown>;
  notes?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
  description?: string | null;
  job_value?: string | null;
}

function buildJobDetailClientName(
  client: JobDetailApiResponse["client"],
): string {
  if (!client) return "";
  const company = client.company_name?.trim();
  if (company) return company;
  const first = client.first_name?.trim() ?? "";
  const last = client.last_name?.trim() ?? "";
  return [first, last].filter(Boolean).join(" ").trim();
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

function mapSalesPerson(raw: JobDetailApiResponse["sales_person"]): string | undefined {
  if (raw == null) return undefined;
  if (typeof raw === "string") {
    const t = raw.trim();
    return t || undefined;
  }
  if (typeof raw === "object" && raw !== null && "name" in raw) {
    const n = (raw as { name: unknown }).name;
    if (typeof n === "string" && n.trim()) return n.trim();
  }
  return undefined;
}


/** Maps job view API (snake_case) to app `Job` for detail screens. */
export function mapJobDetailApiToJob(raw: JobDetailApiResponse): Job {
  const client = raw.client ?? undefined;
  const address = raw.address ?? undefined;
  const resolved = resolveServiceRequestStatus({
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
  const createdAt =
    pickString(rawRecord, ["created_at", "createdAt"]) ?? "";
  const updatedAt =
    pickString(rawRecord, ["updated_at", "updatedAt"]) ?? "";
  const description =
    pickString(rawRecord, ["description", "overview_details"]) ?? "";
  const notesRaw = raw.notes;
  const notes: Note[] = Array.isArray(notesRaw)
    ? notesRaw.map((n) => mapNoteApiToNote(n as NoteApi))
    : [];

  return {
    id: raw.id,
    jobId: normalizeJobDetailNumber(raw.number ?? null, raw.id),
    title: raw.title?.trim() ?? "",
    createdAt,
    updatedAt,
    description,
    status: resolved.status,
    statusKey: resolved.statusKey,
    statusLabel: resolved.statusLabel,
    clientName: buildJobDetailClientName(client),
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
    clientId: undefined,
    clientImageUrl: undefined,
    scheduleAssessments: undefined,
    notes,
    salesPerson: mapSalesPerson(raw.sales_person),
    jobValue: pickString(rawRecord, ["type_value"]) ?? "",
  };
}

async function getJobDetails(jobId: string): Promise<Job> {
  const { data } = await instance.get<{ data: JobDetailApiResponse }>(
    `${jobsListUrl()}/view/${jobId}`,
  );
  return mapJobDetailApiToJob(data.data);
}

/** GET `.../member/jobs/:jobId/products-services` — line items for the job detail Products / Services tab. */
function jobProductsServicesUrl(jobId: string) {
  return `${jobsListUrl()}/${encodeURIComponent(jobId)}/products-services`;
}

function pickNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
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
): Promise<JobProductLineItem[]> {
  if (USE_DUMMY_JOB_PRODUCTS) {
    void jobId;
    return Promise.resolve(mapDummyRawToJobProductLineItems());
  }
  const { data: body } = await instance.get<unknown>(
    jobProductsServicesUrl(jobId),
  );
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

/** Paginated jobs list with infinite scroll (filters without `page`). */
export function useInfiniteJobs(
  params: Omit<GetJobsParams, "page"> | undefined,
) {
  return useInfiniteQuery({
    queryKey: ["jobs", "infinite", params],
    queryFn: ({ pageParam }) =>
      getJobs({
        ...params,
        page: pageParam as number,
      }),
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

export function useGetJobDetails(jobId: string) {
  return useQuery({
    queryKey: ["jobs", "view", jobId],
    queryFn: () => getJobDetails(jobId),
    enabled: Boolean(jobId),
  });
}

