/**
 * Request / Service Requests API
 * Endpoint: GET {{url}}/:tenant/client/service-requests?page=1
 * Endpoint: POST {{url}}/:tenant/client/service-requests
 */

import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { getAuthTenant, getDisplayLocale } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import { parseMemberPaginatedList } from "./member-list-parse";
import type {
  ServiceRequestApi,
  ServiceRequestsListResponse,
  ServiceRequestViewApi,
  ApiResponse,
  NoteApi,
  User,
} from "./types";
import type {
  Request,
  RequestDetail,
  ScheduleTeamMember,
} from "@/modules/requests/types";
import { resolveServiceRequestStatus } from "@/modules/requests/service-request-status";
import type { Note } from "@/modules/requests/components/note/types";
import { mapNoteApiRelatedLinks } from "@/modules/requests/components/note/noteRelatedLinks";
import { useIntl } from "react-intl";
import { clientBadgeStatus } from "@/modules/clients/utils/clientListMapper";

const serviceRequestsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/service-requests`;

/**
 * Payload for create/update service request.
 * Keys match add-request submit shape (quantity, unit_price, markup, title, description, etc.).
 */
export interface CreateServiceRequestPayload {
  title: string;
  client_id: number;
  property_id: number;
  overview_details: string;
  /**
   * Do not send remote URLs here for JSON — API validates as files. Omit when only
   * preserving existing overview files; use `[]` when none remain.
   */
  attachments?: string[];
  /** Overview attachment ids to remove (service request update). */
  delete_attachments?: string[];
  status: number;
  instructions: string;
  start_date: string;
  start_time: string;
  end_date: string;
  end_time: string;
  schedule_later: boolean;
  schedule_anytime: boolean;
  email_team_when_assigned: boolean;
  assigned_team_member_ids: number[];
  team_reminder: string;
  /** Integer reminder for validators that expect `reminder` (0–6). */
  reminder: number;
  /** Alias some APIs validate as `address_id`. */
  address_id: number;
  has_assessment: 0 | 1;
  /** Duration in hours for the assessment visit. Sent when is_any_time or is_schedule_later is true. */
  duration_in_hours?: number;
  is_schedule_later: 0 | 1;
  is_any_time: 0 | 1;
  is_send_email_for_users: 0 | 1;
  /** Alias some APIs expect `user_ids`. */
  user_ids: number[];
  notes: Array<{
    /** Existing note id from API (omit for brand-new notes). */
    id?: number;
    content: string;
    details: string;
    /**
     * Only for JSON submits with no file uploads per note. Do not send remote URLs here —
     * the API validates these as uploaded files. Omit when preserving existing server files.
     */
    attachments?: string[];
    /** Existing note attachment ids to remove (service request update). */
    delete_attachments?: string[];
    /** Linked quote / job / invoice ids by type. */
    related_links?: Record<string, number>;
  }>;
  products: Array<{
    service_request_id: number;
    product_id?: number;
    name?: string;
    is_private?: boolean;
    item_type?: 1 | 2;
    title: string;
    quantity: number;
    unit_cost: number;
    markup: number;
    unit_price: number;
    total: number;
    description: string;
    attachments?: string[];
    /** Remove the product line image (multipart or JSON), aligned with settings `remove_image`. */
    remove_image?: boolean;
  }>;
}

function buildLocation(
  address?: ServiceRequestApi["address"],
): string | undefined {
  if (!address) return undefined;
  const parts = [address.street, address.city, address.province].filter(
    Boolean,
  );
  return parts.length ? parts.join(", ") : undefined;
}

function coerceListTitle(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

/**
 * List index rows vary by API version: `title`, `request_name`, or camelCase aliases.
 */
function titleFromServiceRequestListRow(item: ServiceRequestApi): string {
  const r = item as unknown as Record<string, unknown>;
  for (const key of [
    "title",
    "request_name",
    "requestName",
    "request_title",
    "requestTitle",
  ] as const) {
    const s = coerceListTitle(r[key]);
    if (s) return s;
  }
  return "";
}

/** Flatten JSON:API-style `{ id, attributes: { title, ... } }` rows from the index. */
export function normalizeServiceRequestListRow(
  raw: ServiceRequestApi,
): ServiceRequestApi {
  const o = raw as unknown as Record<string, unknown>;
  const attrs = o.attributes;
  if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
    const rest = { ...(o as Record<string, unknown>) };
    delete rest.attributes;
    return { ...(rest as object), ...(attrs as object) } as ServiceRequestApi;
  }
  return raw;
}

/**
 * Display name for service-request client: first/last (and title when `title_key !== 0`).
 * When `title_key === 0`, `title_value` is not shown. Falls back to `name` when no parts.
 */
export function formatServiceRequestClientDisplayName(
  c:
    | {
        title_key?: number | null;
        title_value?: string | null;
        first_name?: string | null;
        last_name?: string | null;
        name?: string | null;
      }
    | undefined
    | null,
): string {
  if (!c) return "";
  const first = (c.first_name ?? "").trim();
  const last = (c.last_name ?? "").trim();
  const nameParts = [first, last].filter(Boolean).join(" ").trim();
  const combined = [nameParts].filter(Boolean).join(" ").trim();
  return combined || (c.name ?? "").trim() || "";
}

function pickFiniteNum(v: unknown): number | null {
  if (v == null) return null;
  const n = typeof v === "string" ? parseInt(v, 10) : Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Resolves client and property ids from service-request show payload (top-level ids
 * and/or nested `client` / `address`), for edit form hydration.
 */
export function extractServiceRequestEditIds(d: ServiceRequestViewApi): {
  clientId: number | null;
  addressId: number | null;
} {
  const rec = d as unknown as Record<string, unknown>;
  const clientId =
    pickFiniteNum(rec.client_id) ??
    (d.client && typeof d.client === "object"
      ? pickFiniteNum((d.client as { id?: unknown }).id)
      : null);
  const addressId =
    pickFiniteNum(rec.address_id) ??
    pickFiniteNum(rec.property_id) ??
    (d.address && typeof d.address === "object"
      ? pickFiniteNum((d.address as { id?: unknown }).id)
      : null);
  return { clientId, addressId };
}

export function mapApiToRequest(item: ServiceRequestApi): Request {
  const { status, statusKey, statusLabel } = resolveServiceRequestStatus({
    status_key: item.status_key,
    status_value: item.status_value,
    status: item.status,
  });
  const addr = item.address;
  return {
    id: String(item.id),
    title: titleFromServiceRequestListRow(item),
    clientTitle:
      Number(item.client?.title_key) !== 0
        ? (item.client?.title_value ?? "")
        : "",
    clientName:
      item.client?.first_name && item.client?.last_name
        ? item.client?.first_name + " " + item.client?.last_name
        : item.client?.first_name || item.client?.last_name || "",
    clientId: item.client?.id != null ? String(item.client.id) : undefined,
    clientEmail: item.client?.email,
    clientStatusKey: item.client?.status_key ?? 0,
    clientStatusLabel: item.client?.status_value ?? '',
    clientStatus: clientBadgeStatus(item.client?.status_key, item.client?.status_value),
    companyName: item.client?.company_name ?? undefined,
    location: buildLocation(addr),
    street: addr?.street,
    city: addr?.city,
    province: addr?.province,
    status,
    statusValue: item.status_value,
    statusKey,
    statusLabel,
    createdAt: item.created_at ?? "",
    serviceType: undefined,
  };
}

export function mapNoteApiToNote(n: NoteApi): Note {
  const attachmentsSource = n.attachments ?? n.images ?? [];
  const attachments = attachmentsSource.map(
    (img: NoteApi["attachments"][number] | NoteApi["images"][number]) => ({
      id: String(img.id ?? ""),
      url: img.url ?? "",
      name: img.name ?? "",
      size: img.size ?? undefined,
    }),
  );

  return {
    id: String(n.id),
    authorFirstName: n.created_by?.first_name ?? "",
    authorLastName: n.created_by?.last_name ?? "",
    authorAvatar: n.created_by?.image_url ?? undefined,
    createdAt: n.created_at,
    content: n.details,
    related_links: mapNoteApiRelatedLinks(n.related_links),
    attachments,
    images: attachments,
  };
}

// function formatDateTime(date: string, time: string, locale = "en"): string {
//   const d = new Date(`${date}T${time}`);
//   if (isNaN(d.getTime())) return `${date} ${time}`;
//   return d.toLocaleString(locale, {
//     month: "short",
//     day: "numeric",
//     year: "numeric",
//     hour: "numeric",
//     minute: "2-digit",
//     hour12: true,
//   });
// }

type FormatMessageFn = (descriptor: { id: string }) => string;

function formatDate(date?: string, locale = "en"): string | undefined {
  if (!date) return undefined;
  const d = new Date(date);
  if (isNaN(d.getTime())) return date;
  return d.toLocaleDateString(getDisplayLocale(locale), {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(time?: string, locale = "en"): string | undefined {
  if (!time) return undefined;
  const d = new Date(`1970-01-01T${time}`);
  if (isNaN(d.getTime())) return time;
  return d.toLocaleTimeString(getDisplayLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getReminderLabel(
  reminder: number | undefined | null,
  formatMessage: FormatMessageFn,
): string | undefined {
  if (reminder == null) return undefined;
  switch (Number(reminder)) {
    case 1:
      return formatMessage({ id: "addRequest.teamReminder.atStart" });
    case 2:
      return formatMessage({ id: "addRequest.teamReminder.30min" });
    case 3:
      return formatMessage({ id: "addRequest.teamReminder.1hr" });
    case 4:
      return formatMessage({ id: "addRequest.teamReminder.2hr" });
    case 5:
      return formatMessage({ id: "addRequest.teamReminder.5hr" });
    case 6:
      return formatMessage({ id: "addRequest.teamReminder.24hr" });
    default:
      return String(reminder);
  }
}

/** IDs for edit form `assigned_team_member_ids`; show API sends `users` as number[] or User[]. */
export function mapAssessmentUsersToIdStrings(
  users: (number | User)[] | undefined,
): string[] {
  if (!users?.length) return [];
  return users
    .map((u) => {
      if (typeof u === "number" && Number.isFinite(u)) return String(u);
      const id = (u as User).id;
      return id != null ? String(id) : "";
    })
    .filter(Boolean);
}

function normalizeAssessmentUserIdsRaw(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((id) => (id == null ? "" : String(id).trim()))
    .filter((s) => s.length > 0);
}

/**
 * Edit/show payloads may use `assessments.users`, `assessments.user_ids`, or top-level `user_ids`.
 */
export function assignedTeamIdsFromShowRequest(
  d: ServiceRequestViewApi,
): string[] {
  const a = d.assessments;
  const fromUsers = mapAssessmentUsersToIdStrings(a?.users);
  if (fromUsers.length > 0) return fromUsers;
  const fromNested = normalizeAssessmentUserIdsRaw(a?.user_ids);
  if (fromNested.length > 0) return fromNested;
  return normalizeAssessmentUserIdsRaw(d.user_ids);
}

function assessmentUsersForTeamDisplay(
  assessments: NonNullable<ServiceRequestViewApi["assessments"]>,
): (number | User)[] {
  if (assessments.users?.length) return assessments.users;
  const ids = normalizeAssessmentUserIdsRaw(assessments.user_ids)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n));
  return ids;
}

function assessmentReminderKey(
  assessments: NonNullable<ServiceRequestViewApi["assessments"]>,
): number {
  const k = assessments.reminder_key ?? assessments.reminder;
  return Number(k) || 0;
}

/** View API may send snake_case, camelCase, `image` vs `image_url`, or omit `name`. */
function mapAssessmentUsersToTeamMembers(
  users: (number | User)[] | undefined,
): ScheduleTeamMember[] {
  if (!users?.length) return [];
  return users.map((uid, index) => {
    if (typeof uid === "number") {
      return {
        id: String(uid),
        name: `Team member #${uid}`,
        imageUrl: undefined,
      };
    }
    const u = uid as User & {
      firstName?: string | null;
      lastName?: string | null;
      image?: string | null;
    };
    const fn = u.first_name ?? u.firstName;
    const ln = u.last_name ?? u.lastName;
    const fromParts = [fn, ln].filter(Boolean).join(" ").trim();
    const display =
      fromParts ||
      (typeof u.name === "string" ? u.name.trim() : "") ||
      (u.id != null ? `Team member #${u.id}` : `Team member ${index + 1}`);
    const idStr = u.id != null ? String(u.id) : `member-${index}`;
    const rawImg = u.image_url ?? u.image;
    return {
      id: idStr,
      name: display,
      imageUrl:
        typeof rawImg === "string" && rawImg.length > 0 ? rawImg : undefined,
    };
  });
}

