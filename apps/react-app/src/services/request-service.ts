/**
 * Request / Service Requests API
 * Endpoint: GET {{url}}/:tenant/client/service-requests?page=1
 */

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { ServiceRequestApi, ServiceRequestsListResponse, ServiceRequestViewApi, ApiResponse } from "./types";
import type { Request, RequestDetail } from "@/modules/requests/types";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";

const serviceRequestsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/client/service-requests`;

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
  return { status: "pending", statusKey: 1, statusLabel: apiStatus ?? "Pending" };
}

function buildLocation(address?: ServiceRequestApi["address"]): string | undefined {
  if (!address) return undefined;
  const parts = [address.street, address.city, address.province].filter(Boolean);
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

function formatDateTime(date: string, time: string): string {
  const d = new Date(`${date}T${time}`);
  if (isNaN(d.getTime())) return `${date} ${time}`;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function mapApiToRequestDetail(item: ServiceRequestViewApi): RequestDetail {
  const { status, statusKey, statusLabel } = parseStatus(
    String(item.status_value)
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
          scheduledAt: formatDateTime(
            item.assessments.start_date,
            item.assessments.start_time
          ),
          isCompleted: false,
          teamMembers: item.assessments.user_ids.map((uid) => ({
            id: String(uid),
            name: `Team Member ${uid}`,
          })),
          teamReminderText: item.assessments.reminder
            ? `Team will be reminded ${item.assessments.reminder} hour(s) before`
            : undefined,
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
    date: new Date(item.created_at).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }),
    salesPerson: "",
    description: item.overview_details ?? "",
    images: item.attachments?.map((a) => ({
      id: String(a.id),
      url: a.url,
      name: a.name,
    })),
    scheduleAssessments,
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
   * Get paginated service requests.
   * GET {{url}}/:tenant/client/service-requests?page=1
   */
  async getServiceRequests(
    params?: GetServiceRequestsParams
  ): Promise<{ data: Request[]; meta: ServiceRequestsListResponse["meta"] }> {
    const { data } = await instance.get<ServiceRequestsListResponse>(
      serviceRequestsUrl(),
      { params: params ?? { page: 1 } }
    );
    return {
      data: (data.data ?? []).map(mapApiToRequest),
      meta: data.meta,
    };
  },
};

export function useServiceRequestDetails(id: string | undefined) {
  return useQuery({
    queryKey: ["service-request-details", id],
    queryFn: async () => {
      const url = `${serviceRequestsUrl()}/view/${id}`;
      const { data } = await instance.get<ApiResponse<ServiceRequestViewApi>>(url);
      return mapApiToRequestDetail(data.data);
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
