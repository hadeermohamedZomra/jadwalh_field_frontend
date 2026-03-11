/**
 * Request / Service Requests API
 * Endpoint: GET {{url}}/:tenant/client/service-requests?page=1
 * Endpoint: POST {{url}}/:tenant/client/service-requests
 */

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { ServiceRequestApi, ServiceRequestsListResponse } from "./types";
import type { Request } from "@/modules/requests/types";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";

const serviceRequestsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/client/service-requests`;

/** Payload for creating a service request (POST) */
export interface CreateServiceRequestPayload {
  title: string;
  client_id: number;
  address_id: number;
  overview_details: string;
  attachments: string[];
  status: number;
  instructions: string;
  start_date: string;
  start_time: string;
  end_date: string;
  end_time: string;
  is_schedule_later: 0 | 1;
  is_any_time: 0 | 1;
  is_send_email_for_users: 0 | 1;
  user_ids: number[];
  reminder: number;
  notes: Array<{ details: string; attachments: string[] }>;
  products: Array<{
    service_request_id: number;
    product_id: number;
    quantity: number;
    unit_cost: number;
    mark_up: number;
    unit_price: number;
    total: number;
    description: string;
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

  /**
   * Create a new service request.
   * POST {{url}}/:tenant/client/service-requests
   */
  async createServiceRequest(
    payload: CreateServiceRequestPayload
  ): Promise<{ data: unknown }> {
    const { data } = await instance.post<{ data: unknown }>(
      serviceRequestsUrl(),
      payload
    );
    return data;
  },
};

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
    mutationFn: (payload: CreateServiceRequestPayload) =>
      requestService.createServiceRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-requests"] });
    },
  });
}