function mapApiToRequestDetail(
  item: ServiceRequestViewApi,
  formatMessage: FormatMessageFn,
  locale = "en",
): RequestDetail {
  const { status, statusKey, statusLabel } = resolveServiceRequestStatus({
    status_key: item.status_key,
    status_value: item.status_value,
    status: item.status,
  });
  const addr = item.address;
  const location = addr
    ? [addr.street, addr.city, addr.province].filter(Boolean).join(", ")
    : undefined;
  const is_assessment_completed = item.is_assessment_completed;
  const scheduleAssessments = item.assessments
    ? [
        {
          id: "assessment-1",
          title: item.title,
          instructions: item.assessments.instructions || undefined,
          hasAssessment: item.has_assessment,
          startDate: item.assessments.start_date
            ? formatDate(item.assessments.start_date, locale)
            : undefined,
          startTime: item.assessments.start_time
            ? formatTime(item.assessments.start_time, locale)
            : undefined,
          scheduledAt:
            item.assessments.start_date && item.assessments.start_time
              ? `${item.assessments.start_date} ${item.assessments.start_time}`
              : undefined,
          isCompleted: item.status_key === 2,
          isArchived: item.status_key === 1,
          teamMembers: mapAssessmentUsersToTeamMembers(
            assessmentUsersForTeamDisplay(item.assessments),
          ),
          teamReminderText:
            assessmentReminderKey(item.assessments) !== 0
              ? `${formatMessage({ id: "requests.details.schedule.teamReminderPrefix" })} ${getReminderLabel(assessmentReminderKey(item.assessments), formatMessage)}`
              : item.assessments.reminder_value,
          clientReminders: [],
        },
      ]
    : undefined;

  return {
    id: String(item.id),
    title: item.title,
    clientName: formatServiceRequestClientDisplayName(item.client),
    clientTitle:
      Number(item.client?.title_key) !== 0
        ? (item.client?.title_value ?? "")
        : "",
    clientImageUrl: item.client?.image_url ?? undefined,
    clientId: item.client?.id != null ? String(item.client.id) : undefined,
    clientEmail: item.client?.email,
    clientStatusKey: item.client?.status_key ?? 0,
    clientStatusLabel: item.client?.status_value ?? '',
    clientStatus: clientBadgeStatus(item.client?.status_key, item.client?.status_value),
    companyName: item.client?.company_name ?? undefined,
    location,
    street: addr?.street,
    city: addr?.city,
    province: addr?.province,
    status,
    statusKey,
    statusValue: String(item.status_value),
    statusLabel,
    createdAt: item.created_at,
    requestNumber: item.request_id,
    date: item.created_at,
    description: item.overview_details ?? "",
    attachments: item.attachments?.map((a) => ({
      id: String(a.id),
      url: a.url,
      name: a.name,
      size: a.size,
    })),
    isAssessmentCompleted: is_assessment_completed,
    scheduleAssessments,
    notes: (item.notes ?? []).map(mapNoteApiToNote),
  };
}

