import type {
  AddServiceProductSavePayload,
  ProductAttachment,
  ProductServiceItem,
} from "../types";
import { resolvePrivateLineItemType } from "@/utils/private-line-item-type";

type ProductLineSource = Partial<ProductServiceItem & AddServiceProductSavePayload>;

function asApiRecord(value: unknown): Record<string, unknown> | null {
  if (value != null && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function pickNonEmptyString(
  source: Record<string, unknown>,
  keys: string[],
): string {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

/** Resolve display title from request/job/invoice product line API shapes. */
export function resolveProductLineDisplayTitle(
  raw: Record<string, unknown>,
): string {
  const directTitle = pickNonEmptyString(raw, ["title"]);
  if (directTitle) return directTitle;

  const nested =
    asApiRecord(raw.product) ??
    asApiRecord(raw.product_service) ??
    asApiRecord(raw.service) ??
    asApiRecord(raw.products_and_services);

  if (nested) {
    const nestedTitle = pickNonEmptyString(nested, ["name", "title"]);
    if (nestedTitle) return nestedTitle;
  }

  return pickNonEmptyString(raw, ["name", "product_name"]);
}

type AppendProductLineToFormDataOptions = {
  extras?: Record<string, string>;
  flat?: boolean;
  includeTitle?: boolean;
  total?: number;
  imageFieldName?: string;
  removeImageFieldName?: string;
};

function appendField(
  formData: FormData,
  keyPath: string,
  field: string,
  value: string,
  flat: boolean,
) {
  const key = flat ? field : `${keyPath}[${field}]`;
  formData.append(key, value);
}

function appendFile(
  formData: FormData,
  keyPath: string,
  field: string,
  file: File,
  filename: string,
  flat: boolean,
) {
  const key = flat ? field : `${keyPath}[${field}]`;
  formData.append(key, file, filename);
}

function getImageAttachment(
  source: ProductLineSource,
): (ProductAttachment & { file: File }) | undefined {
  if (source.imageFile?.file) {
    return {
      id: "image-file",
      url: source.imageFile.url,
      name: source.imageFile.file.name,
      file: source.imageFile.file,
    };
  }

  return (source.attachments ?? []).find(
    (attachment): attachment is ProductAttachment & { file: File } =>
      attachment.file instanceof File,
  );
}

export function resolveCatalogProductId(source: ProductLineSource): number | null {
  const id = Number(source.productId);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export function resolvePrivateName(source: ProductLineSource): string {
  return (source.name ?? source.title ?? "").trim();
}

export function isPrivateLineItem(source: ProductLineSource): boolean {
  return (
    resolveCatalogProductId(source) == null &&
    source.is_private === true &&
    resolvePrivateName(source) !== ""
  );
}

export function appendProductLineToFormData(
  formData: FormData,
  keyPath: string,
  source: ProductLineSource,
  options: AppendProductLineToFormDataOptions = {},
): void {
  const {
    extras,
    flat = false,
    includeTitle = false,
    total,
    imageFieldName = "image",
    removeImageFieldName = "remove_image",
  } = options;

  const qty = Number(source.qty) || 0;
  const unitPrice = Number(source.unitPrice) || 0;
  const unitCost = Number(source.unitCost) || 0;
  const markup = Number(source.markupPercent) || 0;
  const catalogProductId = resolveCatalogProductId(source);
  const hasPrivateFlag = source.is_private === true;
  const privateName = resolvePrivateName(source);
  const shouldAppendPrivateFields = hasPrivateFlag && privateName !== "";

  if (!hasPrivateFlag && catalogProductId != null) {
    appendField(formData, keyPath, "product_id", String(catalogProductId), flat);
  }

  if (shouldAppendPrivateFields || isPrivateLineItem(source)) {
    appendField(formData, keyPath, "name", privateName, flat);
    appendField(formData, keyPath, "is_private", "1", flat);
    appendField(
      formData,
      keyPath,
      "item_type",
      String(resolvePrivateLineItemType(source.item_type, 1)),
      flat,
    );
  }

  appendField(formData, keyPath, "quantity", String(qty), flat);
  appendField(formData, keyPath, "unit_cost", String(unitCost), flat);
  appendField(formData, keyPath, "markup", String(markup), flat);
  appendField(formData, keyPath, "unit_price", String(unitPrice), flat);
  appendField(
    formData,
    keyPath,
    "total",
    String(total ?? qty * unitPrice),
    flat,
  );
  appendField(
    formData,
    keyPath,
    "description",
    source.description?.trim() ?? "",
    flat,
  );

  if (includeTitle) {
    appendField(formData, keyPath, "title", source.title?.trim() ?? "", flat);
  }

  Object.entries(extras ?? {}).forEach(([field, value]) => {
    appendField(formData, keyPath, field, value, flat);
  });

  const imageAttachment = getImageAttachment(source);
  if (source.remove_image && !imageAttachment?.file) {
    appendField(formData, keyPath, removeImageFieldName, "1", flat);
  }

  if (imageAttachment?.file) {
    appendFile(
      formData,
      keyPath,
      imageFieldName,
      imageAttachment.file,
      imageAttachment.name || imageAttachment.file.name,
      flat,
    );
  }
}

export function applyProductLinePayload(
  prevItem: ProductServiceItem | null | undefined,
  payload: AddServiceProductSavePayload,
): ProductServiceItem {
  const catalogProductId = resolveCatalogProductId(payload) ?? undefined;
  const nextItem: ProductServiceItem = {
    id: prevItem?.id ?? (crypto.randomUUID?.() ?? String(Date.now())),
    productId: catalogProductId,
    title: payload.title,
    description: payload.description,
    qty: payload.qty,
    unitPrice: payload.unitPrice,
    unitCost: payload.unitCost,
    markupPercent: payload.markupPercent,
    attachments: payload.attachments ?? [],
    removeProductImage: payload.imageFile
      ? false
      : payload.remove_image
        ? true
        : (prevItem?.removeProductImage ?? false),
  };

  if (isPrivateLineItem(payload)) {
    nextItem.name = resolvePrivateName(payload);
    nextItem.is_private = true;
    nextItem.item_type = resolvePrivateLineItemType(payload.item_type, 1);
  } else {
    nextItem.name = undefined;
    nextItem.is_private = false;
    nextItem.item_type = undefined;
  }

  const serviceDateFromPayload = payload.serviceDate?.trim();
  if (serviceDateFromPayload) {
    nextItem.serviceDate = serviceDateFromPayload;
  } else if (prevItem?.serviceDate != null && prevItem.serviceDate !== "") {
    nextItem.serviceDate = prevItem.serviceDate;
  }

  return nextItem;
}
