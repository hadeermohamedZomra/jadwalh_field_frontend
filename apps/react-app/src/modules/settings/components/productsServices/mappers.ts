import type {
  ProductServiceCreateRequest,
  ProductServiceApi,
  ProductServiceImageApi,
} from "@/services/types";
import type { ProductServiceSettingsPayload, ProductServiceSettingsFormValues } from "./types";
import type { ItemType, ItemTypeApiValue, BookingType } from "./types";
import { store } from "@/store/store";
import { coalesceUnitPriceFromApi } from "@/utils/coalesce-unit-price";

type ItemTypeEnumEntry = { label: string; value: string };

/** Read item_type_enum from system enums (Redux). Fallback when not loaded. */
function getItemTypeEnum(): ItemTypeEnumEntry[] {
  return store.getState().enumsData?.enums?.item_type_enum ?? [];
}

type DurationEnumEntry = { label: string; value: string };

/** Read service_duration_enum from system enums (Redux). Fallback when not loaded. */
function getServiceDurationEnum(): DurationEnumEntry[] {
  return store.getState().enumsData?.enums?.service_duration_enum ?? [];
}

/** Fallback duration map when service_duration_enum is not loaded. */
const FALLBACK_DURATION_TO_MINUTES: Record<string, number> = {
  "15m": 15, "30m": 30, "45m": 45, "1h": 60, "1h 30m": 90, "2h": 120,
  "2h 30m": 150, "3h": 180, "3h 30m": 210, "4h": 240, "4h 30m": 270,
  "5h": 300, "5h 30m": 330, "6h": 360, "6h 30m": 390, "7h": 420, "7h 30m": 450,
  "8h": 480, "8h 30m": 510, "9h": 540, "9h 30m": 570, "10h": 600, "10h 30m": 630,
  "11h": 660, "11h 30m": 690, "12h": 720,
};

/**
 * Duration (enum value string or label) -> minutes using system service_duration_enum. Fallback when not loaded.
 */
export function durationToMinutes(s: string): number {
  const key = (s || "").trim();
  const list = getServiceDurationEnum();
  if (list.length > 0) {
    const byValue = list.find((e) => String(e.value).trim() === key);
    if (byValue) return Number(byValue.value) || 60;
    const byLabel = list.find((e) => e.label.trim() === key);
    if (byLabel) return Number(byLabel.value) || 60;
  }
  if (!key) return FALLBACK_DURATION_TO_MINUTES["1h"] ?? 60;
  if (/^\d+$/.test(key)) return Number(key);
  return FALLBACK_DURATION_TO_MINUTES[key] ?? FALLBACK_DURATION_TO_MINUTES["1h"] ?? 60;
}

/**
 * Minutes -> enum value string (for form/select) using system service_duration_enum. Fallback returns label.
 */
export function minutesToDurationValue(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const list = getServiceDurationEnum();
  if (list.length > 0) {
    const entry = list.find((e) => Number(e.value) === m);
    if (entry) return String(m);
  }
  const fallback = Object.entries(FALLBACK_DURATION_TO_MINUTES).find(([, v]) => v === m);
  if (fallback) return String(m);
  return "60";
}

/** Normalize item_type from form (may be string, object, or from Syncfusion). */
function normalizeItemType(
  value: ItemType | "" | { value?: string } | unknown
): ItemType | "" {
  if (value == null) return "";
  const raw =
    typeof value === "object" && value !== null && "value" in value
      ? (value as { value?: string }).value
      : value;
  const s = typeof raw === "string" ? raw.toLowerCase().trim() : "";
  return s === "product" || s === "service" ? s : "";
}

/** UI key → API number using system item_type_enum. Fallback when enum not loaded. */
function itemTypeToApi(
  value: ItemType | ItemTypeApiValue | "" | { value?: string } | unknown,
): number {
  const numericValue = Number(value);
  if (numericValue === 1 || numericValue === 2) return numericValue;

  const normalized = normalizeItemType(value);
  const enumList = getItemTypeEnum();
  if (enumList.length > 0) {
    const entry = enumList.find((e) => e.label.toLowerCase().trim() === normalized);
    if (entry) return Number(entry.value) || 2;
  }
  return normalized === "product" ? 1 : 2;
}