export interface GetServiceRequestsParams {
  page?: number;
  search?: string;
  date?: string;
  status?: number[];
  client?: number;
  address?: number;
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
 * Overview + metric counts from GET service-requests `stats` on the response.
 */
export interface ServiceRequestsListStats {
  /** New / pending */
  pending: number;
  /** Assessment complete */
  in_progress: number;
  overdue: number;
  unscheduled: number;
  /** When set, used for the “total requests” card; else UI uses `meta.total`. */
  total?: number;
}

/**
 * Reads `stats` from list payload: top-level `stats`, or `data.stats` when nested.
 */
export function extractServiceRequestsListStats(
  body: unknown,
): ServiceRequestsListStats | undefined {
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

  const totalRaw = raw.total ?? raw.total_count;
  const result: ServiceRequestsListStats = {
    pending: numStat(raw.pending ?? raw.new),
    in_progress: numStat(
      raw.in_progress ?? raw.in_progress_count ?? raw.assessment_complete,
    ),
    overdue: numStat(raw.overdue ?? raw.overdue_count),
    unscheduled: numStat(raw.unscheduled ?? raw.unscheduled_count),
  };
  if (totalRaw != null) {
    result.total = numStat(totalRaw);
  }
  return result;
}

/** Query string: `status=1&status=2` (no `status[]=…` from axios array encoding). */
function serviceRequestsListQueryParams(
  params?: GetServiceRequestsParams,
): URLSearchParams {
  const sp = new URLSearchParams();
  const p = params ?? {};
  sp.set("page", String(p.page ?? 1));
  if (p.search) sp.set("search", p.search);
  if (p.date) sp.set("date", p.date);
  if (p.client != null && Number.isFinite(p.client)) {
    sp.set("client", String(p.client));
  }
  if (p.address != null && Number.isFinite(p.address)) {
    sp.set("address", String(p.address));
  }
  for (const s of p.status ?? []) {
    sp.append("status", String(s));
  }
  return sp;
}

/** Raw paginated list from the service-requests index. */
export async function fetchServiceRequestsPaginated(
  params?: GetServiceRequestsParams,
): Promise<{
  rows: ServiceRequestApi[];
  meta: ServiceRequestsListResponse["meta"];
  stats?: ServiceRequestsListStats;
}> {
  const { data: body } = await instance.get<unknown>(serviceRequestsUrl(), {
    params: serviceRequestsListQueryParams(params),
  });
  const parsed = parseMemberPaginatedList(body, "service_requests");
  const stats = extractServiceRequestsListStats(body);
  return { ...parsed, stats };
}

export const requestService = {
  /**
   * Get a single service request (show).
   * Tries GET .../service-requests/{requestId} then falls back to .../service-requests/view/{requestId}.
   * Supports both response shapes: { data: {...} } or the request object directly.
   */
  async getServiceRequest(
    requestId: string | number,
  ): Promise<ServiceRequestViewApi> {
    const base = serviceRequestsUrl();

    const tryUrl = async (path: string) => {
      const res = await instance.get<
        ApiResponse<ServiceRequestViewApi> | ServiceRequestViewApi
      >(path);
      const body = res.data;
      return body &&
        typeof body === "object" &&
        "data" in body &&
        body.data != null
        ? (body as ApiResponse<ServiceRequestViewApi>).data
        : (body as ServiceRequestViewApi);
    };

    return await tryUrl(`${base}/${requestId}`);
  },

  async viewServiceRequest(
    requestId: string | number,
  ): Promise<ServiceRequestViewApi> {
    const base = serviceRequestsUrl();
    const tryUrl = async (path: string) => {
      const res = await instance.get<
        ApiResponse<ServiceRequestViewApi> | ServiceRequestViewApi
      >(path);
      const body = res.data;
      return body &&
        typeof body === "object" &&
        "data" in body &&
        body.data != null
        ? (body as ApiResponse<ServiceRequestViewApi>).data
        : (body as ServiceRequestViewApi);
    };

    return tryUrl(`${base}/view/${requestId}`);
  },

  async updateRequestStatus(
    requestId: string | number,
    status?: number,
    want_to_unarchive = 0,
  ): Promise<{ data: unknown }> {
    const path = `${serviceRequestsUrl()}/${requestId}/status`;
    const url =
      typeof status === "number" && Number.isFinite(status)
        ? `${path}?status=${encodeURIComponent(String(status))}&want_to_unarchive=${encodeURIComponent(String(want_to_unarchive ?? false))}`
        : `${path}?want_to_unarchive=${encodeURIComponent(String(want_to_unarchive ?? 0))}`;
    const { data } = await instance.put<{ data: unknown }>(url);
    return data;
  },

  async updateCompleteAssessment(
    requestId: string | number,
    isChecked: boolean,
  ): Promise<{ data: unknown }> {
    const path = `${serviceRequestsUrl()}/${requestId}/complete-assessment`;
    const { data } = await instance.put<{ data: unknown }>(path, {
      is_assessment_completed: isChecked,
    });
    return data;
  },

  async convertToJob(requestId: string): Promise<void> {
    await instance.post(`${serviceRequestsUrl()}/${requestId}/convert-to-job`);
  },

  async deleteServiceRequest(requestId: string): Promise<void> {
    await instance.delete(`${serviceRequestsUrl()}/${requestId}`);
  },

  /**
   * Get paginated service requests.
   * GET {{url}}/:tenant/client/service-requests?page=1
   */
  async getServiceRequests(params?: GetServiceRequestsParams): Promise<{
    data: Request[];
    meta: ServiceRequestsListResponse["meta"];
    stats?: ServiceRequestsListStats;
  }> {
    const { rows, meta, stats } = await fetchServiceRequestsPaginated(params);
    return {
      data: rows.map((row) =>
        mapApiToRequest(normalizeServiceRequestListRow(row)),
      ),
      meta,
      stats,
    };
  },

  /**
   * Create a new service request.
   * POST {{url}}/:tenant/client/service-requests
   * When payload is FormData, sends multipart/form-data (for file uploads).
   */
  async createServiceRequest(
    payload: CreateServiceRequestPayload | FormData,
    options?: {
      onUploadProgress?: (percent: number) => void;
      fromCalendar?: boolean;
    },
  ): Promise<{ data: unknown }> {
    const url = options?.fromCalendar
      ? `${serviceRequestsUrl()}?calendar=true`
      : serviceRequestsUrl();
    const { data } = await instance.post<{ data: unknown }>(
      url,
      payload,
      {
        onUploadProgress: options?.onUploadProgress
          ? (e) => {
              if (e.total)
                options.onUploadProgress!(
                  Math.round((e.loaded * 100) / e.total),
                );
            }
          : undefined,
      },
    );
    return data;
  },

  /**
   * Update a service request.
   * PUT {{url}}/:tenant/client/service-requests/{requestId}
   * When payload is FormData, sends multipart/form-data (for file uploads).
   */
  async updateServiceRequest(
    requestId: string | number,
    payload: CreateServiceRequestPayload | FormData,
    options?: { onUploadProgress?: (percent: number) => void },
  ): Promise<{ data: unknown }> {
    const url = `${serviceRequestsUrl()}/${requestId}`;
    const { data } = await instance.put<{ data: unknown }>(url, payload, {
      onUploadProgress: options?.onUploadProgress
        ? (e) => {
            if (e.total)
              options.onUploadProgress!(Math.round((e.loaded * 100) / e.total));
          }
        : undefined,
    });
    return data;
  },
};

export function useConvertToJob(requestId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => requestService.convertToJob(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["service-requests", "view", requestId],
      });
    },
  });
}

