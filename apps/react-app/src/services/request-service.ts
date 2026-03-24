/**
 * Request / Service Requests API
 * Endpoint: GET {{url}}/:tenant/client/service-requests?page=1
 * Endpoint: POST {{url}}/:tenant/client/service-requests
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type {
  ServiceRequestApi,
  ServiceRequestsListResponse,
  ServiceRequestViewApi,
  ApiResponse,
  NoteApi,
} from "./types";
import type { Request, RequestDetail } from "@/modules/requests/types";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import type { Note } from "@/modules/requests/components/note/types";
import { toast } from "react-toastify";
import { useIntl } from "react-intl";

const serviceRequestsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/service-requests`;

/**
 * Payload for create/update service request.
 * Keys match add-request form field names and product modal fields (qty, unitPrice, title, description).
 */
export interface CreateServiceRequestPayload {
  title: string;
  client_id: number;
  property_id: number;
  service_details: string;
  attachments: string[];
  status: number;
  onsite_assessment_title: string;
  onsite_assessment_instructions: string;
  schedule_start_date: string;
  schedule_start_time: string;
  schedule_end_date: string;
  schedule_end_time: string;
  schedule_later: boolean;
  schedule_anytime: boolean;
  email_team_when_assigned: boolean;
  assigned_team_member_ids: number[];
  team_reminder: string;
  /** Integer reminder for validators that expect `reminder` (0–6). */
  reminder: number;
  /** Alias some APIs validate as `address_id`. */
  address_id: number;
  is_schedule_later: 0 | 1;
  is_any_time: 0 | 1;
  is_send_email_for_users: 0 | 1;
  /** Alias some APIs expect `user_ids`. */
  user_ids: number[];
  notes: Array<{ content: string; details: string; attachments: string[] }>;
  products: Array<{
    service_request_id: number;
    product_id: number;
    title: string;
    qty: number;
    /** Laravel often validates `quantity` while UI uses `qty`. */
    quantity: number;
    unit_cost: number;
    mark_up: number;
    unitPrice: number;
    total: number;
    description: string;
    attachments?: string[];
  }>;
}

