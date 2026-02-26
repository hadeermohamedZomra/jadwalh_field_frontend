import { useMutation, useQuery, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type {
  AddClientDto,
  ClientDetailApi,
  ClientsListResponse,
  CreateLeadSourceDto,
  EditClientDto,
  LeadSourceApi,
  PaginatedResponse,
  Contact,
  ProfileDataApi,
} from "./types";
import type { PropertyAddress } from "@/modules/clients/types";

const clientsUrl = () => `${getApiBase()}/${getAuthTenant()}/client/clients`;
const clientUrl = () => `${getApiBase()}/${getAuthTenant()}/client`;
const leadSourcesUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/client/lead-source`;

const LEAD_SOURCE_FALLBACK: LeadSourceApi[] = [
  { id: -1, name: "Existing client" },
  { id: -2, name: "Facebook" },
  { id: -3, name: "Flyer" },
  { id: -4, name: "Google" },
  { id: -5, name: "Instagram" },
];

function normalizeLeadSourcePayload(payload: any): LeadSourceApi[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

export interface GetClientsParams {
  page?: number;
  limit?: number;
  search?: string;
  date?: string;
  status?: number[];
}

export const clientService = {
  async getClients(params?: GetClientsParams) {
    const { data } = await instance.get<ClientsListResponse>(clientsUrl(), {
      params: params?.status?.length
        ? { ...params, status: params.status }
        : params,
    });
    return data;
  },

  async getClient(id: number) {
    const { data } = await instance.get<{ data: ClientDetailApi }>(
      `${clientsUrl()}/${id}`,
    );
    return data.data;
  },

  async getProfileData() {
    const { data } = await instance.get<{ data: ProfileDataApi }>(
      `${clientUrl()}/profile`,
    );
    return data.data;
  },

  async addClient(dto: AddClientDto) {
    const { data } = await instance.post(clientsUrl(), dto);
    return data;
  },

  /**
   * Update client. Endpoint: PUT {{url}}/:tenant/client/clients/:id (e.g. .../client/clients/501)
   */
  async editClient(id: number, dto: EditClientDto) {
    const { data } = await instance.put(`${clientsUrl()}/${id}`, dto);
    return data;
  },

  async getLeadSources() {
    try {
      const { data } = await instance.get<
        { data: LeadSourceApi[] } | LeadSourceApi[]
      >(leadSourcesUrl());
      const sources = normalizeLeadSourcePayload(data);
      return sources.length > 0 ? sources : LEAD_SOURCE_FALLBACK;
    } catch {
      return LEAD_SOURCE_FALLBACK;
    }
  },

  async createLeadSource(dto: CreateLeadSourceDto) {
    const { data } = await instance.post<
      { data: LeadSourceApi } | LeadSourceApi
    >(leadSourcesUrl(), dto);
    return (data as any)?.data ?? data;
  },

  async deleteLeadSource(id: number) {
    const { data } = await instance.delete(`${leadSourcesUrl()}/${id}`);
    return data;
  },

  async addContactInClient(id: number, dto: Contact) {
    const { data } = await instance.post(`${clientsUrl()}/${id}/contacts`, dto);
    return data;
  },

  async editContactInClient(client_id: number, contact_id: number, dto: Contact) {
    const { data } = await instance.post(
      `${clientsUrl()}/${client_id}/contacts/${contact_id}?_method=PUT`,
      dto,
    );
    return data;
  },

  /** DELETE {{url}}/:tenant/client/clients/:client/contacts/:contact */
  async deleteContactInClient(client_id: number, contact_id: number) {
    const { data } = await instance.delete(
      `${clientsUrl()}/${client_id}/contacts/${contact_id}`,
    );
    return data;
  },



  /** POST {{url}}/:tenant/client/clients/:client/addresses (store) */
  async addPropertyAddress(client_id: number, dto: PropertyAddress) {
    const { data } = await instance.post(
      `${clientsUrl()}/${client_id}/addresses`,
      dto,
    );
    return data;
  },

  /** PUT {{url}}/:tenant/client/clients/:client/addresses/:address (update) */
  async editPropertyAddress(
    client_id: number,
    address_id: number,
    dto: PropertyAddress,
  ) {
    const { data } = await instance.put(
      `${clientsUrl()}/${client_id}/addresses/${address_id}`,
      dto,
    );
    return data;
  },

  /** GET {{url}}/:tenant/client/clients/:client/addresses (list) */
  async getPropertyAddresses(client_id: number) {
    const { data } = await instance.get(
      `${clientsUrl()}/${client_id}/addresses`,
    );
    const list = Array.isArray(data) ? data : (data as any)?.data;
    return Array.isArray(list) ? list : [];
  },

  /** GET {{url}}/:tenant/client/clients/:client/addresses/:address (show) */
  async getPropertyAddress(client_id: number, address_id: number) {
    const { data } = await instance.get(
      `${clientsUrl()}/${client_id}/addresses/${address_id}`,
    );
    return (data as any)?.data ?? data ?? {};
  },

  /** DELETE {{url}}/:tenant/client/clients/:client/addresses/:address */
  async deletePropertyAddressInClient(client_id: number, address_id: number) {
    const { data } = await instance.delete(
      `${clientsUrl()}/${client_id}/addresses/${address_id}`,
    );
    return data;
  },

  /** GET {{url}}/:tenant/client/clients/:client/contacts (list) */
  async getContacts(client_id: number) {
    const { data } = await instance.get(
      `${clientsUrl()}/${client_id}/contacts`,
    );
    const list = Array.isArray(data) ? data : (data as any)?.data;
    return Array.isArray(list) ? list : [];
  },

  /** GET {{url}}/:tenant/client/clients/:client/contacts/:contact (show) */
  async getContact(client_id: number, contact_id: number) {
    const { data } = await instance.get(
      `${clientsUrl()}/${client_id}/contacts/${contact_id}`,
    );
    return (data as any)?.data ?? data ?? {};
  },
};

export function useGetClients(params?: GetClientsParams) {
  return useQuery({
    queryKey: ["clients", params],
    queryFn: () => clientService.getClients(params),
    enabled: !!getAuthTenant(),
  });
}

export function useGetClientsInfinite(params?: Omit<GetClientsParams, "page">) {
  return useInfiniteQuery({
    queryKey: ["clients", "infinite", params],
    queryFn: ({ pageParam }) =>
      clientService.getClients({ ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { current_page, last_page } = lastPage.meta;
      return current_page < last_page ? current_page + 1 : undefined;
    },
    enabled: !!getAuthTenant(),
  });
}

export function useGetClient(id: number | null) {
  return useQuery({
    queryKey: ["clients", id],
    queryFn: () => clientService.getClient(id!),
    enabled: !!id && !!getAuthTenant(),
  });
}

export function useGetContacts(client_id: number | null) {
  return useQuery({
    queryKey: ["clients", client_id, "contacts"],
    queryFn: () => clientService.getContacts(client_id!),
    enabled: !!client_id && !!getAuthTenant(),
  });
}

export function useGetContact(
  client_id: number | null,
  contact_id: number | null,
) {
  return useQuery({
    queryKey: ["clients", client_id, "contacts", contact_id],
    queryFn: () =>
      clientService.getContact(client_id!, contact_id!),
    enabled:
      !!client_id &&
      !!contact_id &&
      !!getAuthTenant(),
  });
}

export function useGetPropertyAddresses(client_id: number | null) {
  return useQuery({
    queryKey: ["clients", client_id, "addresses"],
    queryFn: () => clientService.getPropertyAddresses(client_id!),
    enabled: !!client_id && !!getAuthTenant(),
  });
}

export function useGetPropertyAddress(
  client_id: number | null,
  address_id: number | null,
) {
  return useQuery({
    queryKey: ["clients", client_id, "addresses", address_id],
    queryFn: () =>
      clientService.getPropertyAddress(client_id!, address_id!),
    enabled:
      !!client_id &&
      !!address_id &&
      !!getAuthTenant(),
  });
}

export function useAddClient(
  onSuccess?: (response: any) => void,
  onError?: (error: any) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: AddClientDto) => clientService.addClient(dto),
    onSuccess: (response) => {
      toast.success(formatMessage({ id: "addClient.clientSavedSuccess" }));
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      onSuccess?.(response);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useEditClient(
  onSuccess?: (response: any) => void,
  onError?: (error: any) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: EditClientDto }) =>
      clientService.editClient(id, dto),
    onSuccess: (response, variables) => {
      toast.success(formatMessage({ id: "editClient.clientUpdatedSuccess" }));
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["clients", variables.id] });
      onSuccess?.(response);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useGetLeadSources() {
  return useQuery({
    queryKey: ["client-lead-sources"],
    queryFn: () => clientService.getLeadSources(),
    enabled: !!getAuthTenant(),
  });
}

export function useCreateLeadSource(
  onSuccess?: (source: LeadSourceApi) => void,
  onError?: (error: any) => void,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateLeadSourceDto) =>
      clientService.createLeadSource(dto),
    onSuccess: (source) => {
      queryClient.invalidateQueries({ queryKey: ["client-lead-sources"] });
      onSuccess?.(source);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useDeleteLeadSource(
  onSuccess?: () => void,
  onError?: (error: any) => void,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => clientService.deleteLeadSource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-lead-sources"] });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useGetProfileData() {
  return useQuery({
    queryKey: ["profile-data"],
    queryFn: () => clientService.getProfileData(),
    enabled: !!getAuthTenant()
  });
}

export function useAddContactInClient(onError?: (error: any) => void, onSuccess?: (data: Contact) => void,) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ client_id, dto }: { client_id: number; dto: Contact }) => clientService.addContactInClient(client_id, dto),
    onSuccess: (data) => {
      toast.success(formatMessage({ id: "addContact.contactAddedSuccess" }));
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useEditContactInClient(onError?: (error: any) => void, onSuccess?: (data: Contact) => void,) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ client_id, contact_id, dto }: { client_id: number; contact_id: number; dto: Contact }) =>
      clientService.editContactInClient(client_id, contact_id, dto),
    onSuccess: (data) => {
      toast.success(formatMessage({ id: "editContact.contactUpdatedSuccess" }));
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useDeleteContactInClient(onError?: (error: any) => void, onSuccess?: () => void) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ client_id, contact_id }: { client_id: number; contact_id: number }) =>
      clientService.deleteContactInClient(client_id, contact_id),
    onSuccess: () => {
      toast.success(formatMessage({ id: "addClient.contactRemoved" }));
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useAddPropertyAddress(onError?: (error: any) => void, onSuccess?: (data: PropertyAddress) => void,) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ client_id, dto }: { client_id: number; dto: PropertyAddress }) => clientService.addPropertyAddress(client_id, dto),
    onSuccess: (data) => {
      toast.success(formatMessage({ id: "addPropertyAddress.propertyAddressAddedSuccess" }));
      queryClient.invalidateQueries({ queryKey: ["propertyAddresses"] });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
} 

export function useEditPropertyAddress(onError?: (error: any) => void, onSuccess?: (data: PropertyAddress) => void,) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      client_id,
      address_id,
      dto,
    }: {
      client_id: number;
      address_id: number;
      dto: PropertyAddress;
    }) =>
      clientService.editPropertyAddress(client_id, address_id, dto),
    onSuccess: (data) => {
      toast.success(formatMessage({ id: "editPropertyAddress.propertyAddressUpdatedSuccess" }));
      queryClient.invalidateQueries({ queryKey: ["propertyAddresses"] });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}