export function useServiceRequestShow(id: string | undefined) {
  return useQuery({
    queryKey: ["service-request-show", id],
    queryFn: () => requestService.getServiceRequest(id!),
    enabled: !!id,
    retry: false,
  });
}

export function useServiceRequestView(id: string | undefined) {
  return useQuery({
    queryKey: ["service-requests", "view", id],
    queryFn: () => requestService.viewServiceRequest(id!),
    enabled: !!id,
    retry: false,
  });
}

export function useServiceRequestDetails(id: string | undefined) {
  const { formatMessage, locale } = useIntl();
  return useQuery({
    queryKey: ["service-request-details", id],
    queryFn: async () => {
      const item = await requestService.viewServiceRequest(id!);
      return mapApiToRequestDetail(item, formatMessage, locale);
    },
    enabled: !!id,
    retry: false,
  });
}

export function useServiceRequests(params?: GetServiceRequestsParams) {
  return useQuery({
    queryKey: ["service-requests", params],
    queryFn: () => requestService.getServiceRequests(params),
  });
}

/** Paginated list with infinite scroll; pass filters without `page` — page comes from the query. */
export function useInfiniteServiceRequests(
  params: Omit<GetServiceRequestsParams, "page"> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["service-requests", "infinite", params],
    queryFn: ({ pageParam }) =>
      requestService.getServiceRequests({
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

export function useCreateServiceRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      payload,
      onUploadProgress,
      fromCalendar,
    }: {
      payload: CreateServiceRequestPayload | FormData;
      onUploadProgress?: (percent: number) => void;
      fromCalendar?: boolean;
    }) =>
      requestService.createServiceRequest(payload, {
        onUploadProgress,
        fromCalendar,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
    },
  });
}

export function useUpdateRequestStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      status,
      isUnarchive,
    }: {
      requestId: string;
      status?: number;
      isUnarchive?: number;
    }) => requestService.updateRequestStatus(requestId, status, isUnarchive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-request-details"] });
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
    },
  });
}

export function useUpdateCompleteAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      isChecked,
    }: {
      requestId: string;
      isChecked: boolean;
    }) => requestService.updateCompleteAssessment(requestId, isChecked),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-request-details"] });
    },
  });
}

export function useDeleteServiceRequest(
  onSuccess?: () => void,
  onError?: (error: any) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId }: { requestId: string }) =>
      requestService.deleteServiceRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useUpdateServiceRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      payload,
      onUploadProgress,
    }: {
      requestId: string | number;
      payload: CreateServiceRequestPayload | FormData;
      onUploadProgress?: (percent: number) => void;
    }) =>
      requestService.updateServiceRequest(requestId, payload, {
        onUploadProgress,
      }),
    onSuccess: (_, { requestId }) => {
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
      queryClient.invalidateQueries({
        queryKey: ["service-request-details", String(requestId)],
      });
      queryClient.invalidateQueries({
        queryKey: ["service-request-show", String(requestId)],
      });
    },
  });
}
