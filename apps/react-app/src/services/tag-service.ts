import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { TagApi } from "./types";

/**
 * Tenant tag endpoints (adjust query keys / paths here if the backend contract differs):
 * - GET  .../member/tags — optional `search` for typeahead; omit `search` for filter option list
 * - POST .../member/tags — multipart: tag_id (empty when new), tag_name, client_id
 * - DELETE .../member/tags/:clientId/client/:tagId
 * Clients index: GET .../member/clients — `tags` array (same axios array style as `status`)
 */
const tagsMemberBase = () =>
  `${getApiBase()}/${getAuthTenant()}/member/tags`;

function isTagRow(x: unknown): x is TagApi {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o.id === "number" && typeof o.name === "string";
}

function normalizeTagsListPayload(payload: unknown): TagApi[] {
  if (payload == null) return [];
  if (Array.isArray(payload)) {
    return payload.filter(isTagRow);
  }
  const root = payload as Record<string, unknown>;
  const data = root.data;
  if (Array.isArray(data)) {
    return data.filter(isTagRow);
  }
  if (data && typeof data === "object" && Array.isArray((data as { data?: unknown }).data)) {
    return ((data as { data: unknown[] }).data).filter(isTagRow);
  }
  return [];
}

export const tagService = {
  async listTags(params?: { search?: string }) {
    const { data } = await instance.get<unknown>(tagsMemberBase(), {
      params:
        params?.search != null && params.search !== ""
          ? { search: params.search }
          : undefined,
    });
    return normalizeTagsListPayload(data);
  },

  async attachTagToClient(input: {
    clientId: number;
    tagName: string;
    tagId?: number;
  }) {
    const formData = new FormData();
    formData.append(
      "tag_id",
      input.tagId != null && Number.isFinite(input.tagId)
        ? String(input.tagId)
        : "",
    );
    formData.append("tag_name", input.tagName.trim());
    formData.append("client_id", String(input.clientId));
    const { data } = await instance.post(`${tagsMemberBase()}`, formData);
    return data;
  },

  async removeTagFromClient(clientId: number, tagId: number) {
    const { data } = await instance.delete(
      `${tagsMemberBase()}/${clientId}/client/${tagId}`,
    );
    return data;
  },
};

export function useTagSearchQuery(search: string) {
  const trimmed = search.trim();
  return useQuery({
    queryKey: ["tags", "search", trimmed] as const,
    queryFn: () => tagService.listTags({ search: trimmed }),
    enabled: trimmed.length >= 1 && !!getAuthTenant(),
    staleTime: 30_000,
  });
}

export function useTagsFilterOptionsQuery() {
  return useQuery({
    queryKey: ["tags", "filter"] as const,
    queryFn: () => tagService.listTags(),
    enabled: !!getAuthTenant(),
    staleTime: 5 * 60_000,
  });
}

export function useAttachClientTag(
  onError?: (error: unknown) => void,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      clientId: number;
      tagName: string;
      tagId?: number;
    }) => tagService.attachTagToClient(input),
    onSuccess: (_data, variables) => {
      toast.success(
        formatMessage({ id: "client.details.addTag.success" }),
      );
      queryClient.invalidateQueries({
        queryKey: ["clients", "view", variables.clientId],
      });
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      toast.error(formatMessage({ id: "auth.errorGeneric" }));
      onError?.(error);
    },
  });
}

export function useRemoveClientTag(
  onError?: (error: unknown) => void,
  onSuccess?: () => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      clientId,
      tagId,
    }: {
      clientId: number;
      tagId: number;
    }) => tagService.removeTagFromClient(clientId, tagId),
    onSuccess: (_data, variables) => {
      toast.success(
        formatMessage({ id: "client.details.removeTag.success" }),
      );
      queryClient.invalidateQueries({
        queryKey: ["clients", "view", variables.clientId],
      });
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      onSuccess?.();
    },
    onError: (error: unknown) => {
      toast.error(formatMessage({ id: "auth.errorGeneric" }));
      onError?.(error);
    },
  });
}
