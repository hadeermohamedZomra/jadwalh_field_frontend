import instance from "@/lib/axios-instance";
import { setEnums } from "@/store/enums.slice";
import type { Timezone } from "./types";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getLangState } from "@/store/lang.slice";
import { getAuthTenant } from "@jadwalh-field/utils";
import { toast } from "react-toastify";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import type {
  productServiceFormData,
  ProductAttachment,
} from "@/modules/requests/components/types";
import { coalesceUnitPriceFromApi } from "@/utils/coalesce-unit-price";
import type {
  JobProductLineAttachment,
  JobProductLineItem,
} from "@/modules/jobs/types";
import type { ModuleType } from "./moduleType";
import { MODULE } from "./moduleType";

function pickNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function mapLineItemAttachments(raw: unknown): JobProductLineAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((a, i) => {
    const o = (a ?? {}) as Record<string, unknown>;
    const sizeVal = o.size;
    return {
      id: pickNum(o.id, i),
      name: String(o.name ?? ""),
      url: String(o.url ?? ""),
      size:
        typeof sizeVal === "string"
          ? sizeVal
          : sizeVal != null
            ? String(sizeVal)
            : undefined,
    };
  });
}

/** List/show row: optional flat `image_url` + `image_name` + `image_size` (line-item API). */
function attachmentsFromLineItemRow(
  raw: Record<string, unknown>,
  lineId: number,
  index: number,
): JobProductLineAttachment[] {
  const fromArr = mapLineItemAttachments(raw.attachments);
  if (fromArr.length > 0) return fromArr;
  const url = String(raw.image_url ?? "").trim();
  if (!url) return [];
  const sizeVal = raw.image_size;
  return [
    {
      id: lineId || index,
      name: String(raw.image_name ?? "").trim() || "Attachment",
      url,
      size:
        typeof sizeVal === "string"
          ? sizeVal
          : sizeVal != null
            ? String(sizeVal)
            : undefined,
    },
  ];
}

/** GET line-items `data[]`: `product_and_service_id`, string amounts, etc. */
function mapLineItemApiRowToJobProductLineItem(
  raw: Record<string, unknown>,
  index: number,
): JobProductLineItem {
  const id = pickNum(raw.id, index);
  const productId = pickNum(raw.product_and_service_id ?? raw.product_id, 0);
  return {
    id,
    productId,
    name: String(raw.name ?? ""),
    quantity: pickNum(raw.quantity, 0),
    unitCost: pickNum(raw.unit_cost, 0),
    markup: pickNum(raw.markup, 0),
    unitPrice: pickNum(raw.unit_price, 0),
    total: pickNum(raw.total, 0),
    description:
      typeof raw.description === "string" ? raw.description : undefined,
    attachments: attachmentsFromLineItemRow(raw, id, index),
    itemTypeKey:
      raw.item_type_key != null ? pickNum(raw.item_type_key) : undefined,
    itemTypeValue:
      typeof raw.item_type_value === "string" ? raw.item_type_value : undefined,
  };
}

function extractLineItemsDataArray(body: unknown): Record<string, unknown>[] {
  if (body == null) return [];
  if (Array.isArray(body)) return body as Record<string, unknown>[];
  if (typeof body === "object") {
    const o = body as Record<string, unknown>;
    if (Array.isArray(o.data)) return o.data as Record<string, unknown>[];
  }
  return [];
}

export type LineItemsPageMeta = {
  current_page: number;
  last_page: number;
  limit: number;
  total: number;
};

function parseLineItemsPaginatedBody(body: unknown): {
  items: JobProductLineItem[];
  meta: LineItemsPageMeta;
} {
  const rows = extractLineItemsDataArray(body);
  const items = rows.map((row, i) => mapLineItemApiRowToJobProductLineItem(row, i));

  if (body && typeof body === "object" && !Array.isArray(body)) {
    const o = body as Record<string, unknown>;
    const metaObj = o.meta;
    if (metaObj && typeof metaObj === "object") {
      const m = metaObj as Record<string, unknown>;
      return {
        items,
        meta: {
          current_page: Number(m.current_page) || 1,
          last_page: Math.max(1, Number(m.last_page) || 1),
          limit: Number(m.limit) || Math.max(rows.length, 1) || 15,
          total: Number(m.total) || items.length,
        },
      };
    }
    if (o.current_page != null || o.last_page != null) {
      return {
        items,
        meta: {
          current_page: Number(o.current_page) || 1,
          last_page: Math.max(1, Number(o.last_page) || 1),
          limit: Number(o.limit) || 15,
          total: Number(o.total) || items.length,
        },
      };
    }
  }

  const per = Math.max(items.length, 1);
  return {
    items,
    meta: {
      current_page: 1,
      last_page: 1,
      limit: per,
      total: items.length,
    },
  };
}

