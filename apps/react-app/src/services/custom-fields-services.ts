import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import instance, { getApiBase } from "../lib/axios-instance";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import {
  parseCustomFieldDetailResponse,
  parseCustomFieldsListResponse,
} from "@/modules/settings/components/customFields/parseCustomFieldsResponse";
import type {
  CustomField,
  CustomFieldModuleId,
} from "@/modules/settings/components/customFields/types";

const customFieldsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/custom-fields`;

export const customFieldsServices = {
  async getCustomFields(): Promise<CustomField[]> {
    // const { data } = await instance.get<unknown>(customFieldsUrl());
    const data = {
      client: [
        {
          id: 1,
          title: "Priority",
          type: "dropdown",
          type_value: "قائمة",
          is_transferable: false,
          status_key: 2,
          status_value: "مؤرشف",
          default_value: null,
          options: [
            {
              id: "custom_field_option_id",
              value: "Low",
              is_default: false,
            },
            {
              id: "custom_field_option_id",
              value: "Medium",
              is_default: true,
            },
            {
              id: "custom_field_option_id",
              value: "High",
              is_default: false,
            },
          ],
        },
        {
          id: 3,
          title: "Priority",
          type: "dropdown",
          type_value: "قائمة",
          is_transferable: false,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [
            {
              id: "custom_field_option_id",
              value: null,
              is_default: false,
            },
            {
              id: "custom_field_option_id",
              value: "Medium",
              is_default: true,
            },
            {
              id: "custom_field_option_id",
              value: "High",
              is_default: false,
            },
          ],
        },
        {
          id: 7,
          title: "Priority",
          type: "dropdown",
          type_value: "قائمة",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [
            {
              id: "custom_field_option_id",
              value: null,
              is_default: false,
            },
            {
              id: "custom_field_option_id",
              value: "Medium",
              is_default: true,
            },
            {
              id: "custom_field_option_id",
              value: "High",
              is_default: false,
            },
          ],
        },
        {
          id: 6,
          title: "Priority",
          type: "dropdown",
          type_value: "قائمة",
          is_transferable: false,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [
            {
              id: "custom_field_option_id",
              value: "Medium",
              is_default: true,
            },
            {
              id: "custom_field_option_id",
              value: "High",
              is_default: false,
            },
            {
              id: "custom_field_option_id",
              value: null,
              is_default: false,
            },
          ],
        },
        {
          id: 8,
          title: "Customer Notes",
          type: "text",
          type_value: "نص",
          is_transferable: false,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [],
        },
        {
          id: 10,
          title: "Customer Notes",
          type: "text",
          type_value: "نص",
          is_transferable: false,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [],
        },
        {
          id: 11,
          title: "Customer Notes",
          type: "text",
          type_value: "نص",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: "No notes provided",
          options: [],
        },
        {
          id: 12,
          title: "Customer Notes",
          type: "text",
          type_value: "نص",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [],
        },
        {
          id: 13,
          title: "Is VIP",
          type: "boolean",
          type_value: "صحيح/خطأ",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: 1,
          options: [],
        },
        {
          id: 16,
          title: "Priority",
          type: "dropdown",
          type_value: "قائمة",
          is_transferable: false,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [
            {
              id: "custom_field_option_id",
              value: null,
              is_default: false,
            },
            {
              id: "custom_field_option_id",
              value: "Medium",
              is_default: true,
            },
            {
              id: "custom_field_option_id",
              value: "High",
              is_default: false,
            },
          ],
        },
      ],
      address: [
        {
          id: 7,
          title: "Priority",
          type: "dropdown",
          type_value: "قائمة",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [
            {
              id: "custom_field_option_id",
              value: null,
              is_default: false,
            },
            {
              id: "custom_field_option_id",
              value: "Medium",
              is_default: true,
            },
            {
              id: "custom_field_option_id",
              value: "High",
              is_default: false,
            },
          ],
        },
        {
          id: 11,
          title: "Customer Notes",
          type: "text",
          type_value: "نص",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: "No notes provided",
          options: [],
        },
        {
          id: 12,
          title: "Customer Notes",
          type: "text",
          type_value: "نص",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [],
        },
        {
          id: 13,
          title: "Is VIP",
          type: "boolean",
          type_value: "صحيح/خطأ",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: 1,
          options: [],
        },
      ],
      job: [
        {
          id: 7,
          title: "Priority",
          type: "dropdown",
          type_value: "قائمة",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [
            {
              id: "custom_field_option_id",
              value: null,
              is_default: false,
            },
            {
              id: "custom_field_option_id",
              value: "Medium",
              is_default: true,
            },
            {
              id: "custom_field_option_id",
              value: "High",
              is_default: false,
            },
          ],
        },
        {
          id: 9,
          title: "Custom field for job",
          type: "text",
          type_value: "نص",
          is_transferable: false,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [],
        },
        {
          id: 11,
          title: "Customer Notes",
          type: "text",
          type_value: "نص",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: "No notes provided",
          options: [],
        },
        {
          id: 12,
          title: "Customer Notes",
          type: "text",
          type_value: "نص",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: null,
          options: [],
        },
        {
          id: 13,
          title: "Is VIP",
          type: "boolean",
          type_value: "صحيح/خطأ",
          is_transferable: true,
          status_key: 1,
          status_value: "نشط",
          default_value: 1,
          options: [],
        },
        {
          id: 14,
          title: "Weight",
          type: "number",
          type_value: "رقم",
          is_transferable: false,
          status_key: 1,
          status_value: "نشط",
          default_value: {
            unit: "kg",
            value: 10.5,
          },
          options: [],
        },
        {
          id: 15,
          title: "Room Size",
          type: "area",
          type_value: "مساحة (الطول * العرض)",
          is_transferable: false,
          status_key: 1,
          status_value: "نشط",
          default_value: {
            unit: "m2",
            width: 5,
            length: 8,
          },
          options: [],
        },
      ],
    };

    return parseCustomFieldsListResponse(data);
  },
  /**
   * Detail may return `{ data: { type_key, options: [{ id, value, is_default }], … } }`.
   * Pass `moduleId` so `owner_entity_type` is set when the body omits it.
   */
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

  async updateCustomField(customField: CustomField): Promise<void> {
    await instance.put(`${customFieldsUrl()}/${customField.id}`, customField);
  },
  async deleteCustomField(id: string): Promise<void> {
    await instance.delete(`${customFieldsUrl()}/${id}`);
  },
  async reorderCustomFields(customFields: CustomField[]): Promise<void> {
    await instance.put(`${customFieldsUrl()}/reorder`, customFields);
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
        queryClient.invalidateQueries({
          queryKey: ["customField", variables.id],
        });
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
        toast.success(formatMessage({ id: "customFields.unarchivedSuccessfully" }));
      } else {
        toast.success(formatMessage({ id: "customFields.archivedSuccessfully" }));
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
