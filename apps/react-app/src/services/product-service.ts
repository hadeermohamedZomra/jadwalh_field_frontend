import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type { ProductServiceCreateRequest, ProductServiceApi } from "./types";
import type { ProductServiceSettingsPayload } from "@/modules/settings/components/productsServices/types";
import {
  payloadToApiBody,
  payloadToFormData,
  apiItemToProductServiceItem,
  type ProductServiceItemMapped,
} from "@/modules/settings/components/productsServices/mappers";
import { getBackendErrorMessage } from "@/utils/form-errors";

/** Extract success message from backend response (top-level or data.message). */
function getResponseMessage(data: unknown): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  const d = data as Record<string, unknown>;
  if (typeof d.message === "string") return d.message;
  const inner = d.data;
  if (
    inner &&
    typeof inner === "object" &&
    typeof (inner as Record<string, unknown>).message === "string"
  )
    return (inner as Record<string, unknown>).message as string;
  return undefined;
}

const productsAndServicesUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/client/products-and-services`;

const productsAndServicesItemUrl = (id: number) =>
  `${productsAndServicesUrl()}/${id}`;

export const productService = {
  async getProductServices(): Promise<ProductServiceItemMapped[]> {
    const { data } = await instance.get<
      { data: ProductServiceApi[] } | ProductServiceApi[]
    >(productsAndServicesUrl());
    const list = Array.isArray(data)
      ? data
      : Array.isArray((data as { data?: ProductServiceApi[] })?.data)
        ? (data as { data: ProductServiceApi[] }).data
        : [];
    return list.map(apiItemToProductServiceItem);
  },

  async getProductService(id: number): Promise<ProductServiceItemMapped> {
    const { data } = await instance.get<
      { data: ProductServiceApi } | ProductServiceApi
    >(productsAndServicesItemUrl(id));
    const api =
      typeof data === "object" && data !== null && "data" in data
        ? (data as { data: ProductServiceApi }).data
        : (data as ProductServiceApi);
    return apiItemToProductServiceItem(api);
  },

  async createProductService(
    payload: ProductServiceSettingsPayload
  ): Promise<unknown> {
    if (payload.imageFile?.file) {
      const formData = payloadToFormData(payload);
      const { data } = await instance.post(productsAndServicesUrl(), formData);
      return data;
    }
    const body = payloadToApiBody(payload);
    const { data } = await instance.post(productsAndServicesUrl(), body);
    return data;
  },

  async updateProductService(
    id: number,
    payload: ProductServiceSettingsPayload
  ): Promise<unknown> {
    if (payload.imageFile?.file || payload.removeImage) {
      const formData = payloadToFormData(payload);
      const { data } = await instance.put(
        productsAndServicesItemUrl(id),
        formData
      );
      return data;
    }
    const body = payloadToApiBody(payload);
    const { data } = await instance.put(
      productsAndServicesItemUrl(id),
      body
    );
    return data;
  },

  async deleteProductService(id: number): Promise<unknown> {
    const { data } = await instance.delete(productsAndServicesItemUrl(id));
    return data;
  },
};

const PRODUCTS_SERVICES_QUERY_KEY = ["settings", "products-services"];

export function useGetProductServices() {
  return useQuery({
    queryKey: PRODUCTS_SERVICES_QUERY_KEY,
    queryFn: () => productService.getProductServices(),
    enabled: !!getAuthTenant(),
  });
}

export function useGetProductService(id: number | null) {
  return useQuery({
    queryKey: [...PRODUCTS_SERVICES_QUERY_KEY, "show", id],
    queryFn: () => productService.getProductService(id!),
    enabled: !!getAuthTenant() && id != null,
  });
}

export function useCreateProductService(
  onSuccess?: () => void,
  onError?: (error: unknown) => void
) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: (payload: ProductServiceSettingsPayload) =>
      productService.createProductService(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_SERVICES_QUERY_KEY });
      const message =
        getResponseMessage(data) ?? formatMessage({ id: "changedSuccessfully" });
      toast.success(message);
      onSuccess?.();
    },
    onError: (err) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 422 || status === 409) {
        const msg = getBackendErrorMessage(err);
        if (msg) toast.error(msg);
      }
      onError?.(err);
    },
  });
}

export function useUpdateProductService(
  onSuccess?: () => void,
  onError?: (error: unknown) => void
) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: ProductServiceSettingsPayload;
    }) => productService.updateProductService(id, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_SERVICES_QUERY_KEY });
      const message =
        getResponseMessage(data) ?? formatMessage({ id: "changedSuccessfully" });
      toast.success(message);
      onSuccess?.();
    },
    onError: (err) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 422 || status === 409) {
        const msg = getBackendErrorMessage(err);
        if (msg) toast.error(msg);
      }
      onError?.(err);
    },
  });
}

export function useDeleteProductService(
  onSuccess?: () => void,
  onError?: (error: unknown) => void
) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: (id: number) => productService.deleteProductService(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_SERVICES_QUERY_KEY });
      const message =
        getResponseMessage(data) ?? formatMessage({ id: "changedSuccessfully" });
      toast.success(message);
      onSuccess?.();
    },
    onError: (err) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 422 || status === 409) {
        const msg = getBackendErrorMessage(err);
        if (msg) toast.error(msg);
      }
      onError?.(err);
    },
  });
}