/** Prefer `{ data: line }` when present; otherwise treat body as the line object. */
function unwrapLineItemShowBody(body: unknown): Record<string, unknown> {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    return {};
  }
  const o = body as Record<string, unknown>;
  const inner = o.data;
  if (inner != null && typeof inner === "object" && !Array.isArray(inner)) {
    return inner as Record<string, unknown>;
  }
  return o;
}

/** First image from `image` object, `attachments[]`, or flat `image_url` / `image_name` / `image_size`. */
function lineShowImageFromPayload(
  o: Record<string, unknown>,
): ProductAttachment | undefined {
  const single = o.image;
  if (single && typeof single === "object" && !Array.isArray(single)) {
    const im = single as Record<string, unknown>;
    const url = String(im.url ?? "").trim();
    if (url) {
      const sz = im.size;
      return {
        url,
        name: String(im.name ?? ""),
        size:
          typeof sz === "string" || typeof sz === "number" ? sz : undefined,
        file: im.file as File | undefined,
      };
    }
  }
  const list = o.attachments;
  if (Array.isArray(list) && list.length > 0) {
    const first = list[0];
    if (first && typeof first === "object") {
      const a = first as Record<string, unknown>;
      const url = String(a.url ?? "").trim();
      if (url) {
        const sz = a.size;
        return {
          url,
          name: String(a.name ?? ""),
          size:
            typeof sz === "string" || typeof sz === "number" ? sz : undefined,
          file: a.file instanceof File ? a.file : undefined,
        };
      }
    }
  }
  const flatUrl = String(o.image_url ?? "").trim();
  if (flatUrl) {
    const sz = o.image_size;
    return {
      url: flatUrl,
      name: String(o.image_name ?? "").trim() || "Attachment",
      size:
        typeof sz === "string" || typeof sz === "number" ? sz : undefined,
    };
  }
  return undefined;
}

/**
 * Map line-item GET-by-id JSON into `productServiceFormData`.
 * Backend uses `name`, `unit_price`, `attachments`; outbound line-item FormData uses the same
 * snake_case (`unit_price`, `unit_cost`, `markup`). Internal type still exposes `unit_Price` for legacy reads.
 */
function normalizeLineItemShowPayload(
  raw: unknown,
  module: ModuleType,
  moduleId: string,
): productServiceFormData {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const catalogId =
    pickNum(o.product_id, 0) || pickNum(o.product_and_service_id, 0);

  const titleRaw = o.title ?? o.name;
  const title =
    typeof titleRaw === "string" ? titleRaw : String(titleRaw ?? "");

  const description =
    typeof o.description === "string"
      ? o.description
      : String(o.description ?? "");

  const quantity = pickNum(o.quantity, 0);
  const unit_Price = coalesceUnitPriceFromApi(
    o.unit_Price ?? o.unit_price ?? o.unitPrice,
  );

  const unitCostSrc = o.unit_cost ?? o.unitCost;
  const unit_cost =
    unitCostSrc != null && unitCostSrc !== ""
      ? pickNum(unitCostSrc, 0)
      : undefined;

  const markupSrc = o.markup ?? o.mark_up;
  const markup =
    markupSrc != null && markupSrc !== "" ? pickNum(markupSrc, 0) : undefined;

  const image = lineShowImageFromPayload(o);

  const mod = o.module;
  const mid = o.module_id;
  const isOptional =
    o.is_optional === true || o.is_optional === 1 || o.is_optional === "1";
  const isSelected =
    o.is_selected === true || o.is_selected === 1 || o.is_selected === "1";

  return {
    title,
    description,
    quantity,
    unit_Price,
    unit_cost,
    markup,
    image,
    module:
      mod === "client" ||
      mod === "service_request" ||
      mod === "job" ||
      mod === MODULE.QUOTE
        ? (mod as ModuleType)
        : module,
    module_id: typeof mid === "string" && mid ? mid : moduleId,
    remove_image:
      typeof o.remove_image === "boolean" ? o.remove_image : undefined,
    product_id: catalogId,
    product_and_service_id: pickNum(o.product_and_service_id, 0) || undefined,
    ...(isOptional
      ? { is_optional: true, is_selected: isSelected }
      : { is_selected: true }),
  };
}

function getAuthApiBase(): string {
  const base = import.meta.env.VITE_API_URL ?? "";
  return base.replace(/\/$/, "");
}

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
  `${getAuthApiBase()}/${getAuthTenant()}/member/line-items`;

