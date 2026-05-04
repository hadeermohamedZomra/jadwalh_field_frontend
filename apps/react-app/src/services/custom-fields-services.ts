import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import {
  parseCustomFieldDetailResponse,
  parseCustomFieldsListResponse,
  parseCustomFieldsModuleListResponse,
} from "@/modules/settings/components/customFields/parseCustomFieldsResponse";
import type {
  CustomField,
  CustomFieldEditPayload,
  CustomFieldModuleId,
  CustomFieldsReorderPayload,
} from "@/modules/settings/components/customFields/types";

const customFieldsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/custom-fields`;

export const customFieldsServices = {
  async getCustomFields(): Promise<CustomField[]> {
    const { data } = await instance.get<unknown>(customFieldsUrl());
    return parseCustomFieldsListResponse(data);
  },
  async getCustomFieldsByModule(
    moduleId: CustomFieldModuleId,
  ): Promise<CustomField[]> {
    const { data } = await instance.get<unknown>(
      `${customFieldsUrl()}/module/${moduleId}`,
    );
    return parseCustomFieldsModuleListResponse(data, moduleId);
  },
  async getCustomField(
    id: string,
    moduleId?: CustomFieldModuleId,
  ): Promise<CustomField> {
    const { data } = await instance.get<unknown>(`${customFieldsUrl()}/${id}`);
    return parseCustomFieldDetailResponse(data, moduleId);
  },
  async createCustomField(customField: CustomField): Promise<void> {
    await instance.post(customFieldsUrl(), customField);
  },

  async updateCustomField(
    id: string,
    body: CustomFieldEditPayload,
  ): Promise<void> {
    await instance.put(`${customFieldsUrl()}/${id}`, body);
  },
  async deleteCustomField(id: string): Promise<void> {
    await instance.delete(`${customFieldsUrl()}/${id}`);
  },
  async reorderCustomFields(
    payload: CustomFieldsReorderPayload,
  ): Promise<void> {
    await instance.patch(`${customFieldsUrl()}/reorder`, payload);
  },

  async changeCustomFieldStatus(id: string, status: number): Promise<void> {
    await instance.patch(`${customFieldsUrl()}/${id}/status`, { status });
  },
};

export const useGetCustomField = (
  id: string,
  options?: { enabled?: boolean; moduleId?: CustomFieldModuleId },
) => {
  return useQuery({
    queryKey: ["customField", id, options?.moduleId ?? null],
    queryFn: () => customFieldsServices.getCustomField(id, options?.moduleId),
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
};

export const useGetCustomFields = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ["customFields"],
    queryFn: () => customFieldsServices.getCustomFields(),
    ...options,
  });
};

export const useGetCustomFieldsByModule = (
  moduleId: CustomFieldModuleId,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ["customFields", "module", moduleId],
    queryFn: () => customFieldsServices.getCustomFieldsByModule(moduleId),
    enabled: Boolean(moduleId) && (options?.enabled ?? true),
  });
};

export const useCreateCustomField = () => {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (customField: CustomField) =>
      customFieldsServices.createCustomField(customField),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      toast.success(formatMessage({ id: "savedSuccessfully" }));
    },
  });
};

export const useUpdateCustomField = () => {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CustomFieldEditPayload }) =>
      customFieldsServices.updateCustomField(id, body),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      if (variables.id) {
        queryClient.invalidateQueries({
          queryKey: ["customField", variables.id],
        });
      }
      toast.success(formatMessage({ id: "changedSuccessfully" }));
    },
  });
};

export const useReorderCustomFields = () => {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (payload: CustomFieldsReorderPayload) =>
      customFieldsServices.reorderCustomFields(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      toast.success(formatMessage({ id: "savedSuccessfully" }));
    },
    onError: (error) => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      if (status === 422 || status === 409) {
        const msg = getBackendErrorMessage(error);
        if (msg) toast.error(msg);
      }
    },
  });
};

export const useDeleteCustomField = () => {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (id: string) => customFieldsServices.deleteCustomField(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      toast.success(formatMessage({ id: "deletedSuccessfully" }));
    },
    onError: (error) => {
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      if (status === 422 || status === 409) {
        const msg = getBackendErrorMessage(error);
        if (msg) toast.error(msg);
      }
    },
  });
};

export const useChangeCustomFieldStatus = () => {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: number }) =>
      customFieldsServices.changeCustomFieldStatus(id, status),
    onSuccess: (_, variables: { id: string; status: number }) => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      if (variables.status === 1) {
        toast.success(
          formatMessage({ id: "settings.customFields.unarchivedSuccessfully" }),
        );
      } else {
        toast.success(
          formatMessage({ id: "settings.customFields.archivedSuccessfully" }),
        );
      }
    },
    onError: (error) => {
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      if (status === 422 || status === 409) {
        const msg = getBackendErrorMessage(error);
        if (msg) toast.error(msg);
      }
    },
  });
};
