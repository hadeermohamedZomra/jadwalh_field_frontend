import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { getAuthTenant } from "@jadwalh-field/utils";
import instance, { getApiBase } from "../lib/axios-instance";
import type {
  ProductServiceApi,
  ProductServiceListRowApi,
} from "./types";
import type { ProductServiceSettingsPayload } from "@/modules/settings/components/productsServices/types";
import {
  payloadToApiBody,
  payloadToFormData,
  apiItemToProductServiceItem,
  type ProductServiceItemMapped,
} from "@/modules/settings/components/productsServices/mappers";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { coalesceUnitPriceFromApi } from "@/utils/coalesce-unit-price";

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
  `${getApiBase()}/${getAuthTenant()}/member/products-and-services`;

/** List/catalog GET (add-request modal, settings grid). */
const productsAndServicesListUrl = () => `${productsAndServicesUrl()}/list`;

const productsAndServicesItemUrl = (id: number) =>
  `${productsAndServicesUrl()}/${id}`;

/** Settings section below product list: GET/PATCH .../member/settings/products-and-services */
const productsAndServicesSettingsUrl = () =>
  `${getApiBase()}/${getAuthTenant()}/member/settings/products-and-services`;

const PRODUCT_LIST_DEFAULTS: Omit<ProductServiceApi, "id" | "name"> = {
  description: "",
  cost: 0,
  markup: 0,
  unit_price: 0,
  is_exempt_from_tax: false,
  is_online_booking_enabled: false,
  booking_type: 1,
  allow_quantity_selection: false,
  min_quantity: 1,
  max_quantity: 1,
};

/** Merge slim list rows (or full rows) into shape expected by apiItemToProductServiceItem. */
function listRowToProductServiceApi(row: ProductServiceListRowApi): ProductServiceApi {
  const r = row as ProductServiceListRowApi & Partial<ProductServiceApi>;
  const listUnitPrice = coalesceUnitPriceFromApi(r.unit_price ?? r.unitPrice);
  return {
    ...PRODUCT_LIST_DEFAULTS,
    ...r,
    id: r.id,
    name: r.name,
    description: r.description ?? PRODUCT_LIST_DEFAULTS.description,
    cost: Number(r.cost) || 0,
    markup: Number(r.markup) || 0,
    unit_price: listUnitPrice,
    is_exempt_from_tax: Boolean(r.is_exempt_from_tax),
    is_online_booking_enabled: Boolean(r.is_online_booking_enabled),
    booking_type: Number(r.booking_type) || PRODUCT_LIST_DEFAULTS.booking_type,
    allow_quantity_selection: Boolean(r.allow_quantity_selection),
    min_quantity: Math.max(
      1,
      Math.round(Number(r.min_quantity) || PRODUCT_LIST_DEFAULTS.min_quantity),
    ),
    max_quantity: Math.max(
      1,
      Math.round(Number(r.max_quantity) || PRODUCT_LIST_DEFAULTS.max_quantity),
    ),
    image_url: r.image_url ?? null,
  };
}

function parseProductServicesListPayload(data: unknown): ProductServiceApi[] {
  if (data == null) return [];
  if (Array.isArray(data)) {
    return (data as ProductServiceListRowApi[]).map(listRowToProductServiceApi);
  }
  if (typeof data !== "object") return [];
  const o = data as Record<string, unknown>;
  if (Array.isArray(o.products_and_services)) {
    return (o.products_and_services as ProductServiceListRowApi[]).map(
      listRowToProductServiceApi,
    );
  }
  if (Array.isArray(o.data)) {
    return (o.data as ProductServiceListRowApi[]).map(listRowToProductServiceApi);
  }
  return [];
}

/** Settings grid: GET .../member/products-and-services (no /list) — `data` array or top-level array. */
function parseProductServicesLegacyListPayload(data: unknown): ProductServiceApi[] {
  if (data == null) return [];
  if (Array.isArray(data)) {
    return data as ProductServiceApi[];
  }
  if (typeof data !== "object") return [];
  const inner = (data as { data?: ProductServiceApi[] }).data;
  return Array.isArray(inner) ? inner : [];
}

export interface ProductsAndServicesSettings {
  show_costs: boolean;
}

export const productService = {
  /** Settings products & services grid — GET base URL (no `/list`). */
  async getProductServices(params?: {
    search?: string;
  }): Promise<ProductServiceItemMapped[]> {
    const { data } = await instance.get<unknown>(productsAndServicesUrl(), {
      params,
    });
    const list = parseProductServicesLegacyListPayload(data);
    return list.map(apiItemToProductServiceItem);
  },

  /** Add-request catalog — GET .../products-and-services/list (`products_and_services` or `data` array). */
  async getProductServicesCatalog(params?: {
    search?: string;
  }): Promise<ProductServiceItemMapped[]> {
    const { data } = await instance.get<unknown>(
      productsAndServicesListUrl(),
      { params },
    );
    const list = parseProductServicesListPayload(data);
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
    if (payload.imageFile?.file || payload.remove_image) {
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

  async getProductsAndServicesSettings(): Promise<ProductsAndServicesSettings> {
    const { data } = await instance.get<{
      data: ProductsAndServicesSettings;
    }>(productsAndServicesSettingsUrl());
    return data.data;
  },

  async updateProductsAndServicesSettings(
    payload: ProductsAndServicesSettings
  ): Promise<{ data: ProductsAndServicesSettings }> {
    const { data } = await instance.patch<{
      data: ProductsAndServicesSettings;
    }>(productsAndServicesSettingsUrl(), { data: payload });
    return data;
  },
};

const PRODUCTS_SERVICES_QUERY_KEY = ["settings", "products-services"];
const PRODUCTS_SERVICES_SETTINGS_QUERY_KEY = [
  "settings",
  "products-services-settings",
];

export function useGetProductServices(
  params?: { search?: string },
  options?: { enabled?: boolean; useCatalogEndpoint?: boolean },
) {
  const enabledByCaller = options?.enabled ?? true;
  const useCatalog = options?.useCatalogEndpoint === true;
  return useQuery({
    queryKey: [...PRODUCTS_SERVICES_QUERY_KEY, params, useCatalog ? "catalog" : "settings"],
    queryFn: () =>
      useCatalog
        ? productService.getProductServicesCatalog(params)
        : productService.getProductServices(params),
    enabled: enabledByCaller && !!getAuthTenant(),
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

export function useGetProductsAndServicesSettings() {
  return useQuery({
    queryKey: PRODUCTS_SERVICES_SETTINGS_QUERY_KEY,
    queryFn: () => productService.getProductsAndServicesSettings(),
    enabled: !!getAuthTenant(),
  });
}

export function useUpdateProductsAndServicesSettings(
  onSuccess?: () => void,
  onError?: (error: unknown) => void
) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();

  return useMutation({
    mutationFn: (payload: ProductsAndServicesSettings) =>
      productService.updateProductsAndServicesSettings(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(
        PRODUCTS_SERVICES_SETTINGS_QUERY_KEY,
        data?.data ?? data
      );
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