function buildLineItemsQueryString(
  module: ModuleType,
  moduleId: string,
  extraParams?: Record<string, string>,
) {
  const params = new URLSearchParams({
    module,
    module_id: moduleId,
    ...extraParams,
  });
  return params.toString();
}

function lineItemsListUrl(
  module: ModuleType,
  moduleId: string,
  extraParams?: Record<string, string>,
): string {
  return `${productsAndServicesUrl()}?${buildLineItemsQueryString(
    module,
    moduleId,
    extraParams,
  )}`;
}

/** Strip parent-link leftovers only — keep `is_private` / `item_type` for custom lines without `product_id`. */
const LINE_ITEM_CREATE_STRIPPED_KEYS = new Set([
  "job_id",
  "service_request_id",
]);

function sanitizeLineItemCreatePayload(
  payload: productServiceFormData | FormData,
): productServiceFormData | FormData {
  if (payload instanceof FormData) {
    const sanitized = new FormData();
    for (const [key, value] of payload.entries()) {
      if (!LINE_ITEM_CREATE_STRIPPED_KEYS.has(key)) {
        sanitized.append(key, value);
      }
    }
    return sanitized;
  }
  const rest = { ...payload } as Record<string, unknown>;
  for (const key of LINE_ITEM_CREATE_STRIPPED_KEYS) {
    delete rest[key];
  }
  return rest as unknown as productServiceFormData;
}

export const globalService = {
  async getTimezones(): Promise<Timezone[]> {
    const url = `${getAuthApiBase()}/system/member/timezones`;
    const { data } = await instance.get<Timezone[] | { data: Timezone[] }>(url);
    return Array.isArray(data) ? data : (data?.data ?? []);
  },

  /** GET {{url}}/system/member/enums */
  getEnums: async () => {
    const url = `${getAuthApiBase()}/system/member/enums`;
    const { data } = await instance.get<{ data: { enums: any } }>(url);
    return data.data;
  },

  getProductsAndServices: async (module: ModuleType, moduleId: string) => {
    const url = lineItemsListUrl(module, moduleId);
    const { data: body } = await instance.get<unknown>(url);
    const rows = extractLineItemsDataArray(body);
    return rows.map((row, i) => mapLineItemApiRowToJobProductLineItem(row, i));
  },

  getProductsAndServicesPage: async (
    module: ModuleType,
    moduleId: string,
    page: number,
    perPage: number,
  ) => {
    const url = lineItemsListUrl(module, moduleId, {
      page: String(page),
      limit: String(perPage),
    });
    const { data: body } = await instance.get<unknown>(url);
    return parseLineItemsPaginatedBody(body);
  },

  showProductsAndService: async (
    id: number,
    module: ModuleType,
    moduleId: string,
  ) => {
    const url = `${productsAndServicesUrl()}/${id}`;
    const { data } = await instance.get<unknown>(url);
    const inner = unwrapLineItemShowBody(data);
    return normalizeLineItemShowPayload(inner, module, moduleId);
  },

  async deleteProductService(
    id: number,
    _module: ModuleType,
    _moduleId: string,
  ): Promise<unknown> {
    const url = `${productsAndServicesUrl()}/${id}`;
    const { data } = await instance.delete(url);
    return data;
  },

  async createProductService(
    payload: productServiceFormData | FormData,
  ): Promise<unknown> {
    const { data } = await instance.post(
      productsAndServicesUrl(),
      sanitizeLineItemCreatePayload(payload),
    );
    return data;
  },

  updateProductService: async (id: number, payload: productServiceFormData) => {
    const url = `${productsAndServicesUrl()}/${id}`;
    const { data } = await instance.put<{ data: productServiceFormData }>(
      url,
      payload,
    );
    return data.data;
  },
};

export function useShowProductsAndService(
  id: number,
  module: ModuleType,
  moduleId: string,
) {
  return useQuery({
    queryKey: ["productAndService", "view", module, moduleId, id],
    queryFn: () => globalService.showProductsAndService(id, module, moduleId),
    enabled: !!getAuthTenant() && !!module && !!moduleId && !!id,
  });
}
export function useGetProductsAndServices(
  module: ModuleType,
  moduleId: string,
) {
  return useQuery({
    queryKey: ["productAndService", module, moduleId],
    queryFn: () => globalService.getProductsAndServices(module, moduleId),
    enabled: !!getAuthTenant() && !!module && !!moduleId,
  });
}

const DEFAULT_LINE_ITEMS_PER_PAGE = 10;

