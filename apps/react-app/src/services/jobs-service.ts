/**
 * Jobs list API — separate from service requests (`request-service`).
 * Endpoint: GET {{url}}/:tenant/member/jobs?page=1&search=&status[]=
 * Row shape matches `ServiceRequestApi` for mapping; backend may wrap rows as `jobs` or Laravel `data` + `meta`.
 */

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getAuthTenant, getAuthToken } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { NoteApi, ServiceRequestApi } from "./types";
import type { ServiceRequestsListResponse } from "./types";
import type { Job } from "@/modules/jobs/types";
import type { Note } from "@/modules/requests/components/note/types";
import { resolveServiceRequestStatus } from "@/modules/requests/service-request-status";
import {
  mapApiToRequest,
  mapNoteApiToNote,
  normalizeServiceRequestListRow,
} from "./request-service";
import { parseMemberPaginatedList } from "./member-list-parse";
import type { AddJobFormData } from "@/modules/jobs/components/addJob/constants";
import { NOTE_RELATED_LINK_KEYS } from "@/modules/requests/components/note/noteRelatedLinks";
import type { RequestNote } from "@/modules/requests/components/note/types";
import type {
  ProductAttachment,
  ProductServiceItem,
} from "@/modules/requests/components/types";

const jobsListUrl = () => `${getApiBase()}/${getAuthTenant()}/member/jobs`;

/** Multipart field prefix for job lines: `products[0][product_id]`, etc. */
export const JOB_PRODUCTS_FORM_KEY = "products";

export interface BuildJobFormDataInput {
  data: AddJobFormData;
  notes: RequestNote[];
  serviceItems: ProductServiceItem[];
  /** When set, includes update-only fields (note ids, product line ids, `job_id`, delete_attachments, etc.). */
  editJobId?: string;
  /** Existing line ids the user removed in the editor (multipart `deleted_products[]`). */
  deletedProductLineIds?: number[];
}

/**
 * Multipart body for POST `.../member/jobs` or PUT `.../member/jobs/:id`.
 * FormData keys must match the API exactly (e.g. `products[0][unit_price]`, `markup`, not camelCase).
 */