/** API number/string → UI key using system item_type_enum (value "1"→"product", "2"→"service"). Fallback when enum not loaded. */
function apiToItemType(value: number | string): ItemType {
  const enumList = getItemTypeEnum();
  if (enumList.length > 0) {
    const entry = enumList.find((e) => String(e.value) === String(value));
    if (entry) return (Number(entry.value) === 1 ? "product" : "service") as ItemType;
  }
  const n = Number(value);
  return n === 1 ? "product" : "service";
}

function bookServiceAsToApi(value: BookingType): number {
  return value === "assessment" ? 2 : 1;
}

/** API may send booking type as number, numeric string, or slug (`job` / `assessment`). */
function apiToBookServiceAs(value: number | string | undefined | null): BookingType {
  if (value == null || value === "") return "job";
  if (typeof value === "string") {
    const s = value.toLowerCase().trim();
    if (s === "assessment") return "assessment";
    if (s === "job") return "job";
  }
  const n = Number(value);
  return n === 2 ? "assessment" : "job";
}

/**
 * Map UI payload to API create/update body.
 * Payload keys already match API; only enum/duration need conversion.
 */
export function payloadToApiBody(
  payload: ProductServiceSettingsPayload
): ProductServiceCreateRequest {
  const cost = Number(payload.cost) || 0;
  const markup = Number(payload.markup) || 0;
  const unit_price = Number(payload.unit_price) || 0;

  return {
    item_type: itemTypeToApi(payload.item_type),
    name: payload.name,
    description: payload.description ?? "",
    cost,
    markup: Math.round(markup * 100) / 100,
    unit_price,
    is_exempt_from_tax: Boolean(payload.is_exempt_from_tax),
    is_online_booking_enabled: Boolean(payload.is_online_booking_enabled),
    booking_type: bookServiceAsToApi(payload.booking_type),
    service_duration: durationToMinutes(payload.service_duration),
    allow_quantity_selection: Boolean(payload.allow_quantity_selection),
    min_quantity: Math.max(1, Math.round(Number(payload.min_quantity) || 1)),
    max_quantity: Math.max(1, Math.round(Number(payload.max_quantity) || 1)),
  };
}

/**
 * Build FormData for create/update when image is present (binary upload).
 * All fields use API keys; image appended as "image".
 */
export function payloadToFormData(payload: ProductServiceSettingsPayload): FormData {
  const body = payloadToApiBody(payload);
  const form = new FormData();
  form.append("item_type", String(body.item_type));
  form.append("name", body.name);
  form.append("description", body.description);
  form.append("cost", String(body.cost));
  form.append("markup", String(body.markup));
  form.append("unit_price", String(body.unit_price));
  form.append("is_exempt_from_tax", body.is_exempt_from_tax ? "1" : "0");
  form.append("is_online_booking_enabled", body.is_online_booking_enabled ? "1" : "0");
  form.append("booking_type", String(body.booking_type));
  form.append("service_duration", String(body.service_duration));
  form.append("allow_quantity_selection", body.allow_quantity_selection ? "1" : "0");
  form.append("min_quantity", String(body.min_quantity));
  form.append("max_quantity", String(body.max_quantity));
  if (payload.remove_image) {
    form.append("remove_image", "1");
  } else if (payload.imageFile?.file) {
    form.append("image", payload.imageFile.file);
  }
  return form;
}

/** Resolve preview URL and labels from flat or nested API image fields. */
export function resolveProductServiceImageFromApi(api: ProductServiceApi): {
  url: string;
  name?: string;
  size?: string;
} | null {
  const nested: ProductServiceImageApi | null | undefined = api.image;
  const fromNested =
    nested && typeof nested === "object" && nested.image_url
      ? String(nested.image_url).trim()
      : "";
  const fromFlat = api.image_url != null ? String(api.image_url).trim() : "";
  const url = fromNested || fromFlat;
  if (!url) return null;
  const meta = nested && typeof nested === "object" ? nested : null;
  const nameFromNested =
    meta?.image_name != null ? String(meta.image_name) : undefined;
  const sizeFromNested =
    meta?.image_size != null ? String(meta.image_size) : undefined;
  const nameFromTop =
    api.image_name != null ? String(api.image_name) : undefined;
  const sizeFromTop =
    api.image_size != null ? String(api.image_size) : undefined;
  const name = nameFromNested ?? nameFromTop;
  const size = sizeFromNested ?? sizeFromTop;
  return { url, name, size };
}

