export interface ProductServiceItem {
  id: string;
  productId?: number;
  title: string;
  name?: string;
  description: string;
  qty: number;
  unitPrice: number;
  item_type?: 1 | 2;
  attachments: unknown[];
}

export interface FormBuilderBookableUser {
  id: string;
  name: string;
  email?: string;
}

function userNameFromRaw(raw: unknown): string {
  if (!raw || typeof raw !== "object") return "";
  const record = raw as Record<string, unknown>;
  const fullName = String(
    record.full_name ?? record.fullName ?? record.name ?? "",
  ).trim();
  if (fullName) return fullName;
  return [record.first_name, record.last_name]
    .map((value) => String(value ?? "").trim())
    .filter(Boolean)
    .join(" ");
}

export function userFromRaw(raw: unknown): FormBuilderBookableUser | null {
  if (typeof raw === "string" || typeof raw === "number") {
    const id = String(raw).trim();
    return id ? { id, name: id } : null;
  }
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const id = record.id != null ? String(record.id).trim() : "";
  if (!id) return null;
  return {
    id,
    name: userNameFromRaw(raw) || String(record.email ?? id),
    email: record.email != null ? String(record.email) : undefined,
  };
}

export function normalizeBuilderProduct(raw: unknown): ProductServiceItem | null {
  if (typeof raw === "string" || typeof raw === "number") {
    const productId = Number(raw);
    return Number.isFinite(productId) && productId > 0
      ? {
          id: `builder_product_${productId}`,
          productId,
          title: "",
          description: "",
          qty: 1,
          unitPrice: 0,
          attachments: [],
        }
      : null;
  }
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const productIdCandidate =
    record.product_id ??
    record.product_and_service_id ??
    record.productId ??
    record.id;
  const productId = Number(productIdCandidate);
  const fallbackId = String(
    record.id ??
      record.line_id ??
      record.uuid ??
      `builder_product_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  );
  if (!Number.isFinite(productId) || productId <= 0) return null;
  return {
    id: fallbackId,
    productId,
    title: String(record.title ?? record.name ?? record.product_name ?? "").trim(),
    name: record.name != null ? String(record.name) : undefined,
    description: String(record.description ?? "").trim(),
    qty: Number(record.qty ?? record.quantity ?? 1) || 1,
    unitPrice: Number(record.unit_price ?? record.unitPrice ?? record.price ?? 0) || 0,
    item_type:
      Number(record.item_type) === 1 || Number(record.item_type) === 2
        ? (Number(record.item_type) as 1 | 2)
        : undefined,
    attachments: Array.isArray(record.attachments)
      ? (record.attachments as ProductServiceItem["attachments"])
      : [],
  };
}

export function normalizeBuilderBookableUser(
  raw: unknown,
): FormBuilderBookableUser | null {
  return userFromRaw(raw);
}
