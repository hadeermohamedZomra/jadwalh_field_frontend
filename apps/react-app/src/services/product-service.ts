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

export interface ProductServicesCatalogQueryParams {
  search?: string;
}

export interface ProductServicesSettingsQueryParams
  extends ProductServicesCatalogQueryParams {
  /** Laravel paginator page size (preferred). */
  per_page?: number;
  limit?: number;
  page?: number;
}

/** Normalized pagination meta from Laravel `{ data, meta, links }` responses. */
export type ProductServicesListMeta = {
  current_page: number;
  last_page: number;
  /** Page size — sourced from API `meta.per_page` when present. */
  per_page: number;
  total: number;
};

export interface ProductServicesSettingsListResult {
  items: ProductServiceItemMapped[];
  meta: ProductServicesListMeta;
}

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

function hasProvidedNumericValue(value: unknown): boolean {
  return value != null && !(typeof value === "string" && value.trim() === "");
}

/** Merge slim list rows (or full rows) into shape expected by apiItemToProductServiceItem. */
function listRowToProductServiceApi(row: ProductServiceListRowApi): ProductServiceApi {
  const r = row as ProductServiceListRowApi & Partial<ProductServiceApi>;
  const listUnitPrice = coalesceUnitPriceFromApi(r.unit_price ?? r.unitPrice);
  const rawCost = r.cost;
  const rawMarkup = r.markup ?? r.mark_up;
  const hasExplicitCost = hasProvidedNumericValue(rawCost);
  const hasExplicitMarkup = hasProvidedNumericValue(rawMarkup);
  return {
    ...PRODUCT_LIST_DEFAULTS,
    ...r,
    id: r.id,
    name:
      typeof r.name === "string" && r.name.trim()
        ? r.name.trim()
        : typeof (r as { title?: unknown }).title === "string"
          ? (r as { title: string }).title.trim()
          : "",
    description: r.description ?? PRODUCT_LIST_DEFAULTS.description,
    cost: hasExplicitCost ? Number(rawCost) || 0 : PRODUCT_LIST_DEFAULTS.cost,
    mark_up: r.mark_up ?? null,
    markup: hasExplicitMarkup
      ? Number(rawMarkup) || 0
      : PRODUCT_LIST_DEFAULTS.markup,
    hasExplicitCost,
    hasExplicitMarkup,
    unit_price: listUnitPrice,
    is_exempt_from_tax: Boolean(r.is_exempt_from_tax),
    is_online_booking_enabled: Boolean(r.is_online_booking_enabled),
    booking_type:
      Number(r.booking_type_key ?? r.booking_type) ||
      PRODUCT_LIST_DEFAULTS.booking_type,
    allow_quantity_selection: Boolean(r.allow_quantity_selection),
    min_quantity: Math.max(
      1,
      Math.round(Number(r.min_quantity) || PRODUCT_LIST_DEFAULTS.min_quantity),
    ),
    max_quantity: Math.max(
      1,
      Math.round(Number(r.max_quantity) || PRODUCT_LIST_DEFAULTS.max_quantity),
    ),
    item_type: r.item_type ?? r.item_type_key ?? r.type_key,
    item_type_key: r.item_type_key ?? r.item_type ?? r.type_key,
    item_type_value: r.item_type_value ?? r.type_value ?? null,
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

function looksLikeProductServiceRecord(value: unknown): value is ProductServiceListRowApi {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return (
    Number.isFinite(Number(row.id)) &&
    (typeof row.name === "string" || typeof row.title === "string")
  );
}

function extractProductServiceRecordFromResponse(data: unknown): ProductServiceListRowApi | null {
  if (looksLikeProductServiceRecord(data)) return data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const root = data as Record<string, unknown>;
  const directCandidates = [
    root.data,
    root.product_service,
    root.productService,
    root.item,
  ];
  for (const candidate of directCandidates) {
    if (looksLikeProductServiceRecord(candidate)) return candidate;
    if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
      const nested = candidate as Record<string, unknown>;
      if (looksLikeProductServiceRecord(nested.data)) return nested.data;
      if (looksLikeProductServiceRecord(nested.product_service)) {
        return nested.product_service;
      }
      if (looksLikeProductServiceRecord(nested.productService)) {
        return nested.productService;
      }
      if (looksLikeProductServiceRecord(nested.item)) return nested.item;
    }
  }
  return null;
}

export function getProductServiceItemFromMutationResponse(
  data: unknown,
): ProductServiceItemMapped | null {
  const record = extractProductServiceRecordFromResponse(data);
  if (!record) return null;
  return apiItemToProductServiceItem(listRowToProductServiceApi(record));
}

/** Settings grid: GET .../member/products-and-services — `{ data, meta, links }`. */
function defaultProductServicesListMeta(perPage = 5): ProductServicesListMeta {
  return {
    current_page: 1,
    last_page: 1,
    per_page: perPage,
    total: 0,
  };
}

function parseProductServicesListMeta(
  source: Record<string, unknown>,
  rowsLength: number,
  requestPerPage: number,
): ProductServicesListMeta {
  const perPage =
    Number(source.per_page ?? source.limit) || requestPerPage;
  const totalRaw = Number(source.total);
  const total = Number.isFinite(totalRaw) ? totalRaw : rowsLength;
  const currentPage = Number(source.current_page) || 1;
  const lastPageRaw = Number(source.last_page);
  const lastPage =
    Number.isFinite(lastPageRaw) && lastPageRaw > 0
      ? lastPageRaw
      : Math.max(1, Math.ceil(total / perPage));

  return {
    current_page: currentPage,
    last_page: lastPage,
    per_page: perPage,
    total,
  };
}

function parseProductServicesSettingsListPayload(
  body: unknown,
  requestPerPage = 5,
): { rows: ProductServiceApi[]; meta: ProductServicesListMeta } {
  if (body == null) {
    return { rows: [], meta: defaultProductServicesListMeta(requestPerPage) };
  }

  if (Array.isArray(body)) {
    const rows = body as ProductServiceApi[];
    return {
      rows,
      meta: parseProductServicesListMeta(
        {
          current_page: 1,
          last_page: Math.max(1, Math.ceil(rows.length / requestPerPage)),
          per_page: requestPerPage,
          total: rows.length,
        },
        rows.length,
        requestPerPage,
      ),
    };
  }

  if (typeof body !== "object") {
    return { rows: [], meta: defaultProductServicesListMeta(requestPerPage) };
  }

  const root = body as Record<string, unknown>;

  if (Array.isArray(root.data)) {
    const rows = root.data as ProductServiceApi[];
    if (root.meta && typeof root.meta === "object") {
      return {
        rows,
        meta: parseProductServicesListMeta(
          root.meta as Record<string, unknown>,
          rows.length,
          requestPerPage,
        ),
      };
    }
    if (typeof root.current_page === "number") {
      return {
        rows,
        meta: parseProductServicesListMeta(root, rows.length, requestPerPage),
      };
    }
    return {
      rows,
      meta: parseProductServicesListMeta(
        {
          current_page: 1,
          last_page: Math.max(1, Math.ceil(rows.length / requestPerPage)),
          per_page: requestPerPage,
          total: rows.length,
        },
        rows.length,
        requestPerPage,
      ),
    };
  }

  const inner = root.data;
  if (inner && typeof inner === "object" && !Array.isArray(inner)) {
    const nested = inner as Record<string, unknown>;
    if (Array.isArray(nested.data)) {
      const rows = nested.data as ProductServiceApi[];
      const metaSource =
        nested.meta && typeof nested.meta === "object"
          ? (nested.meta as Record<string, unknown>)
          : nested;
      return {
        rows,
        meta: parseProductServicesListMeta(
          metaSource,
          rows.length,
          requestPerPage,
        ),
      };
    }
  }

  return { rows: [], meta: defaultProductServicesListMeta(requestPerPage) };
}

export interface ProductsAndServicesSettings {
  show_costs: boolean;
}

/** Response body is `{ data: { show_costs: boolean } }`. */
function parseProductsAndServicesSettingsInner(
  inner: unknown,
  defaultWhenMissing: boolean
): ProductsAndServicesSettings {
  if (
    inner !== null &&
    typeof inner === "object" &&
    !Array.isArray(inner) &&
    typeof (inner as ProductsAndServicesSettings).show_costs === "boolean"
  ) {
    return { show_costs: (inner as ProductsAndServicesSettings).show_costs };
  }
  return { show_costs: defaultWhenMissing };
}

export const productService = {
  /** Settings products & services grid — GET base URL (no `/list`). */
  async getProductServices(
    params?: ProductServicesSettingsQueryParams,
  ): Promise<ProductServicesSettingsListResult> {
    const requestPerPage = params?.per_page ?? params?.limit ?? 5;
    const { data } = await instance.get<unknown>(productsAndServicesUrl(), {
      params,
    });
    const { rows, meta } = parseProductServicesSettingsListPayload(
      data,
      requestPerPage,
    );
    return {
      items: rows.map(apiItemToProductServiceItem),
      meta,
    };
  },

  /** Add-request catalog — GET .../products-and-services/list (`products_and_services` or `data` array). */
  async getProductServicesCatalog(
    params?: ProductServicesCatalogQueryParams,
  ): Promise<ProductServiceItemMapped[]> {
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
    const { data } = await instance.get<{ data: unknown }>(
      productsAndServicesSettingsUrl()
    );
    return parseProductsAndServicesSettingsInner(data?.data, true);
  },

  async updateProductsAndServicesSettings(
    payload: Partial<ProductsAndServicesSettings>
  ): Promise<unknown> {
    const { data } = await instance.put(
      productsAndServicesSettingsUrl(),
      payload
    );
    return data;
  },
};

const PRODUCTS_SERVICES_QUERY_KEY = ["settings", "products-services"];
const PRODUCTS_SERVICES_SETTINGS_QUERY_KEY = [
  "settings",
  "products-services-settings",
];

export function useGetProductServices(
  params?: ProductServicesCatalogQueryParams,
  options?: { enabled?: boolean },
) {
  const enabledByCaller = options?.enabled ?? true;
  return useQuery({
    queryKey: [...PRODUCTS_SERVICES_QUERY_KEY, params, "catalog"],
    queryFn: () => productService.getProductServicesCatalog(params),
    enabled: enabledByCaller && !!getAuthTenant(),
  });
}

export function useGetProductServicesSettings(
  params?: ProductServicesSettingsQueryParams,
  options?: { enabled?: boolean },
) {
  const enabledByCaller = options?.enabled ?? true;
  return useQuery({
    queryKey: [...PRODUCTS_SERVICES_QUERY_KEY, params, "settings"],
    queryFn: () => productService.getProductServices(params),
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
  onSuccess?: (data: unknown) => void,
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
      onSuccess?.(data);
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
  onSuccess?: (data: unknown) => void,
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
      onSuccess?.(data);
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
    mutationFn: (payload: Partial<ProductsAndServicesSettings>) =>
      productService.updateProductsAndServicesSettings(payload),
    onSuccess: (data, variables: Partial<ProductsAndServicesSettings>) => {
      const inner =
        data &&
        typeof data === "object" &&
        "data" in data &&
        !Array.isArray((data as { data: unknown }).data)
          ? (data as { data: unknown }).data
          : undefined;
      const fromApi = parseProductsAndServicesSettingsInner(inner, true);
      queryClient.setQueryData(PRODUCTS_SERVICES_SETTINGS_QUERY_KEY, {
        show_costs:
          variables.show_costs !== undefined
            ? variables.show_costs
            : fromApi.show_costs,
      });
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