/** Grid/list item: same keys as API (snake_case). id + form shape + image_file from API. */
export interface ProductServiceItemMapped
  extends ProductServiceSettingsFormValues {
  id: number;
  /** Backend display value for type column (e.g. "product") — show as-is when present. */
  item_type_value?: string | null;
  /** True when the source payload explicitly included `cost`, even if the numeric value is 0. */
  hasExplicitCost?: boolean;
  /** True when the source payload explicitly included `markup`, even if the numeric value is 0. */
  hasExplicitMarkup?: boolean;
  /** `file` is only present when the user has selected a new local file; URL-only images omit it. */
  image_file?: {
    file?: File;
    url: string;
    name?: string;
    size?: string | number;
  } | null;
}

/**
 * Resolve form item_type from API: prefer item_type_value when valid ("product"|"service"), else from numeric.
 */
function resolveItemTypeFromApi(api: ProductServiceApi): ItemType {
  const value = api.item_type_value ?? api.type_value;
  if (value != null && typeof value === "string") {
    const s = value.toLowerCase().trim();
    if (s === "product" || s === "service") return s;
  }
  const num = api.item_type ?? api.item_type_key ?? api.type_key;
  if (num !== undefined && num !== null) return apiToItemType(num);
  return "service";
}

/**
 * Map API list item to grid/modal shape (snake_case, enums as strings for UI).
 */
export function apiItemToProductServiceItem(api: ProductServiceApi): ProductServiceItemMapped {
  const rawApi = api as ProductServiceApi & { mark_up?: unknown };
  const rawCost = rawApi.cost as unknown;
  const rawMarkup = (rawApi.markup ?? rawApi.mark_up) as unknown;
  const hasExplicitCost =
    typeof rawApi.hasExplicitCost === "boolean"
      ? rawApi.hasExplicitCost
      : rawCost != null && !(typeof rawCost === "string" && rawCost.trim() === "");
  const hasExplicitMarkup =
    typeof rawApi.hasExplicitMarkup === "boolean"
      ? rawApi.hasExplicitMarkup
      : rawMarkup != null &&
        !(typeof rawMarkup === "string" && rawMarkup.trim() === "");
  const cost = hasExplicitCost ? Number(rawCost) || 0 : 0;
  const markup = hasExplicitMarkup ? Number(rawMarkup) || 0 : 0;
  const apiWithPrice = api as ProductServiceApi & { unitPrice?: unknown };
  const unit_price = coalesceUnitPriceFromApi(
    apiWithPrice.unit_price ?? apiWithPrice.unitPrice,
  );

  return {
    id: api.id,
    item_type: resolveItemTypeFromApi(api),
    item_type_value: api.item_type_value ?? api.type_value ?? null,
    hasExplicitCost,
    hasExplicitMarkup,
    name: api.name,
    description: api.description ?? "",
    cost,
    markup: Math.round(markup * 100) / 100,
    unit_price,
    is_exempt_from_tax: Boolean(api.is_exempt_from_tax),
    is_online_booking_enabled: Boolean(api.is_online_booking_enabled),
    booking_type: apiToBookServiceAs(
      api.booking_type_key ?? api.booking_type,
    ),
    service_duration: minutesToDurationValue(api.service_duration_key ?? api.service_duration ?? 60),
    allow_quantity_selection: Boolean(api.allow_quantity_selection),
    min_quantity: Math.max(1, Math.round(Number(api.min_quantity) || 1)),
    max_quantity: Math.max(1, Math.round(Number(api.max_quantity) || 1)),
    image_file: (() => {
      const resolved = resolveProductServiceImageFromApi(api);
      if (!resolved) return null;
      return {
        url: resolved.url,
        ...(resolved.name != null ? { name: resolved.name } : {}),
        ...(resolved.size != null ? { size: resolved.size } : {}),
      };
    })(),
  };
}