/** Infinite scroll: GET line-items with `page` / `per_page` (Laravel-style). Falls back to one page if API omits meta. */
export function useInfiniteGetProductsAndServices(
  module: ModuleType,
  moduleId: string,
  options?: { perPage?: number; enabled?: boolean },
) {
  const perPage = options?.perPage ?? DEFAULT_LINE_ITEMS_PER_PAGE;
  const enabled = options?.enabled !== false;
  return useInfiniteQuery({
    queryKey: ["productAndService", "infinite", module, moduleId, perPage],
    queryFn: ({ pageParam }) =>
      globalService.getProductsAndServicesPage(
        module,
        moduleId,
        pageParam as number,
        perPage,
      ),
    initialPageParam: 1,
    enabled: !!getAuthTenant() && !!module && !!moduleId && enabled,
    getNextPageParam: (lastPage) => {
      const m = lastPage.meta;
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

export function useUpdateProductService(
  onSuccess?: () => void,
  onError?: (error: unknown) => void,
  options?: { invalidateQuoteId?: number },
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation<
    unknown,
    Error,
    { productId: number; payload: productServiceFormData }
  >({
    mutationFn: ({
      productId,
      payload,
    }: {
      productId: number;
      payload: productServiceFormData;
    }) =>
      globalService.updateProductService(
        productId,
        payload as unknown as productServiceFormData,
      ),

    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["productAndService"] });
      if (options?.invalidateQuoteId != null) {
        void queryClient.invalidateQueries({
          queryKey: ["quotes", "view", options.invalidateQuoteId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["quotes", "show", options.invalidateQuoteId],
        });
      }
      const message =
        getResponseMessage(data) ??
        formatMessage({ id: "changedSuccessfully" });
      toast.success(message);
      onSuccess?.();
    },
    onError: (err) => {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 422 || status === 409) {
        if (!onError) {
          const msg = getBackendErrorMessage(err);
          if (msg) toast.error(msg);
        }
      }
      onError?.(err);
    },
  });
}

export function useDeleteProductService(
  module: ModuleType,
  moduleId: string,
  onSuccess?: () => void,
  onError?: (error: unknown) => void,
  options?: { invalidateQuoteId?: number },
) {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, number>({
    mutationFn: (id: number) =>
      globalService.deleteProductService(id, module, moduleId),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["productAndService"] });
      if (options?.invalidateQuoteId != null) {
        void queryClient.invalidateQueries({
          queryKey: ["quotes", "view", options.invalidateQuoteId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["quotes", "show", options.invalidateQuoteId],
        });
      }
      onSuccess?.();
    },
    onError: (err) => {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 422 || status === 409) {
        const msg = getBackendErrorMessage(err);
        if (msg) toast.error(msg);
      }
      onError?.(err);
    },
  });
}

export const useGetEnums = () => {
  const dispatch = useDispatch();
  const { lang } = useSelector(getLangState);

  const { data: enumsData } = useQuery({
    queryKey: ["enums", lang],
    queryFn: () => globalService.getEnums(),
  });

  useEffect(() => {
    if (!enumsData) return;

    const updatedData: Record<
      string,
      Array<{ label: string; value: string }>
    > = {};
    for (const key in enumsData) {
      if (Object.hasOwnProperty.call(enumsData, key)) {
        updatedData[key] = Object.entries(
          enumsData[key as keyof typeof enumsData],
        ).map(([label, value]) => ({
          label,
          value: String(value),
        }));
      }
    }

    dispatch(setEnums(updatedData));
  }, [dispatch, enumsData]);

  return enumsData;
};

export const useGetTimezone = () => {
  return useQuery({
    queryKey: ["timezone"],
    queryFn: () => globalService.getTimezones(),
  });
};

export function useCreateProductService(
  onSuccess?: () => void,
  onError?: (error: unknown) => void,
  options?: { invalidateQuoteId?: number },
) {
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();

  return useMutation<unknown, Error, productServiceFormData>({
    mutationFn: (payload: productServiceFormData) =>
      globalService.createProductService(
        payload as unknown as productServiceFormData,
      ),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["productAndService"] });
      if (options?.invalidateQuoteId != null) {
        void queryClient.invalidateQueries({
          queryKey: ["quotes", "view", options.invalidateQuoteId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["quotes", "show", options.invalidateQuoteId],
        });
      }
      const message =
        getResponseMessage(data) ??
        formatMessage({ id: "changedSuccessfully" });
      toast.success(message);
      onSuccess?.();
    },
    onError: (err) => {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 422 || status === 409) {
        if (!onError) {
          const msg = getBackendErrorMessage(err);
          if (msg) toast.error(msg);
        }
      }
      onError?.(err);
    },
  });
}