export function buildJobFormData(input: BuildJobFormDataInput): FormData {
  const { data, notes, serviceItems, editJobId, deletedProductLineIds } =
    input;
  const isEdit = editJobId != null && editJobId !== "";
  const jobIdNum = isEdit ? parseInt(editJobId, 10) : NaN;

  const formData = new FormData();

  formData.append("module", "job");

  formData.append("title", data.name.trim());
  formData.append("number", data.number.replace(/\D/g, ""));
  formData.append("client_id", data.client_id);
  formData.append("address_id", data.address_id);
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
          formData.append(
            `notes[${i}][related_links][${linkIdx}]`,
            String(v),
          );
          linkIdx += 1;
        }
      }
    }
  });

  serviceItems.forEach((item, i) => {
    const qty = Number(item.qty) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    const catalogProductId =
      item.productId != null &&
      Number.isFinite(item.productId) &&
      item.productId > 0
        ? item.productId
        : 0;
    const unitCost =
      item.unitCost != null && Number.isFinite(item.unitCost)
        ? item.unitCost
        : 0;
    const markup =
      item.markupPercent != null && Number.isFinite(item.markupPercent)
        ? item.markupPercent
        : 0;

    const p = `${JOB_PRODUCTS_FORM_KEY}[${i}]`;

    if (isEdit && Number.isFinite(jobIdNum)) {
      formData.append(`${p}[job_id]`, String(jobIdNum));
    }
    if (
      isEdit &&
      item.serverLineId != null &&
      Number.isFinite(item.serverLineId)
    ) {
      formData.append(`${p}[id]`, String(item.serverLineId));
    }

    formData.append(`${p}[product_id]`, String(catalogProductId));
    formData.append(`${p}[title]`, item.title?.trim() ?? "");
    formData.append(`${p}[quantity]`, String(qty));
    formData.append(`${p}[unit_cost]`, String(unitCost));
    formData.append(`${p}[markup]`, String(markup));
    formData.append(`${p}[unit_price]`, String(unitPrice));
    formData.append(`${p}[total]`, String(qty * unitPrice));
    formData.append(`${p}[description]`, item.description?.trim() ?? "");

    if (item.removeProductImage) {
      formData.append(`${p}[remove_image]`, "1");
    }

    const imageAttachment = (item.attachments ?? []).find(
      (a): a is ProductAttachment & { file: File } => a.file != null,
    );
    if (imageAttachment?.file) {
      formData.append(
        `${p}[image]`,
        imageAttachment.file,
        imageAttachment.name || imageAttachment.file.name,
      );
    }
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

  return formData;
}

export function buildCreateJobFormData(
  input: Omit<BuildJobFormDataInput, "editJobId">,
): FormData {
  return buildJobFormData(input);
}

export async function createJob(formData: FormData): Promise<unknown> {
  const { data } = await instance.post<unknown>(jobsListUrl(), formData, {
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
    notes,
    ...extra,
  };
}

async function fetchJobsPaginated(params?: GetJobsParams): Promise<{
  rows: ServiceRequestApi[];
  meta: ServiceRequestsListResponse["meta"];
}> {
  const listParams = { page: 1, ...params };
  const { data: body } = await instance.get<unknown>(jobsListUrl(), {
    params: { module: "job", ...listParams },
  });
  return parseMemberPaginatedList(body, "jobs");
}

export async function getJobs(
  params?: GetJobsParams,
): Promise<{ data: Job[]; meta: ServiceRequestsListResponse["meta"] }> {
  const { rows, meta } = await fetchJobsPaginated(params);
  return {
    data: rows.map((row) => mapApiToJob(row)),
    meta,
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
  } | null;
  address?: {
    id?: number | null;
    title?: string | null;
    street?: string | null;
    city?: string | null;
    province?: string | null;
  } | null;
  sales_person?: string | null | Record<string, unknown>;
  /** Job lines from GET job show (preferred). */
  products_and_services?: unknown;
  /** Legacy/alternate key some payloads may use. */
  products?: unknown;
  notes?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
  description?: string | null;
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

function pickNum(v: unknown): number | undefined {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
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

function attachmentFromUrlString(
  url: string,
  fallbackName = "image",
): ProductAttachment {
  const t = url.trim();
  return {
    url: t,
    name: t.split("/").filter(Boolean).pop() ?? fallbackName,
  };
}

function productAttachmentsFromLineApi(
  p: Record<string, unknown>,
): ProductAttachment[] {
  if (typeof p.image === "string" && p.image.trim()) {
    return [attachmentFromUrlString(p.image)];
  }
  if (typeof p.image_url === "string" && p.image_url.trim()) {
    return [attachmentFromUrlString(p.image_url)];
  }
  const imageFile = asRecord(p.image_file);
  if (imageFile) {
    const u =
      typeof imageFile.url === "string" ? imageFile.url.trim() : "";
    if (u) {
      return [
        {
          url: u,
          name:
            typeof imageFile.name === "string" && imageFile.name.trim()
              ? imageFile.name
              : u.split("/").filter(Boolean).pop() ?? "image",
        },
      ];
    }
  }

  const att = p.attachments;
  if (Array.isArray(att)) {
    return att.map((a) =>
      typeof a === "string"
        ? { url: a, name: a.split("/").filter(Boolean).pop() ?? "file" }
        : {
            url:
              typeof (a as { url?: unknown }).url === "string"
                ? (a as { url: string }).url
                : "",
            name:
              typeof (a as { name?: unknown }).name === "string"
                ? (a as { name: string }).name
                : "file",
          },
    );
  }
  const img = p.image;
  if (img && typeof img === "object" && img !== null) {
    const o = img as { url?: unknown; name?: unknown };
    const url = typeof o.url === "string" ? o.url.trim() : "";
    if (url) {
      return [
        {
          url,
          name:
            typeof o.name === "string" && o.name.trim()
              ? o.name
              : url.split("/").filter(Boolean).pop() ?? "image",
        },
      ];
    }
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
    asRecord(p.product) ??
    asRecord(p.product_service) ??
    asRecord(p.service);

  let pid =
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

  const qty =
    pickNum(p.quantity) ?? pickNum(p.qty) ?? pickNum(p.amount) ?? 0;
  let unitPrice =
    pickNum(p.unit_price) ??
    pickNum(p.unitPrice) ??
    pickNum(p.price) ??
    pickNum(p.sale_price) ??
    0;
  const lineTotal =
    pickNum(p.total) ??
    pickNum(p.line_total) ??
    pickNum(p.subtotal) ??
    pickNum(p.grand_total);
  if (
    unitPrice === 0 &&
    qty > 0 &&
    lineTotal != null &&
    lineTotal > 0
  ) {
    unitPrice = Math.round((lineTotal / qty) * 100) / 100;
  }
  const unitCost = pickNum(p.unit_cost) ?? pickNum(p.unitCost) ?? 0;
  const markup =
    pickNum(p.markup) ??
    pickNum(p.mark_up) ??
    pickNum(p.mark_up_percent) ??
    0;

  const pivot = asRecord(p.pivot);
  const lineId =
    pickNum(p.id) ??
    pickNum(p.job_product_id) ??
    pickNum(p.job_product_line_id) ??
    (pivot ? pickNum(pivot.id) : undefined);

  return {
    id: lineId != null ? `job-prod-${lineId}` : `job-prod-new-${index}`,
    serverLineId: lineId,
    productId: pid,
    title: title.trim(),
    description:
      typeof p.description === "string" ? p.description : "",
    qty,
    unitPrice,
    unitCost,
    markupPercent: markup,
    attachments: productAttachmentsFromLineApi(p),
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
  const serviceItems: ProductServiceItem[] = productsRaw.map(
    (row, i) => mapJobProductLineApiToServiceItem(row, i),
  );

  const addressTitle =
    address && typeof address === "object"
      ? pickString(address as Record<string, unknown>, ["title"])
      : undefined;

  return {
    form: {
      name: titleStr,
      client_id: clientId != null ? String(clientId) : "",
      address_id: addressId != null ? String(addressId) : "",
      number: numberDigits || "",
      user_id: userId != null ? String(userId) : "",
    },
    notes,
    serviceItems,
    selectedClientName: buildJobDetailClientName(client) || null,
    selectedPropertyText:
      (addressTitle != null && addressTitle !== ""
        ? addressTitle
        : null) ||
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
  >(`${jobsListUrl()}/view/${jobId}`, {
    params: { module: "job" },
  });
  const raw = unwrapJobDetailBody(body);
  return { job: mapJobDetailApiToJob(raw), raw };
}

/** Edit form hydrate — `GET .../member/jobs/:id` (resource show, not `/view/`). */
async function fetchJobDetailsShowBundle(
  jobId: string,
): Promise<JobDetailsBundle> {
  const { data: body } = await instance.get<
    { data: JobDetailApiResponse } | JobDetailApiResponse
  >(`${jobsListUrl()}/${jobId}`, {
    params: { module: "job" },
  });
  const raw = unwrapJobDetailBody(body);
  return { job: mapJobDetailApiToJob(raw), raw };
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
      if (m.current_page >= m.last_page) return undefined;
      return m.current_page + 1;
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

/** Add/edit job form in edit mode — uses the normal **GET** `.../jobs/:id` show endpoint. */
export function useGetJobDetailsForEdit(jobId: string) {
  return useQuery({
    queryKey: ["jobs", "show", jobId],
    queryFn: () => fetchJobDetailsShowBundle(jobId),
    enabled: Boolean(jobId),
  });
}