function parseStatus(apiStatus?: string): {
  status: StatusBadgeStatus;
  statusKey: number;
  statusLabel: string;
} {
  const normalized = (apiStatus ?? "").toLowerCase();
  if (normalized.includes("pending")) {
    return { status: "pending", statusKey: 1, statusLabel: "Pending" };
  }
  if (normalized.includes("progress") || normalized.includes("in progress")) {
    return { status: "active", statusKey: 2, statusLabel: "In Progress" };
  }
  if (normalized.includes("completed")) {
    return { status: "client", statusKey: 3, statusLabel: "Completed" };
  }
  return {
    status: "pending",
    statusKey: 1,
    statusLabel: apiStatus ?? "Pending",
  };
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

function mapApiToRequest(item: ServiceRequestApi): Request {
  const { status, statusKey, statusLabel } = parseStatus(item.status);
  const addr = item.address;
  return {
    id: String(item.id),
    title: item.request_name ?? "",
    clientName: item.client?.name ?? "",
    clientId: item.client?.id != null ? String(item.client.id) : undefined,
    clientEmail: item.client?.email,
    companyName: undefined,
    location: buildLocation(addr),
    street: addr?.street,
    city: addr?.city,
    province: addr?.province,
    status,
    statusKey,
    statusLabel,
    createdAt: item.created_at ?? "",
    serviceType: undefined,
  };
}

function mapNoteApiToNote(n: NoteApi): Note {
  return {
    id: String(n.id),
    authorFirstName: n.created_by?.first_name ?? "",
    authorLastName: n.created_by?.last_name ?? "",
    authorAvatar: n.created_by?.image_url ?? undefined,
    createdAt: n.created_at,
    content: n.details,
    attachments: n.images?.map((img) => ({
      id: String(img.id ?? ""),
      url: img.url ?? "",
      name: img.name ?? "",
      size: img.size,
    })),
  };
}

function formatDateTime(date: string, time: string, locale = "en"): string {
  const d = new Date(`${date}T${time}`);
  if (isNaN(d.getTime())) return `${date} ${time}`;
  return d.toLocaleString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

type FormatMessageFn = (descriptor: { id: string }) => string;

function formatDate(date?: string, locale = "en"): string | undefined {
  if (!date) return undefined;
  const d = new Date(date);
  if (isNaN(d.getTime())) return date;
  return d.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(time?: string, locale = "en"): string | undefined {
  if (!time) return undefined;
  const d = new Date(`1970-01-01T${time}`);
  if (isNaN(d.getTime())) return time;
  return d.toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** Parse API dates like "17/03/2026 04:20 PM" (DD/MM/YYYY HH:MM AM/PM), "17/03/2026", or ISO. */
function parseApiDateTime(str: string | null | undefined): Date {
  if (!str || typeof str !== "string") return new Date(NaN);
  const trimmed = str.trim();
  if (!trimmed) return new Date(NaN);
  const iso = new Date(trimmed);
  if (!isNaN(iso.getTime())) return iso;
  const withTime = trimmed.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})\s*(AM|PM)$/i,
  );
  if (withTime) {
    const [, day, month, year, hour, minute, ampm] = withTime;
    let h = parseInt(hour, 10);
    if (ampm.toUpperCase() === "PM" && h !== 12) h += 12;
    if (ampm.toUpperCase() === "AM" && h === 12) h = 0;
    return new Date(
      parseInt(year, 10),
      parseInt(month, 10) - 1,
      parseInt(day, 10),
      h,
      parseInt(minute, 10),
    );
  }
  const dateOnly = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dateOnly) {
    const [, day, month, year] = dateOnly;
    return new Date(
      parseInt(year, 10),
      parseInt(month, 10) - 1,
      parseInt(day, 10),
    );
  }
  return new Date(NaN);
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

function mapApiToRequestDetail(
  item: ServiceRequestViewApi,
  formatMessage: FormatMessageFn,
  locale = "en",
): RequestDetail {
  const { status, statusKey, statusLabel } = parseStatus(
    String(item.status_value),
  );
  const addr = item.address;
  const location = addr
    ? [addr.street, addr.city, addr.province].filter(Boolean).join(", ")
    : undefined;
  const scheduleAssessments = item.assessments
    ? [
        {
          id: "assessment-1",
          title: item.title,
          instructions: item.assessments.instructions || undefined,
          startDate: item.assessments.start_date
            ? formatDate(item.assessments.start_date, locale)
            : undefined,
          startTime: item.assessments.start_time
            ? formatTime(item.assessments.start_time, locale)
            : undefined,
          scheduledAt: formatDateTime(
            item.assessments.start_date,
            item.assessments.start_time,
            locale,
          ),
          isCompleted: item.status_key === 2,
          isArchived: item.status_key === 1,
          teamMembers: item.assessments.users?.map((uid) => ({
            id: String(uid),
            name: `Team Member ${uid}`,
          })),
          teamReminderText:
            item.assessments.reminder_key !== 0
              ? `${formatMessage({ id: "requests.details.schedule.teamReminderPrefix" })} ${getReminderLabel(item.assessments.reminder, formatMessage)} ${formatMessage({ id: "requests.details.schedule.teamReminderSuffix" })}`
              : item.assessments.reminder_value,
          clientReminders: [],
        },
      ]
    : undefined;

  return {
    id: String(item.id),
    title: item.title,
    clientName: item.client?.name ?? "",
    clientId: item.client?.id != null ? String(item.client.id) : undefined,
    clientEmail: item.client?.email,
    companyName: item.client?.company_name ?? undefined,
    location,
    street: addr?.street,
    city: addr?.city,
    province: addr?.province,
    status,
    statusKey,
    statusLabel,
    createdAt: item.created_at,
    requestNumber: item.request_id,
    date: (() => {
      const d = parseApiDateTime(item.created_at);
      if (isNaN(d.getTime())) return item.created_at ?? "";
      return d.toLocaleString(locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    })(),
    salesPerson: "",
    description: item.overview_details ?? "",
    images: item.attachments?.map((a) => ({
      id: String(a.id),
      url: a.url,
      name: a.name,
    })),
    scheduleAssessments,
    notes: (item.notes ?? []).map(mapNoteApiToNote),
  };
}

export interface GetServiceRequestsParams {
  page?: number;
  search?: string;
  date?: string;
  status?: number[];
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
    status: number,
  ): Promise<{ data: unknown }> {
    const { data } = await instance.put<{ data: unknown }>(
      `${serviceRequestsUrl()}/${requestId}/status`,
      { status },
    );
    return data;
  },

  async deleteServiceRequest(requestId: string): Promise<void> {
    await instance.delete(`${serviceRequestsUrl()}/${requestId}`);
  },

  /**
   * Get paginated service requests.
   * GET {{url}}/:tenant/client/service-requests?page=1
   */
  async getServiceRequests(
    params?: GetServiceRequestsParams,
  ): Promise<{ data: Request[]; meta: ServiceRequestsListResponse["meta"] }> {
    const { data } = await instance.get<ServiceRequestsListResponse>(
      serviceRequestsUrl(),
      { params: params ?? { page: 1 } },
    );
    return {
      data: (data.data ?? []).map(mapApiToRequest),
      meta: data.meta,
    };
  },

  /**
   * Create a new service request.
   * POST {{url}}/:tenant/client/service-requests
   * When payload is FormData, sends multipart/form-data (for file uploads).
   */
  async createServiceRequest(
    payload: CreateServiceRequestPayload | FormData,
  ): Promise<{ data: unknown }> {
    const { data } = await instance.post<{ data: unknown }>(
      serviceRequestsUrl(),
      payload,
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
  ): Promise<{ data: unknown }> {
    const url = `${serviceRequestsUrl()}/${requestId}`;
    const { data } = await instance.put<{ data: unknown }>(url, payload);
    return data;
  },

  async getNoteData(requestId: string | number): Promise<{ data: Note }> {
    const { data } = await instance.get<{ data: Note }>(
      `${serviceRequestsUrl()}/${requestId}/notes`,
    );
    return data;
  },

  // async addNote(id: string | number, note: Note): Promise<{ data: Note }> {
  //   const { data } = await instance.post<{ data: Note }>(
  //     `${serviceRequestsUrl()}/${id}/notes`,
  //     note,
  //   );
  //   return data;
  // },

  async addNote(
    id: string | number,
    details: string,
    images: File[],
    onUploadProgress?: (percent: number) => void,
  ) {
    const formData = new FormData();
    formData.append("details", details);
    images.forEach((file, i) => formData.append(`images[${i}]`, file));
    const { data } = await instance.post(
      `${serviceRequestsUrl()}/${id}/notes`,
      formData,
      {
        onUploadProgress: onUploadProgress
          ? (e) => {
              if (e.total)
                onUploadProgress(Math.round((e.loaded * 100) / e.total));
            }
          : undefined,
      },
    );
    return data;
  },
  async showNote(
    id: string | number,
    noteId: string | number,
  ): Promise<{ data: Note }> {
    const { data } = await instance.get<{ data: Note }>(
      `${serviceRequestsUrl()}/${id}/notes/${noteId}`,
    );
    return data;
  },

  async editNote(
    id: string | number,
    noteId: number,
    details: string,
    newImages: File[],
    deleteImageIds: string[],
    onUploadProgress?: (percent: number) => void,
    linkTo?: string[],
  ) {
    if (newImages.length > 0 || deleteImageIds.length > 0) {
      const formData = new FormData();
      formData.append("_method", "PUT");
      formData.append("details", details);
      newImages.forEach((file, i) => formData.append(`images[${i}]`, file));
      deleteImageIds.forEach((id, i) =>
        formData.append(`delete_images[${i}]`, id),
      );
      if (linkTo) {
        linkTo.forEach((link, i) => formData.append(`link_to[${i}]`, link));
      }
      const { data } = await instance.post(
        `${serviceRequestsUrl()}/${id}/notes/${noteId}`,
        formData,
        {
          onUploadProgress: onUploadProgress
            ? (e) => {
                if (e.total)
                  onUploadProgress(Math.round((e.loaded * 100) / e.total));
              }
            : undefined,
        },
      );
      return data;
    } else {
      const { data } = await instance.put(
        `${serviceRequestsUrl()}/${id}/notes/${noteId}`,
        { details },
      );
      return data;
    }
  },

  async deleteNote(
    id: string | number,
    noteId: string | number,
  ): Promise<{ data: unknown }> {
    const { data } = await instance.delete<{ data: unknown }>(
      `${serviceRequestsUrl()}/${id}/notes/${noteId}`,
    );
    return data;
  },
};

/** Raw API data for a single service request (used by edit form). */
export function useServiceRequestShow(id: string | undefined) {
  return useQuery({
    queryKey: ["service-request-show", id],
    queryFn: () => requestService.getServiceRequest(id!),
    enabled: !!id,
    retry: false,
  });
}

export function useServiceRequestDetails(id: string | undefined) {
  const { formatMessage, locale } = useIntl();
  return useQuery({
    queryKey: ["service-request-details", id, locale],
    queryFn: async () => {
      const item = await requestService.viewServiceRequest(id!);
      debugger;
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
    placeholderData: keepPreviousData,
  });
}

export function useCreateServiceRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateServiceRequestPayload | FormData) =>
      requestService.createServiceRequest(payload),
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
    }: {
      requestId: string;
      status: number;
    }) => requestService.updateRequestStatus(requestId, status),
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
    }: {
      requestId: string | number;
      payload: CreateServiceRequestPayload | FormData;
    }) => requestService.updateServiceRequest(requestId, payload),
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

