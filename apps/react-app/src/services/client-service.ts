import {
  useMutation,
  useQuery,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type {
  AddClientDto,
  ClientDetailApi,
  ClientViewApi,
  ClientsListResponse,
  AllClientsListResponse,
  ClientDetailedListResponse,
  CreateLeadSourceDto,
  EditClientDto,
  LeadSourceApi,
  UpdateLeadSourceDto,
  Contact,
  ProfileDataApi,
  PropertyAddressShowApi,
  PropertyAddressViewApi,
  PropertyAddressesListResponse,
  AllPropertyAddressesListResponse,
  NoteApi,
} from "./types";
import type { PropertyAddress } from "@/modules/clients/types";
import { serializeVisitsListQueryParams } from "@/utils/visits-list-query";
import {
  appendNoteRelatedLinksToFormData,
  mapNoteApiRelatedLinks,
  noteRelatedLinksToApiRecord,
} from "@/modules/requests/components/note/noteRelatedLinks";
import type {
  Note as RequestNote,
  NoteRelatedLinks,
} from "@/modules/requests/components/note/types";
import { queryClient } from "@/lib/query-client";
import { parseMemberPaginatedList } from "./member-list-parse";

const clientsUrl = () => `${getApiBase()}/${getAuthTenant()}/member/clients`;
const clientUrl = () => `${getApiBase()}/${getAuthTenant()}/member`;
const addressesSearchUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/addresses/search`;
const leadSourcesUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/lead-source`;
const LEAD_SOURCES_QUERY_KEY = ["client-lead-sources"] as const;

const LEAD_SOURCE_FALLBACK: LeadSourceApi[] = [
  { id: -1, name: "Existing client", is_custom: 0 },
  { id: -2, name: "Facebook", is_custom: 0 },
  { id: -3, name: "Flyer", is_custom: 0 },
  { id: -4, name: "Google", is_custom: 0 },
  { id: -5, name: "Instagram", is_custom: 0 },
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
  /** Tag ids (multi-filter); query key `tag` for GET .../member/clients */
  tag?: number[];
}

function buildClientsListParams(params?: GetClientsParams): GetClientsParams {
  const p: GetClientsParams = { ...params };
  if (!p.status?.length) delete p.status;
  if (!p.tag?.length) delete p.tag;
  if (!p.search) delete p.search;
  if (!p.date) delete p.date;
  return p;
}

/**
 * Axios encodes `tag: [1,2]` as `tag[]=1&tag[]=2` by default; many Laravel APIs expect `tag=1&tag=2` instead.
 */
function serializeClientsListQuery(params: unknown): string {
  const p = buildClientsListParams(params as GetClientsParams | undefined);
  const sp = new URLSearchParams();
  if (p.page != null) sp.set("page", String(p.page));
  if (p.limit != null) sp.set("limit", String(p.limit));
  if (p.search) sp.set("search", p.search);
  if (p.date) sp.set("date", p.date);
  for (const id of p.status ?? []) {
    sp.append("status", String(id));
  }
  for (const id of p.tag ?? []) {
    sp.append("tag", String(id));
  }
  return sp.toString();
}

function mapClientNoteApiToNote(note: NoteApi): RequestNote {
  const attachments = (note.attachments ?? note.images ?? []).map((item) => ({
    id: String(item.id ?? ""),
    url: item.url ?? "",
    name: item.name ?? "",
    size: item.size,
  }));

  return {
    id: String(note.id),
    authorFirstName: note.created_by?.first_name ?? "",
    authorLastName: note.created_by?.last_name ?? "",
    authorAvatar: note.created_by?.image_url ?? undefined,
    createdAt: note.created_at,
    content: note.details,
    attachments,
    images: attachments,
    related_links: mapNoteApiRelatedLinks(note.related_links),
  };
}

export const clientService = {
  async getClients(params?: GetClientsParams) {
    const built = buildClientsListParams(params);
    const { data } = await instance.get<ClientsListResponse>(clientsUrl(), {
      params: built,
      paramsSerializer: serializeClientsListQuery,
    });
    return data;
  },

  async getClientsList(params?: GetClientsParams) {
    const built = buildClientsListParams(params);
    const { data } = await instance.get<AllClientsListResponse>(
      `${clientsUrl()}/list`,
      {
        params: built,
        paramsSerializer: serializeClientsListQuery,
      },
    );
    return data;
  },

  async getClientsDetailedList(search: string) {
    const { data } = await instance.get<ClientDetailedListResponse>(
      `${clientsUrl()}/detailed-list`,
      { params: { search } },
    );
    return data;
  },

  async getClientVisits(id: number, params: GetVisitsParams | undefined) {
    return instance.get<unknown>(
      `${clientsUrl()}/${encodeURIComponent(id)}/visits`,
      {
        params: params ?? {},
        paramsSerializer: (p) =>
          serializeVisitsListQueryParams(p as GetVisitsParams),
      },
    );
  },

  async getClient(id: number) {
    const { data } = await instance.get<{ data: ClientDetailApi }>(
      `${clientsUrl()}/${id}`,
    );
    return data.data;
  },

  async getClientView(id: number) {
    const { data } = await instance.get<{ data: ClientViewApi }>(
      `${clientsUrl()}/view/${id}`,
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

  /**
   * Update only a client's VAT account number.
   * Endpoint: POST {{url}}/:tenant/member/clients/:client/vat-account-number
   */
  async updateClientVatAccountNumber(id: number, vatAccountNumber: string) {
    const { data } = await instance.post(
      `${clientsUrl()}/${id}/vat-account-number`,
      { vat_account_number: vatAccountNumber },
    );
    return data;
  },

  /**
   * Delete client. Endpoint: DELETE {{url}}/:tenant/client/clients/:id
   */
  async deleteClient(id: number) {
    const { data } = await instance.delete(`${clientsUrl()}/${id}`);
    return data;
  },

  /**
   * Archive client. Endpoint: POST {{url}}/:tenant/client/clients/:id/archive
   */
  async archiveClient(id: number) {
    const { data } = await instance.post(`${clientsUrl()}/${id}/archive`);
    return data;
  },

  async canArchiveClient(id: number) {
    const { data } = await instance.get(`${clientsUrl()}/${id}/can-archive`);
    return data;
  },

  async unarchiveClient(id: number) {
    const { data } = await instance.post(`${clientsUrl()}/${id}/unarchive`);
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

  async getLeadSource(id: number) {
    const { data } = await instance.get<
      { data: LeadSourceApi } | LeadSourceApi
    >(`${leadSourcesUrl()}/${id}`);
    return (data as any)?.data ?? data;
  },

  async updateLeadSource(id: number, dto: UpdateLeadSourceDto) {
    const { data } = await instance.put<
      { data: LeadSourceApi } | LeadSourceApi
    >(`${leadSourcesUrl()}/${id}`, dto);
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

  async editContactInClient(
    client_id: number,
    contact_id: number,
    dto: Contact,
  ) {
    const { data } = await instance.put(
      `${clientsUrl()}/${client_id}/contacts/${contact_id}`,
      dto,
    );
    return data;
  },

  async deleteContactInClient(client_id: number, contact_id: number) {
    const { data } = await instance.delete(
      `${clientsUrl()}/${client_id}/contacts/${contact_id}`,
    );
    return data;
  },

  async getNoteData(noteId: number) {
    const { data } = await instance.get<{ data: NoteApi }>(
      `${clientUrl()}/notes/${noteId}`,
    );
    return mapClientNoteApiToNote(data.data);
  },

  async addNote(
    moduleId: number,
    module: "client" | "service_request" | "job" | "visit" | "receipt_voucher",
    details: string,
    images: File[],
    onUploadProgress?: (percent: number) => void,
    related_links?: NoteRelatedLinks,
  ) {
    const formData = new FormData();
    formData.append("details", details);
    formData.append("module_id", moduleId.toString());
    formData.append("module", module.toString());
    appendNoteRelatedLinksToFormData(formData, "related_links", related_links);
    images.forEach((file, i) => formData.append(`attachments[${i}]`, file));
    const { data } = await instance.post(`${clientUrl()}/notes`, formData, {
      onUploadProgress: onUploadProgress
        ? (e) => {
            if (e.total)
              onUploadProgress(Math.round((e.loaded * 100) / e.total));
          }
        : undefined,
    });
    return data;
  },

  async editNote(
    moduleId: number,
    module: "client" | "service_request" | "job" | "visit" | "receipt_voucher",
    noteId: number,
    details: string,
    newImages: File[],
    deleteImageIds: string[],
    onUploadProgress?: (percent: number) => void,
    related_links?: NoteRelatedLinks,
  ) {
    if (newImages.length > 0 || deleteImageIds.length > 0) {
      const formData = new FormData();
      formData.append("_method", "PUT");
      formData.append("details", details);
      formData.append("module_id", moduleId.toString());
      formData.append("module", module);
      appendNoteRelatedLinksToFormData(
        formData,
        "related_links",
        related_links,
      );
      newImages.forEach((file, i) =>
        formData.append(`attachments[${i}]`, file),
      );
      deleteImageIds.forEach((id, i) =>
        formData.append(`delete_attachments[${i}]`, id),
      );
      const { data } = await instance.post(
        `${clientUrl()}/notes/${noteId}`,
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
      const { data } = await instance.put(`${clientUrl()}/notes/${noteId}`, {
        module_id: moduleId,
        module,
        details,
        related_links: noteRelatedLinksToApiRecord(related_links) ?? {},
      });
      return data;
    }
  },

  async deleteNote(noteId: number) {
    const { data } = await instance.delete(`${clientUrl()}/notes/${noteId}`);
    return data;
  },

  /**
   * Get addresses for a client. Used by the property dropdown in Add Request and elsewhere.
   * Endpoint: GET {{url}}/:tenant/client/clients/:client/addresses
   */
  async getPropertyAddresses(
    clientId: number,
    params?: { search?: string; page?: number; limit?: number },
  ) {
    const { data } = await instance.get<PropertyAddressesListResponse>(
      `${clientsUrl()}/${clientId}/addresses`,
      { params },
    );
    return data;
  },

  async getAllPropertyAddresses(clientId: number, search?: string) {
    const { data } = await instance.get<AllPropertyAddressesListResponse>(
      `${clientsUrl()}/${clientId}/addresses/list`,
      { params: { search } },
    );
    return data;
  },

  /**
   * Global address search across all clients.
   * Endpoint: GET {{url}}/:tenant/member/addresses/search?search=<query>
   */
  async searchAddresses(search: string) {
    const { data } = await instance.get<unknown>(addressesSearchUrl(), {
      params: { search },
    });
    return data;
  },

  async getPropertyVisits(
    id: number,
    addressId: number,
    params: GetVisitsParams | undefined,
  ) {
    return instance.get<unknown>(
      `${clientsUrl()}/${encodeURIComponent(id)}/addresses/${encodeURIComponent(addressId)}/visits`,
      {
        params: params ?? {},
        paramsSerializer: (p) =>
          serializeVisitsListQueryParams(p as GetVisitsParams),
      },
    );
  },

  async addPropertyAddress(clientId: number, dto: PropertyAddress) {
    const { data } = await instance.post(
      `${clientsUrl()}/${clientId}/addresses`,
      dto,
    );
    return data;
  },

  async editPropertyAddress(
    clientId: number,
    addressId: number,
    dto: PropertyAddress,
  ) {
    const { data } = await instance.put(
      `${clientsUrl()}/${clientId}/addresses/${addressId}`,
      dto,
    );
    return data;
  },

  async getPropertyAddress(clientId: number, addressId: number) {
    const { data } = await instance.get<{ data: PropertyAddressShowApi }>(
      `${clientsUrl()}/${clientId}/addresses/${addressId}`,
    );
    return (data as any)?.data ?? data ?? ({} as PropertyAddressShowApi);
  },

  async getPropertyAddressView(clientId: number, addressId: number) {
    const { data } = await instance.get<{ data: PropertyAddressViewApi }>(
      `${clientsUrl()}/${clientId}/addresses/view/${addressId}`,
    );
    return (data as any)?.data ?? data ?? ({} as PropertyAddressViewApi);
  },

  async addContactToAddress(clientId: number, addressId: number, dto: Contact) {
    const { data } = await instance.post(
      `${clientsUrl()}/${clientId}/addresses/${addressId}/contacts`,
      dto,
    );
    return data;
  },

  async getContactInAddress(
    client_id: number,
    addressId: number,
    contact_id: number,
  ) {
    const { data } = await instance.get(
      `${clientsUrl()}/${client_id}/addresses/${addressId}/contacts/${contact_id}`,
    );
    return (data as any)?.data ?? data ?? {};
  },

  async editContactInAddress(
    clientId: number,
    addressId: number,
    contactId: number,
    dto: Contact,
  ) {
    const { data } = await instance.post(
      `${clientsUrl()}/${clientId}/addresses/${addressId}/contacts/${contactId}?_method=PUT`,
      dto,
    );
    return data;
  },

  async deleteContactFromAddress(
    clientId: number,
    addressId: number,
    contactId: number,
  ) {
    const { data } = await instance.delete(
      `${clientsUrl()}/${clientId}/addresses/${addressId}/contacts/${contactId}`,
    );
    return data;
  },

  async deletePropertyAddress(clientId: number, addressId: number) {
    const { data } = await instance.delete(
      `${clientsUrl()}/${clientId}/addresses/${addressId}`,
    );
    return data;
  },

  async getContacts(client_id: number) {
    const { data } = await instance.get(
      `${clientsUrl()}/${client_id}/contacts`,
    );
    const list = Array.isArray(data) ? data : (data as any)?.data;
    return Array.isArray(list) ? list : [];
  },

  /** GET `…/clients/:client_id/contacts/list` — contact picker rows for To/CC fields. */
  async getContactsList(client_id: number) {
    const { data } = await instance.get<unknown>(
      `${clientsUrl()}/${client_id}/contacts/list`,
    );
    if (Array.isArray(data)) return data;
    if (data != null && typeof data === "object") {
      const record = data as Record<string, unknown>;
      if (Array.isArray(record.data)) return record.data;
      if (Array.isArray(record.contacts)) return record.contacts;
    }
    return [];
  },

  async getContact(client_id: number, contact_id: number) {
    const { data } = await instance.get(
      `${clientsUrl()}/${client_id}/contacts/${contact_id}`,
    );
    return (data as any)?.data ?? data ?? {};
  },

  async validateClient(dto: AddClientDto) {
    const { data } = await instance.post(
      `${clientsUrl()}/check-duplicate`,
      dto,
    );
    return data;
  },

  async getClientActivitiesCount(id: number) {
    const { data } = await instance.get<unknown>(
      `${clientsUrl()}/${id}/activities`,
      {
        headers: { Accept: "application/json" },
      },
    );
    return (data as { data: unknown }).data;
  },
};

export interface GetVisitsParams {
  page?: number;
  search?: string;
  date?: string;
  status?: number[];
}

/** GET .../clients/:id/activities — delete-confirmation copy + activity metadata (see `extractClientDeleteImpact`). */
export function useGetClientActivitiesCount(
  id: number,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useQuery({
    queryKey: ["activities", id],
    queryFn: () => clientService.getClientActivitiesCount(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useGetClients(params?: GetClientsParams) {
  return useQuery({
    queryKey: ["clients", params],
    queryFn: () => clientService.getClients(params),
    enabled: !!getAuthTenant(),
  });
}

export function useGetClientVisits(
  id: string,
  params: Omit<GetVisitsParams, "page"> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["visits", "infinite", "client", id, params],

    queryFn: async ({ pageParam }) => {
      const { data: body } = await clientService.getClientVisits(Number(id), {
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

export function useGetVisitsProperty(
  id: string,
  addressId: string,
  params: Omit<GetVisitsParams, "page"> | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["visits", "infinite", id, params],

    queryFn: async ({ pageParam }) => {
      const { data: body } = await clientService.getPropertyVisits(
        Number(id),
        Number(addressId),
        {
          ...(params ?? {}),
          page: pageParam as number,
        },
      );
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

export function useGetAllClients(params?: GetClientsParams) {
  return useQuery({
    queryKey: ["clients", params],
    queryFn: () => clientService.getClientsList(params),
    enabled: !!getAuthTenant(),
  });
}

/** Calls the detailed-list endpoint only when a non-empty search string is provided. */
export function useGetClientsDetailedList(search: string) {
  return useQuery({
    queryKey: ["clients", "detailed-list", search],
    queryFn: () => clientService.getClientsDetailedList(search),
    enabled: !!getAuthTenant() && search.trim().length > 0,
  });
}

export function useGetClientList(params?: GetClientsParams) {
  return useQuery({
    queryKey: ["clients", params],
    queryFn: () => clientService.getClients(params),
    enabled: !!getAuthTenant(),
  });
}

export function useGetClientsInfinite(params?: Omit<GetClientsParams, "page">) {
  const queryKey = [
    "clients",
    "infinite",
    params?.search ?? "",
    params?.date ?? "",
    params?.status?.length
      ? [...params.status].sort((a, b) => a - b).join(",")
      : "",
    params?.tag?.length ? [...params.tag].sort((a, b) => a - b).join(",") : "",
  ] as const;
  return useInfiniteQuery({
    queryKey,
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

export function useGetClientView(id: number | null) {
  return useQuery({
    queryKey: ["view", id],
    queryFn: () => clientService.getClientView(id!),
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

export function useGetContactsList(client_id: number | null) {
  return useQuery({
    queryKey: ["clients", client_id, "contacts", "list"],
    queryFn: () => clientService.getContactsList(client_id!),
    enabled: !!client_id && !!getAuthTenant(),
  });
}

export function useGetContact(
  client_id: number | null,
  contact_id: number | null,
) {
  return useQuery({
    queryKey: ["clients", client_id, "contacts", contact_id],
    queryFn: () => clientService.getContact(client_id!, contact_id!),
    enabled: !!client_id && !!contact_id && !!getAuthTenant(),
    staleTime: 0,
    refetchOnMount: "always", // Always refetch when opening edit modal (query re-enables)
  });
}

export type AddClientVariables =
  AddClientDto | { dto: AddClientDto; successMessageId?: string };

function normalizeAddClientVariables(v: AddClientVariables): AddClientDto {
  return typeof (v as { dto?: AddClientDto }).dto === "object"
    ? (v as { dto: AddClientDto }).dto
    : (v as AddClientDto);
}

export function useAddClient(
  onSuccess?: (response: any) => void,
  onError?: (error: any) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: AddClientVariables) =>
      clientService.addClient(normalizeAddClientVariables(variables)),
    onSuccess: (response, variables) => {
      const messageId =
        typeof (variables as { successMessageId?: string }).successMessageId ===
        "string"
          ? (variables as { successMessageId: string }).successMessageId
          : "addClient.clientSavedSuccess";
      toast.success(formatMessage({ id: messageId }));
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
    onSuccess: (response) => {
      toast.success(formatMessage({ id: "editClient.clientUpdatedSuccess" }));
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      onSuccess?.(response);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useUpdateClientVatAccountNumber(
  onSuccess?: (response: any) => void,
  onError?: (error: any) => void,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      vatAccountNumber,
    }: {
      id: number;
      vatAccountNumber: string;
    }) => clientService.updateClientVatAccountNumber(id, vatAccountNumber),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      onSuccess?.(response);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useDeleteClient(
  onSuccess?: () => void,
  onError?: (error: any) => void,
) {
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: (id: number) => clientService.deleteClient(id),
    onSuccess: (_data, id) => {
      toast.success(formatMessage({ id: "client.list.deleteSuccess" }));
      queryClient.removeQueries({ queryKey: ["clients", id] });
      onSuccess?.();
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useArchiveClient(
  onSuccess?: () => void,
  onError?: (error: any) => void,
) {
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: (id: number) => clientService.archiveClient(id),
    onSuccess: (_, id) => {
      toast.success(formatMessage({ id: "client.list.archiveSuccess" }));
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["view", id] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error.response.data.message);
      onError?.(error);
    },
  });
}

export function useCanArchiveClient(
  id: number,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["clients", id, "can-archive"],
    queryFn: () => clientService.canArchiveClient(id),
    enabled: !!id && !!getAuthTenant() && (options?.enabled ?? true),
  });
}

export function useUnarchiveClient(
  onSuccess?: () => void,
  onError?: (error: any) => void,
) {
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: (id: number) => clientService.unarchiveClient(id),
    onSuccess: (_, id) => {
      toast.success(formatMessage({ id: "client.list.unarchiveSuccess" }));
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["view", id] });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useGetLeadSources(enabled = true) {
  return useQuery({
    queryKey: LEAD_SOURCES_QUERY_KEY,
    queryFn: () => clientService.getLeadSources(),
    enabled: enabled && !!getAuthTenant(),
  });
}

export function useCreateLeadSource(
  onSuccess?: (
    source: LeadSourceApi,
    latestSources: LeadSourceApi[],
  ) => void | Promise<void>,
  onError?: (error: any) => void,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateLeadSourceDto) =>
      clientService.createLeadSource(dto),
    onSuccess: async (source) => {
      const latestSources = await queryClient.fetchQuery({
        queryKey: LEAD_SOURCES_QUERY_KEY,
        queryFn: () => clientService.getLeadSources(),
        staleTime: 0,
      });
      await onSuccess?.(source, latestSources);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useGetLeadSource(id: number | null, enabled = true) {
  return useQuery({
    queryKey: ["client-lead-source", id],
    queryFn: () => clientService.getLeadSource(id!),
    enabled: !!id && enabled && !!getAuthTenant(),
  });
}

export function useUpdateLeadSource(
  onSuccess?: (source: LeadSourceApi) => void,
  onError?: (error: any) => void,
) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateLeadSourceDto }) =>
      clientService.updateLeadSource(id, dto),
    onSuccess: (source) => {
      queryClient.invalidateQueries({ queryKey: ["client-lead-sources"] });
      queryClient.invalidateQueries({
        queryKey: ["client-lead-source", source.id],
      });
      toast.success(
        formatMessage({ id: "addClient.leadSourceUpdatedSuccess" }),
      );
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
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: (id: number) => clientService.deleteLeadSource(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["client-lead-sources"] });
      queryClient.removeQueries({ queryKey: ["client-lead-source", id] });
      toast.success(
        formatMessage({ id: "addClient.leadSourceDeletedSuccess" }),
      );
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useGetProfileData() {
  return useQuery({
    queryKey: ["profile-data"],
    queryFn: () => clientService.getProfileData(),
    enabled: !!getAuthTenant(),
  });
}

export function useAddContactInClient(
  onError?: (error: any) => void,
  onSuccess?: (data: Contact) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ client_id, dto }: { client_id: number; dto: Contact }) =>
      clientService.addContactInClient(client_id, dto),
    onSuccess: (data, variables) => {
      toast.success(formatMessage({ id: "addContact.contactAddedSuccess" }));
      queryClient.invalidateQueries({
        queryKey: ["view", variables.client_id],
      });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useEditContactInClient(
  onError?: (error: any) => void,
  onSuccess?: (data: Contact) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      client_id,
      contact_id,
      dto,
    }: {
      client_id: number;
      contact_id: number;
      dto: Contact;
    }) => clientService.editContactInClient(client_id, contact_id, dto),
    onSuccess: (data, variables) => {
      toast.success(formatMessage({ id: "editContact.contactUpdatedSuccess" }));
      queryClient.invalidateQueries({
        queryKey: ["view", variables.client_id],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "clients",
          variables.client_id,
          "contacts",
          variables.contact_id,
        ],
      });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useDeleteContactInClient(
  onError?: (error: any) => void,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      client_id,
      contact_id,
    }: {
      client_id: number;
      contact_id: number;
    }) => clientService.deleteContactInClient(client_id, contact_id),
    onSuccess: (_, variables) => {
      toast.success(
        formatMessage({ id: "deleteContact.contactDeletedSuccess" }),
      );
      queryClient.invalidateQueries({
        queryKey: ["view", variables.client_id],
      });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useGetNoteData(noteId: number) {
  return useQuery({
    queryKey: ["notes", noteId],
    queryFn: () => clientService.getNoteData(noteId),
    enabled: !!noteId && !!getAuthTenant(),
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
      moduleId,
      module,
      details,
      attachments,
      onUploadProgress,
      related_links,
    }: {
      moduleId: number;
      module:
        "client" | "service_request" | "job" | "visit" | "receipt_voucher";
      /** Required when `module` is `visit` — used to invalidate visit detail query. */
      jobId?: string;
      details: string;
      attachments: File[];
      onUploadProgress?: (p: number) => void;
      related_links?: NoteRelatedLinks;
    }) =>
      clientService.addNote(
        moduleId,
        module,
        details,
        attachments,
        onUploadProgress,
        related_links,
      ),
    onSuccess: (_, variables) => {
      toast.success(formatMessage({ id: "notes.addedSuccess" }));
      if (variables.module === "client") {
        queryClient.invalidateQueries({
          queryKey: ["view", variables.moduleId],
        });
      } else if (variables.module === "service_request") {
        queryClient.invalidateQueries({
          queryKey: ["service-request-details"],
        });
      } else if (variables.module === "job") {
        queryClient.invalidateQueries({
          queryKey: ["jobs", "view", variables.moduleId],
        });
        queryClient.invalidateQueries({
          queryKey: ["jobs", "show", variables.moduleId],
        });
      } else if (variables.module === "visit" && variables.jobId) {
        queryClient.invalidateQueries({
          queryKey: [
            "visits",
            "view",
            variables.jobId,
            String(variables.moduleId),
          ],
        });
      } else if (variables.module === "receipt_voucher") {
        queryClient.invalidateQueries({
          queryKey: ["receipt-vouchers", "view", variables.moduleId],
        });
      }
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
      moduleId,
      module,
      noteId,
      details,
      newImages,
      deleteImageIds,
      onUploadProgress,
      related_links,
    }: {
      moduleId: number;
      module:
        "client" | "service_request" | "job" | "visit" | "receipt_voucher";
      jobId?: string;
      noteId: number;
      details: string;
      newImages: File[];
      deleteImageIds: string[];
      onUploadProgress?: (p: number) => void;
      related_links?: NoteRelatedLinks;
    }) =>
      clientService.editNote(
        moduleId,
        module,
        noteId,
        details,
        newImages,
        deleteImageIds,
        onUploadProgress,
        related_links,
      ),
    onSuccess: (_, variables) => {
      toast.success(formatMessage({ id: "notes.updatedSuccess" }));
      if (variables.module === "client") {
        queryClient.invalidateQueries({
          queryKey: ["view", variables.moduleId],
        });
      } else if (variables.module === "service_request") {
        queryClient.invalidateQueries({
          queryKey: ["service-request-details"],
        });
      } else if (variables.module === "job") {
        queryClient.invalidateQueries({
          queryKey: ["jobs", "view", variables.moduleId],
        });
        queryClient.invalidateQueries({
          queryKey: ["jobs", "show", variables.moduleId],
        });
      } else if (variables.module === "visit" && variables.jobId) {
        queryClient.invalidateQueries({
          queryKey: [
            "visits",
            "view",
            variables.jobId,
            String(variables.moduleId),
          ],
        });
      } else if (variables.module === "receipt_voucher") {
        queryClient.invalidateQueries({
          queryKey: ["receipt-vouchers", "view", variables.moduleId],
        });
      }
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useDeleteNote(
  onError?: (error: any) => void,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      noteId,
    }: {
      module:
        "client" | "service_request" | "job" | "visit" | "receipt_voucher";
      moduleId: number;
      jobId?: string;
      noteId: number;
    }) => clientService.deleteNote(noteId),
    onSuccess: (_, variables) => {
      if (variables.module === "client") {
        queryClient.invalidateQueries({
          queryKey: ["view", variables.moduleId],
        });
      } else if (variables.module === "service_request") {
        queryClient.invalidateQueries({
          queryKey: ["service-request-details"],
        });
      } else if (variables.module === "job") {
        queryClient.invalidateQueries({
          queryKey: ["jobs", "view", variables.moduleId],
        });
        queryClient.invalidateQueries({
          queryKey: ["jobs", "show", variables.moduleId],
        });
      } else if (variables.module === "visit" && variables.jobId) {
        queryClient.invalidateQueries({
          queryKey: [
            "visits",
            "view",
            variables.jobId,
            String(variables.moduleId),
          ],
        });
      } else if (variables.module === "receipt_voucher") {
        queryClient.invalidateQueries({
          queryKey: ["receipt-vouchers", "view", variables.moduleId],
        });
      }
      toast.success(formatMessage({ id: "notes.deletedSuccess" }));
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useGetContactInAddress(
  clientId: number | null,
  addressId: number | null,
  contactId: number | null,
) {
  return useQuery({
    queryKey: ["contact-in-address", clientId, addressId, contactId],
    queryFn: () =>
      clientService.getContactInAddress(clientId!, addressId!, contactId!),
    enabled: !!clientId && !!addressId && !!contactId && !!getAuthTenant(),
    staleTime: 0,
    refetchOnMount: "always", // Always refetch when opening edit modal (query re-enables)
  });
}

export function useAddPropertyAddress(
  onError?: (error: any) => void,
  onSuccess?: (data: PropertyAddress) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      clientId,
      dto,
    }: {
      clientId: number;
      dto: PropertyAddress;
    }) => clientService.addPropertyAddress(clientId, dto),
    onSuccess: (data) => {
      toast.success(
        formatMessage({ id: "addPropertyAddress.propertyAddressAddedSuccess" }),
      );
      // Prefix must match useGetPropertyAddressesInfinite (["property-addresses", "infinite", ...])
      queryClient.invalidateQueries({
        queryKey: ["property-addresses"],
      });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useEditPropertyAddress(
  onError?: (error: any) => void,
  onSuccess?: (data: PropertyAddress) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      clientId,
      addressId,
      dto,
    }: {
      clientId: number;
      addressId: number;
      dto: PropertyAddress;
    }) => clientService.editPropertyAddress(clientId, addressId, dto),
    onSuccess: (data, variables) => {
      toast.success(
        formatMessage({
          id: "editPropertyAddress.propertyAddressUpdatedSuccess",
        }),
      );
      queryClient.invalidateQueries({
        queryKey: ["property-addresses"],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "property-address",
          "show",
          variables.clientId,
          variables.addressId,
        ],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "property-address",
          "view",
          variables.clientId,
          variables.addressId,
        ],
      });
      queryClient.invalidateQueries({
        queryKey: ["clients", variables.clientId],
      });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useGetPropertyAddressesInfinite(
  clientId: number | null,
  search?: string,
) {
  const searchParam =
    search && search.trim().length >= 3 ? search.trim() : undefined;
  return useInfiniteQuery({
    queryKey: ["property-addresses", "infinite", clientId, searchParam],
    queryFn: ({ pageParam }) =>
      clientService.getPropertyAddresses(clientId!, {
        search: searchParam,
        page: pageParam,
        limit: 10,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { current_page, last_page } = lastPage.meta;
      return current_page < last_page ? current_page + 1 : undefined;
    },
    enabled: !!clientId && !!getAuthTenant(),
  });
}

export function useGetPropertyAddress(
  clientId: number | null,
  addressId: number | null,
) {
  return useQuery({
    queryKey: ["property-address", "show", clientId, addressId],
    queryFn: () => clientService.getPropertyAddress(clientId!, addressId!),
    enabled: !!clientId && !!addressId && !!getAuthTenant(),
  });
}

export function useGetPropertyAddressView(
  clientId: number | null,
  addressId: number | null,
) {
  return useQuery({
    queryKey: ["property-address", "view", clientId, addressId],
    queryFn: () => clientService.getPropertyAddressView(clientId!, addressId!),
    enabled: !!clientId && !!addressId && !!getAuthTenant(),
  });
}

export function useGetAllPropertyAddresses(
  clientId: number | null,
  search?: string,
) {
  return useQuery({
    queryKey: ["property-addresses", "all", clientId, search],
    queryFn: () => clientService.getAllPropertyAddresses(clientId!, search),
    enabled: !!clientId && !!getAuthTenant(),
  });
}

export interface AddressSearchResult {
  id: number;
  /** Human-readable address label (e.g. title or concatenated street/city/province). */
  title?: string | null;
  street?: string | null;
  city?: string | null;
  province?: string | null;
  short_address?: string | null;
  client?: {
    id: number;
    first_name?: string | null;
    last_name?: string | null;
    company_name?: string | null;
  } | null;
}

function normalizeAddressSearchResults(raw: unknown): AddressSearchResult[] {
  if (Array.isArray(raw)) return raw as AddressSearchResult[];
  const r = raw as Record<string, unknown> | null;
  if (!r) return [];
  if (Array.isArray(r.data)) return r.data as AddressSearchResult[];
  if (Array.isArray((r.data as Record<string, unknown> | undefined)?.data))
    return (r.data as Record<string, unknown>).data as AddressSearchResult[];
  return [];
}

export function useSearchAddresses(search: string) {
  const trimmed = search.trim();
  return useQuery({
    queryKey: ["addresses", "search", trimmed],
    queryFn: async () => {
      const raw = await clientService.searchAddresses(trimmed);
      return normalizeAddressSearchResults(raw);
    },
    enabled: trimmed.length >= 1 && !!getAuthTenant(),
    staleTime: 10_000,
  });
}

export function useAddContactToAddress(
  onError?: (error: any) => void,
  onSuccess?: (data: any) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      clientId,
      addressId,
      dto,
    }: {
      clientId: number;
      addressId: number;
      dto: Contact;
    }) => clientService.addContactToAddress(clientId, addressId, dto),
    onSuccess: (data, variables) => {
      toast.success(formatMessage({ id: "addContact.contactAddedSuccess" }));
      queryClient.invalidateQueries({
        queryKey: [
          "property-address",
          "show",
          variables.clientId,
          variables.addressId,
        ],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "property-address",
          "view",
          variables.clientId,
          variables.addressId,
        ],
      });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useEditContactInAddress(
  onError?: (error: any) => void,
  onSuccess?: (data: any) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      clientId,
      addressId,
      contactId,
      dto,
    }: {
      clientId: number;
      addressId: number;
      contactId: number;
      dto: Contact;
    }) =>
      clientService.editContactInAddress(clientId, addressId, contactId, dto),
    onSuccess: (data, variables) => {
      toast.success(formatMessage({ id: "editContact.contactUpdatedSuccess" }));
      queryClient.invalidateQueries({
        queryKey: [
          "property-address",
          "show",
          variables.clientId,
          variables.addressId,
        ],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "property-address",
          "view",
          variables.clientId,
          variables.addressId,
        ],
      });
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useDeletePropertyAddress(
  onError?: (error: any) => void,
  onSuccess?: () => void,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      clientId,
      addressId,
    }: {
      clientId: number;
      addressId: number;
    }) => clientService.deletePropertyAddress(clientId, addressId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["property-addresses"],
      });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useDeleteContactFromAddress(
  onError?: (error: any) => void,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      clientId,
      addressId,
      contactId,
    }: {
      clientId: number;
      addressId: number;
      contactId: number;
    }) =>
      clientService.deleteContactFromAddress(clientId, addressId, contactId),
    onSuccess: (_, variables) => {
      toast.success(
        formatMessage({ id: "deleteContact.contactDeletedSuccess" }),
      );
      queryClient.invalidateQueries({
        queryKey: [
          "property-address",
          "show",
          variables.clientId,
          variables.addressId,
        ],
      });
      queryClient.invalidateQueries({
        queryKey: [
          "property-address",
          "view",
          variables.clientId,
          variables.addressId,
        ],
      });
      onSuccess?.();
    },
    onError: (error: any) => onError?.(error),
  });
}

export function useValidateClient(
  onError?: (error: any) => void,
  onSuccess?: (data: ClientDetailApi) => void,
) {
  return useMutation({
    mutationFn: (dto: AddClientDto) => clientService.validateClient(dto),
    onSuccess: (data) => {
      onSuccess?.(data);
    },
    onError: (error: any) => onError?.(error),
  });
}
