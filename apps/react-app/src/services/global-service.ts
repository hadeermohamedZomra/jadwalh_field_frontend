import instance from "@/lib/axios-instance";
import { setEnums } from "@/store/enums.slice";
import type { Timezone } from "./types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getLangState } from "@/store/lang.slice";
import { getAuthTenant } from "@jadwalh-field/utils";
import { toast } from "react-toastify";
import { getBackendErrorMessage } from "@/utils/form-errors";
import { useIntl } from "react-intl";
import type { productServiceFormData } from "@/modules/requests/components/types";
import type {
  JobProductLineAttachment,
  JobProductLineItem,
} from "@/modules/jobs/types";

function pickNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function mapLineItemAttachments(raw: unknown): JobProductLineAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((a, i) => {
    const o = (a ?? {}) as Record<string, unknown>;
    return {
      id: pickNum(o.id, i),
      name: String(o.name ?? ""),
      url: String(o.url ?? ""),
      size: typeof o.size === "string" ? o.size : undefined,
    };
  });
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
    attachments: mapLineItemAttachments(raw.attachments),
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

  getProductsAndServices: async (
    module: "client" | "service_request" | "job",
    moduleId: string,
  ) => {
    const url = `${productsAndServicesUrl()}?module=${module}&module_id=${moduleId}`;
    const { data: body } = await instance.get<unknown>(url);
    const rows = extractLineItemsDataArray(body);
    return rows.map((row, i) => mapLineItemApiRowToJobProductLineItem(row, i));
  },

  showProductsAndService: async (
    id: number,
    module: "client" | "service_request" | "job",
    moduleId: string,
  ) => {
    const url = `${productsAndServicesUrl()}/${id}?module=${module}&module_id=${moduleId}`;
    const { data } = await instance.get<{ data: productServiceFormData }>(url);
    return data.data;
  },

  async deleteProductService(id: number): Promise<unknown> {
    const url = `${productsAndServicesUrl()}/${id}`;
    const { data } = await instance.delete(url);
    return data;
  },

  async createProductService(
    payload: productServiceFormData,
  ): Promise<unknown> {
    const { data } = await instance.post(productsAndServicesUrl(), payload);
    return data;
  },

  updateProductService: async (payload: productServiceFormData) => {
    const url = `${productsAndServicesUrl()}`;
    const { data } = await instance.put<{ data: productServiceFormData }>(
      url,
      payload,
    );
    return data.data;
  },
};

export function useShowProductsAndService(
  id: number,
  module: "client" | "service_request" | "job",
  moduleId: string,
) {
  return useQuery({
    queryKey: ["productAndService", "view", module, moduleId, id],
    queryFn: () => globalService.showProductsAndService(id, module, moduleId),
    enabled: !!getAuthTenant() && !!module && !!moduleId && !!id,
  });
}
export function useGetProductsAndServices(
  module: "client" | "service_request" | "job",
  moduleId: string,
) {
  return useQuery({
    queryKey: ["productAndService", module, moduleId],
    queryFn: () => globalService.getProductsAndServices(module, moduleId),
    enabled: !!getAuthTenant() && !!moduleId,
  });
}

export function useUpdateProductService(
  onSuccess?: () => void,
  onError?: (error: unknown) => void,
) {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, productServiceFormData>({
    mutationFn: (payload: productServiceFormData) =>
      globalService.updateProductService(
        payload as unknown as productServiceFormData,
      ),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["productAndService"] });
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
        const msg = getBackendErrorMessage(err);
        if (msg) toast.error(msg);
      }
      onError?.(err);
    },
  });
}

export function useDeleteProductService(
  onSuccess?: () => void,
  onError?: (error: unknown) => void,
) {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, number>({
    mutationFn: (id: number) => globalService.deleteProductService(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["productAndService"] });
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
        const msg = getBackendErrorMessage(err);
        if (msg) toast.error(msg);
      }
      onError?.(err);
    },
  });
}