export function useAddNote(
  onError?: (error: any) => void,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      details,
      images,
      onUploadProgress,
    }: {
      id: string | number;
      details: string;
      images: File[];
      onUploadProgress?: (p: number) => void;
    }) => requestService.addNote(id, details, images, onUploadProgress),
    onSuccess: (_, variables) => {
      toast.success(formatMessage({ id: "notes.addedSuccess" }));
      queryClient.invalidateQueries({
        queryKey: ["service-request-notes", variables.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["service-request-details", String(variables.id)],
      });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useEditNote(
  onError?: (error: any) => void,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      noteId,
      details,
      newImages,
      deleteImageIds,
      onUploadProgress,
      linkTo,
    }: {
      id: string | number;
      noteId: number;
      details: string;
      newImages: File[];
      deleteImageIds: string[];
      onUploadProgress?: (p: number) => void;
      linkTo?: string[];
    }) =>
      requestService.editNote(
        id,
        noteId,
        details,
        newImages,
        deleteImageIds,
        onUploadProgress,
        linkTo ?? [],
      ),
    onSuccess: (_, variables) => {
      toast.success(formatMessage({ id: "notes.updatedSuccess" }));
      queryClient.invalidateQueries({
        queryKey: ["service-request-notes", variables.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["service-request-details", String(variables.id)],
      });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useDeleteNote(
  id: string | number | undefined,
  onError?: (error: any) => void,
  onSuccess?: () => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (noteId: string | number) =>
      requestService.deleteNote(id!, noteId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["service-request-notes", String(id)],
      });
      queryClient.invalidateQueries({
        queryKey: ["service-request-details", String(id)],
      });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useShowNote(
  id: string | number | undefined,
  noteId: string | number | undefined,
) {
  return useQuery({
    queryKey: ["service-request-note", id, noteId],
    queryFn: async () => {
      const res = await requestService.showNote(id!, noteId!);
      const raw =
        res && typeof res === "object" && "data" in res
          ? (res as unknown as { data: NoteApi }).data
          : (res as unknown as NoteApi);
      return mapNoteApiToNote(raw);
    },
    enabled: !!id && !!noteId,
    retry: false,
  });
}
