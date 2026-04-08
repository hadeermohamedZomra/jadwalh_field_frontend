import type { Path } from "react-hook-form";
import type { ProductAttachment, ProductServiceFormValues } from "../../types";
import type { UploadedFile } from "@/components/shared";
import type { ProductServiceItemMapped } from "@/modules/settings/components/productsServices/mappers";
import type { AddServiceProductInitialData } from "./types";

/** Map catalog product image into a single FileUpload row (URL-only, no `file` until user replaces). */
export function catalogImageToUploadedFile(
  item: ProductServiceItemMapped,
): UploadedFile | null {
  const img = item.image_file;
  if (!img?.url?.trim()) return null;
  const url = img.url.trim();
  let name = img.name?.trim();
  if (!name) {
    try {
      const u = new URL(url);
      const seg = u.pathname.split("/").filter(Boolean).pop();
      name = seg || "image";
    } catch {
      name = url.split("/").pop() ?? "image";
    }
  }
  const size =
    typeof img.size === "number"
      ? img.size
      : typeof img.size === "string"
        ? img.size
        : 0;
  return {
    id: `catalog-${item.id}`,
    url,
    name,
    size,
  };
}

/**
 * Product image shown for an existing request/job line must come from that line’s attachments
 * (show endpoint), not from the catalog. URL-only rows need url, name, and size; local `File`
 * rows always count (e.g. user picked a file before save).
 */
export function hasCompleteRequestLineProductImage(
  a: ProductAttachment,
): boolean {
  if (a.file instanceof File) return true;
  const url = (a.url ?? "").trim();
  const name = (a.name ?? "").trim();
  if (!url || !name) return false;
  if (typeof a.size === "number")
    return Number.isFinite(a.size) && a.size > 0;
  if (typeof a.size === "string") return a.size.trim().length > 0;
  return false;
}

/**
 * Key for “should we run `reset()` from `initialData` again in this modal session?”
 * Must NOT include fields the user edits in the modal (description, qty, unitPrice, unitCost,
 * markupPercent): the parent often passes a new `initialData` object each render; if those
 * values were in the key, any parent update would change the key, re-run hydration, and wipe
 * in-progress edits. Line total stays correct because it is `qty × unitPrice` from RHF state only.
 */
export function initialDataHydrationKey(
  data: AddServiceProductInitialData | null | undefined,
): string {
  if (data == null) return "new";
  const att = (data.attachments ?? [])
    .map((a) => `${a.url ?? ""}\0${a.name ?? ""}\0${String(a.size ?? "")}`)
    .join("\x1e");
  const line = (data.lineId ?? "").trim();
  if (line !== "") {
    return `line:${line}\x1f${data.productId ?? ""}\x1f${att}`;
  }
  return [data.productId ?? "", data.title, att].join("\x1f");
}

export function resolveProductModalApiFieldPath(
  apiKey: string,
): Path<ProductServiceFormValues> | undefined {
  if (apiKey === "attachments" || /^attachments\.\d+$/.test(apiKey)) {
    return "attachments";
  }
  return undefined;
}

/** unitPrice = unitCost × (1 + markup/100) → derive cost for display when only price is known. */
export function unitCostFromPriceAndMarkup(
  unitPrice: number,
  markupPercent: number,
): number {
  const m = 1 + markupPercent / 100;
  if (
    !Number.isFinite(unitPrice) ||
    unitPrice <= 0 ||
    !Number.isFinite(m) ||
    m <= 0
  )
    return 0;
  return Math.round((unitPrice / m) * 100) / 100;
}

/** Prefer live textarea `.value` at save (teardown-safe); then modal query if ref is gone. */
export function readDescriptionFromLiveDom(textareaRef: {
  current: HTMLTextAreaElement | null;
}): string | undefined {
  const el = textareaRef.current;
  if (el) return el.value;
  const root = document.querySelector(".e-dialog.add-service-product-modal");
  const ta = root?.querySelector<HTMLTextAreaElement>(
    'textarea[name="description"]',
  );
  if (ta) return ta.value;
  return undefined;
}

/** DOM first (see `readDescriptionFromLiveDom`); then mirror/RHF with `??` so `""` is kept. */
export function resolveDescriptionForSave(
  textareaRef: { current: HTMLTextAreaElement | null },
  mirrorRef: { current: string },
  ...rfhFallbacks: (string | undefined)[]
): string {
  const dom = readDescriptionFromLiveDom(textareaRef);
  if (dom !== undefined) return dom;
  return (
    mirrorRef.current ??
    rfhFallbacks.reduce<string | undefined>(
      (acc, s) => acc ?? (typeof s === "string" ? s : undefined),
      undefined,
    ) ??
    ""
  );
}
