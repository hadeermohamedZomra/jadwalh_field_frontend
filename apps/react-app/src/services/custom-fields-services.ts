import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import type { CustomField } from "@/modules/settings/components/customFields/types";

const customFieldsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/custom-fields`;

export const customFieldsServices = {
  async getCustomFields(): Promise<CustomField[]> {
    const { data } = await instance.get<CustomField[]>(customFieldsUrl());
    return data;
  },
  async getCustomField(id: string): Promise<CustomField> {
    const { data } = await instance.get<CustomField>(`${customFieldsUrl()}/${id}`);
    return data;
  },
  async createCustomField(customField: CustomField): Promise<void> {
    await instance.post(customFieldsUrl(), customField);
  },
  async updateCustomField(customField: CustomField): Promise<void> {
    await instance.put(`${customFieldsUrl()}/${customField.id}`, customField);
  },
  async deleteCustomField(id: string): Promise<void> {
    await instance.delete(`${customFieldsUrl()}/${id}`);
  },
  async reorderCustomFields(customFields: CustomField[]): Promise<void> {
    await instance.put(`${customFieldsUrl()}/reorder`, customFields);
  },

  async archiveCustomField(id: string): Promise<void> {
    await instance.put(`${customFieldsUrl()}/${id}/archive`);
  },
  async unarchiveCustomField(id: string): Promise<void> {
    await instance.put(`${customFieldsUrl()}/${id}/unarchive`);
  },
};


export const useGetCustomField = (
  id: string,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ["customField", id],
    queryFn: () => customFieldsServices.getCustomField(id),
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
};

export const useGetCustomFields = () => {
  return useQuery({
    queryKey: ["customFields"],
    queryFn: () => customFieldsServices.getCustomFields(),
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
      toast.success(formatMessage({ id: "customFields.createdSuccessfully" }));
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

export const useUpdateCustomField = () => {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (customField: CustomField) =>
      customFieldsServices.updateCustomField(customField),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      if (variables.id) {
        queryClient.invalidateQueries({ queryKey: ["customField", variables.id] });
      }
      toast.success(formatMessage({ id: "customFields.updatedSuccessfully" }));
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


export const useDeleteCustomField = () => {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (id: string) => customFieldsServices.deleteCustomField(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      toast.success(formatMessage({ id: "customFields.deletedSuccessfully" }));
    },
    onError: (error) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 422 || status === 409) {
        const msg = getBackendErrorMessage(error);
        if (msg) toast.error(msg);
      }
    },
  });
};

export const useArchiveCustomField = () => {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (id: string) => customFieldsServices.archiveCustomField(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      toast.success(formatMessage({ id: "customFields.archivedSuccessfully" }));
    },
  });
};

export const useUnarchiveCustomField = () => {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  return useMutation({
    mutationFn: (id: string) => customFieldsServices.unarchiveCustomField(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customFields"] });
      toast.success(formatMessage({ id: "customFields.unarchivedSuccessfully" }));
    },
  });
};