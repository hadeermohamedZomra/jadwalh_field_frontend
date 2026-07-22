import type { UploadedFile } from "@/components/shared";
import type { InvoiceTaxJson } from "@/modules/invoices/invoice-create-payload";
import { resolveTaxRatePercentFromTax } from "@/modules/invoices/invoice-financial-summary";
import type { InvoiceSelectSnapshot } from "@/modules/invoices/invoice-show-snapshots";
import type { AddQuoteFormData } from "@/modules/quotes/components/addQuote/constants";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import type { DepositPaymentConfig } from "@/modules/quotes/deposit-payment-schedule/types";
import { readDepositConfigFromQuoteShow } from "@/modules/quotes/deposit-payment-schedule/api-mapper";
import type { ProductAttachment } from "@/modules/requests/components/types";
import { mapProductLineImageAttachments } from "@/modules/requests/components/productService/productLineSerialization";
import type { Note } from "@/modules/requests/components/note/types";
import {
  formatServiceRequestClientDisplayName,
  mapNoteApiToNote,
} from "@/services/request-service";
import type { NoteApi } from "@/services/types";
import { coalesceUnitPriceFromApi } from "@/utils/coalesce-unit-price";
import { resolvePrivateLineItemType } from "@/utils/private-line-item-type";
import { formatPropertyAddressCardLine } from "@/utils/propertyAddressSelect";

function asRecord(v: unknown): Record<string, unknown> | null {
  if (v != null && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function positiveInt(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) {
    return Math.trunc(v);
  }
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number.parseInt(v, 10);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

function isTruthyFlag(v: unknown): boolean {
  return v === true || v === 1 || v === "1";
}

function readNullableString(value: unknown): string {
  if (value == null) return "";
  const trimmed = String(value).trim();
  return trimmed === "null" ? "" : trimmed;
}

function readUploadedFileSize(value: unknown): string | number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") return value;
  return "";
}

function readQuoteNumberFromRaw(raw: Record<string, unknown>): string {
  const value = raw.quote_number ?? raw.number;
  if (value == null) return "";
  return String(value).replace(/^#/, "").trim();
}

/** Resolves quote id from GET `…/quotes/:id` show payload. */
export function readQuoteShowRecordId(
  raw: Record<string, unknown>,
): number | null {
  return positiveInt(raw.id ?? raw.quote_id);
}

export function hasQuoteShowRecord(
  raw: Record<string, unknown> | null | undefined,
): boolean {
  return raw != null && readQuoteShowRecordId(raw) != null;
}

export function readMediaRowId(row: Record<string, unknown>): number | null {
  return positiveInt(
    row.id ??
      row.image_id ??
      row.attachment_id ??
      row.file_id ??
      row.media_id,
  );
}

export function mapApiFileToUploadedFile(row: unknown): UploadedFile | null {
  const file = asRecord(row);
  if (!file) return null;
  const id = readMediaRowId(file);
  if (id == null) return null;
  return {
    id: String(id),
    url: String(
      file.url ?? file.full_url ?? file.path ?? file.file_url ?? file.image_url ?? "",
    ),
    name: String(file.name ?? file.title ?? file.file_name ?? ""),
    size: readUploadedFileSize(file.size),
  };
}

/** Server-side file ids still present in the form (no new `File` blob). */
export function collectPersistedUploadedFileIds(
  files: UploadedFile[],
): number[] {
  return files.flatMap((file) => {
    if (file.file != null) return [];
    const id = readMediaRowId({ id: file.id });
    return id != null ? [id] : [];
  });
}

function readTemplateMediaRows(raw: Record<string, unknown>): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = [];
  for (const key of ["images", "attachments", "files", "media"]) {
    const list = raw[key];
    if (!Array.isArray(list)) continue;
    for (const row of list) {
      const record = asRecord(row);
      if (record) rows.push(record);
    }
  }
  return rows;
}

function readMediaRowUrl(row: Record<string, unknown>): string {
  return String(
    row.url ?? row.full_url ?? row.path ?? row.file_url ?? row.image_url ?? "",
  ).trim();
}

export function findTemplateMediaIdByUrl(
  raw: Record<string, unknown>,
  url: string,
): number | null {
  const target = url.trim();
  if (!target) return null;
  for (const row of readTemplateMediaRows(raw)) {
    if (readMediaRowUrl(row) === target) {
      const id = readMediaRowId(row);
      if (id != null) return id;
    }
  }
  return null;
}

function enrichIntroductionImageFromMediaLists(
  raw: Record<string, unknown>,
  imageId: number,
): UploadedFile | null {
  for (const row of readTemplateMediaRows(raw)) {
    if (readMediaRowId(row) === imageId) {
      return {
        id: String(imageId),
        url: readMediaRowUrl(row),
        name: String(row.name ?? row.title ?? row.file_name ?? ""),
        size: readUploadedFileSize(row.size),
      };
    }
  }
  return null;
}

function mapIntroductionImageFromApi(
  imageRaw: unknown,
  fallbackId?: number | null,
  raw?: Record<string, unknown>,
): UploadedFile | null {
  const imageIdOnly = positiveInt(imageRaw);
  if (imageIdOnly != null) {
    if (raw) {
      const enriched = enrichIntroductionImageFromMediaLists(raw, imageIdOnly);
      if (enriched) return enriched;
    }
    return {
      id: String(imageIdOnly),
      url: "",
      name: "",
      size: "",
    };
  }

  if (typeof imageRaw === "string" && imageRaw.trim() && !imageIdOnly) {
    const url = imageRaw.trim();
    const idFromUrl = raw ? findTemplateMediaIdByUrl(raw, url) : null;
    return {
      id: String(fallbackId ?? idFromUrl ?? "intro-image"),
      url,
      name: "",
      size: "",
    };
  }

  const mapped = mapApiFileToUploadedFile(imageRaw);
  if (mapped) return mapped;

  const file = asRecord(imageRaw);
  if (!file) return null;

  const url = readMediaRowUrl(file);
  const name = String(file.name ?? file.title ?? file.file_name ?? "").trim();
  if (!url && !name) return null;

  const id =
    readMediaRowId(file) ??
    fallbackId ??
    (raw && url ? findTemplateMediaIdByUrl(raw, url) : null);
  return {
    id: id != null ? String(id) : "intro-image",
    url,
    name,
    size: readUploadedFileSize(file.size),
  };
}

/** Resolves persisted introduction image id from quote/template show payloads. */
export function readIntroductionImageServerIdFromRaw(
  raw: Record<string, unknown>,
): number | null {
  const intro = asRecord(raw.introduction);
  if (intro) {
    const imageIdOnly = positiveInt(intro.image);
    if (imageIdOnly != null) return imageIdOnly;

    const image = asRecord(intro.image);
    if (image) {
      const nestedId = readMediaRowId(image);
      if (nestedId != null) return nestedId;
    }

    const introImageRecord = asRecord(intro.introduction_image);
    if (introImageRecord) {
      const nestedId = readMediaRowId(introImageRecord);
      if (nestedId != null) return nestedId;
    }
    const introImageId = positiveInt(intro.introduction_image);
    if (introImageId != null) return introImageId;

    const introLevelId = positiveInt(
      intro.image_id ?? intro.introduction_image_id,
    );
    if (introLevelId != null) return introLevelId;

    const introUrl = String(intro.image_url ?? "").trim();
    if (introUrl) {
      const byUrl = findTemplateMediaIdByUrl(raw, introUrl);
      if (byUrl != null) return byUrl;
    }

    if (typeof intro.image === "string" && intro.image.trim()) {
      const byUrl = findTemplateMediaIdByUrl(raw, intro.image.trim());
      if (byUrl != null) return byUrl;
    }
  }

  const legacyImage = asRecord(raw.introduction_image);
  if (legacyImage) {
    const legacyNestedId = readMediaRowId(legacyImage);
    if (legacyNestedId != null) return legacyNestedId;
  }
  const legacyImageId = positiveInt(raw.introduction_image);
  if (legacyImageId != null) return legacyImageId;

  for (const row of readTemplateMediaRows(raw)) {
    const flagged =
      row.is_introduction_image === true ||
      row.is_introduction_image === 1 ||
      row.is_introduction_image === "1" ||
      row.is_introduction === true ||
      row.is_introduction === 1 ||
      row.is_introduction === "1";
    if (flagged) {
      const id = readMediaRowId(row);
      if (id != null) return id;
    }
  }

  return positiveInt(raw.introduction_image_id ?? raw.introductionImageId);
}

export function readIntroductionFromRaw(raw: Record<string, unknown>): {
  title: string;
  description: string;
  image: UploadedFile | null;
  hasIntroduction: boolean;
} {
  const intro = asRecord(raw.introduction);
  if (intro) {
    const title = String(intro.title ?? "").trim();
    const description = String(intro.description ?? "").trim();
    const introLevelImageId = positiveInt(
      intro.image_id ?? intro.introduction_image_id,
    );
    const image =
      mapIntroductionImageFromApi(intro.image, introLevelImageId, raw) ??
      (intro.image_url || intro.image_name
        ? {
            id: String(
              introLevelImageId ??
                findTemplateMediaIdByUrl(
                  raw,
                  String(intro.image_url ?? "").trim(),
                ) ??
                positiveInt(intro.id) ??
                "intro-image",
            ),
            url: String(intro.image_url ?? ""),
            name: String(intro.image_name ?? ""),
            size: readUploadedFileSize(intro.image_size),
          }
        : null);
    return {
      title,
      description,
      image,
      hasIntroduction: Boolean(title || description || image),
    };
  }

  const legacyText =
    typeof raw.introduction === "string" ? raw.introduction.trim() : "";
  const legacyImage =
    raw.introduction_image_url ||
    raw.introduction_image_name ||
    raw.introduction_image_path
        ? {
            id: String(positiveInt(raw.introduction_image_id) ?? "intro-image"),
            url: String(raw.introduction_image_url ?? ""),
            name: String(raw.introduction_image_name ?? ""),
            size: readUploadedFileSize(raw.introduction_image_size),
          }
      : null;

  return {
    title: "",
    description: legacyText,
    image: legacyImage,
    hasIntroduction: Boolean(legacyText || legacyImage),
  };
}

export function readQuoteUserIdFromShowRaw(
  raw: Record<string, unknown>,
): string {
  const direct = positiveInt(raw.user_id);
  if (direct != null) return String(direct);
  const user = asRecord(raw.user);
  if (user) {
    const id = positiveInt(user.id);
    if (id != null) return String(id);
  }
  return "";
}

export function readQuoteDiscountTypeFromShowRaw(
  raw: Record<string, unknown>,
): AddQuoteFormData["discount_type"] {
  const t = raw.discount_type;
  if (t === 1 || t === "1") return "1";
  if (t === 2 || t === "2") return "2";
  return "0";
}

export function readQuoteShowDiscountFromShowRaw(
  raw: Record<string, unknown>,
): boolean {
  if (isTruthyFlag(raw.show_discount)) return true;
  const discountValue =
    Number(raw.discount_value ?? raw.discount_amount ?? raw.discount) || 0;
  const totalDiscount = Number(raw.total_discount) || 0;
  if (discountValue > 0 || totalDiscount > 0) return true;
  return raw.discount_type != null && raw.discount_type !== "";
}

export function readQuoteDiscountAmountFromShowRaw(
  raw: Record<string, unknown>,
): number {
  return Number(raw.discount_value ?? raw.discount_amount ?? raw.discount) || 0;
}

export function readQuoteTaxSelectIdFromShowRaw(
  raw: Record<string, unknown>,
): number {
  const taxDetails = asRecord(raw.tax_details) ?? asRecord(raw.tax_json);
  const fromDetails = taxDetails ? positiveInt(taxDetails.id) : null;
  if (fromDetails != null) return fromDetails;
  const fromTax = asRecord(raw.tax);
  if (fromTax) {
    const id = positiveInt(fromTax.id);
    if (id != null) return id;
  }
  return positiveInt(raw.tax_rate_id ?? raw.tax_id ?? raw.taxRateId) ?? 0;
}

export function readQuoteTaxJsonFromShowRaw(
  raw: Record<string, unknown>,
): InvoiceTaxJson | null {
  const nested =
    asRecord(raw.tax_details) ??
    asRecord(raw.tax_json) ??
    asRecord(raw.taxJson) ??
    asRecord(raw.tax);
  if (!nested) return null;

  const id = positiveInt(nested.id);
  if (id == null) return null;

  const itemsRaw = nested.items;
  let items: InvoiceTaxJson["items"] = null;
  if (Array.isArray(itemsRaw)) {
    const parsed: NonNullable<InvoiceTaxJson["items"]> = [];
    for (const item of itemsRaw) {
      const row = asRecord(item);
      const itemId = row ? positiveInt(row.id) : null;
      if (row == null || itemId == null) continue;
      parsed.push({
        id: itemId,
        name: String(row.name ?? ""),
        rate: Number(row.rate) || 0,
        value: Number(row.value) || 0,
      });
    }
    if (parsed.length > 0) items = parsed;
  }

  return {
    is_group: isTruthyFlag(nested.is_group) ? 1 : 0,
    id,
    name: String(nested.name ?? ""),
    value: Number(nested.value) || 0,
    rate: resolveTaxRatePercentFromTax(nested),
    items,
  };
}

export function readQuoteTaxSnapshotFromShowRaw(
  raw: Record<string, unknown>,
): InvoiceSelectSnapshot | null {
  const savedTaxJson = readQuoteTaxJsonFromShowRaw(raw);
  const id = savedTaxJson?.id ?? readQuoteTaxSelectIdFromShowRaw(raw);
  if (id <= 0) return null;

  const nested =
    asRecord(raw.tax_details) ??
    asRecord(raw.tax_json) ??
    asRecord(raw.tax);
  const label =
    (savedTaxJson?.name?.trim() ?? "") ||
    (nested?.name != null ? String(nested.name).trim() : "") ||
    String(raw.tax_name ?? raw.taxName ?? "").trim() ||
    String(id);
  const taxRatePercent =
    savedTaxJson?.rate ?? resolveTaxRatePercentFromTax(nested ?? savedTaxJson);

  return {
    id,
    label,
    ...(taxRatePercent > 0 ? { taxRatePercent } : {}),
    ...(savedTaxJson ? { savedTaxJson } : {}),
  };
}

export function readQuoteShowTaxFromShowRaw(
  raw: Record<string, unknown>,
): boolean {
  if (isTruthyFlag(raw.show_tax)) return true;
  if (readQuoteTaxSelectIdFromShowRaw(raw) > 0) return true;
  if (Number(raw.total_tax ?? raw.tax_amount ?? raw.tax) > 0) return true;
  return (
    asRecord(raw.tax_details) != null ||
    asRecord(raw.tax_json) != null ||
    asRecord(raw.tax) != null
  );
}

export function readQuoteServiceItemsFromShowRaw(
  raw: Record<string, unknown>,
): QuoteProductServiceItem[] {
  const lines: unknown[] = Array.isArray(raw.products) ? raw.products : [];
  const indexed = lines
    .map((line, index) => {
      const row = asRecord(line);
      if (!row) return null;
      const sortOrderRaw = row.sort_order;
      const sortOrder =
        sortOrderRaw != null && Number.isFinite(Number(sortOrderRaw))
          ? Number(sortOrderRaw)
          : index;
      const serverId = positiveInt(row.id);
      const catalogId =
        positiveInt(row.product_and_service_id) ??
        positiveInt(row.product_id) ??
        positiveInt(row.productId);
      const name = String(row.name ?? row.title ?? "").trim();
      const description = String(row.description ?? "").trim();
      const qty = Number(row.quantity ?? row.qty ?? 1) || 1;
      const unitPrice = coalesceUnitPriceFromApi(row.unit_price ?? row.unitPrice);
      const unitCostRaw = row.unit_cost ?? row.unitCost;
      const unitCost =
        unitCostRaw != null && String(unitCostRaw).trim() !== ""
          ? Number(unitCostRaw) || 0
          : undefined;
      const markupRaw = row.markup ?? row.mark_up ?? row.markupPercent;
      const markupPercent =
        markupRaw != null && String(markupRaw).trim() !== ""
          ? Number(markupRaw) || 0
          : undefined;
      const lineId =
        serverId != null ? String(serverId) : `quote-prod-${index}`;
      const attachmentsRaw = row.product_attachments ?? row.attachments;
      const attachmentsFromArray: ProductAttachment[] = Array.isArray(
        attachmentsRaw,
      )
        ? attachmentsRaw
            .map((a: unknown, attIndex: number) => {
              if (typeof a === "string") {
                const url = a.trim();
                if (!url) return null;
                return {
                  id: `${lineId}-att-${attIndex}`,
                  url,
                  name: url.split("/").filter(Boolean).pop() ?? "image",
                };
              }
              const att = asRecord(a);
              if (!att) return null;
              const url = String(att.url ?? "").trim();
              if (!url) return null;
              return {
                id:
                  att.id != null && String(att.id).trim() !== ""
                    ? String(att.id)
                    : `${lineId}-att-${attIndex}`,
                url,
                name: String(att.name ?? "").trim() ||
                  url.split("/").filter(Boolean).pop() ||
                  "image",
                size: att.size as string | number | undefined,
              };
            })
            .filter((v): v is NonNullable<typeof v> => v != null)
        : [];
      const attachments =
        attachmentsFromArray.length > 0
          ? attachmentsFromArray
          : mapProductLineImageAttachments(row, lineId);
      const isOptional =
        row.is_optional === true ||
        row.is_optional === 1 ||
        row.is_optional === "1";
      const isSelected =
        row.is_selected === true ||
        row.is_selected === 1 ||
        row.is_selected === "1";
      const isText =
        row.is_text === true ||
        row.is_text === 1 ||
        row.is_text === "1" ||
        String(row.item_type ?? "").toLowerCase() === "text";
      const isPrivate =
        !isText &&
        catalogId == null &&
        (row.is_private === true ||
          row.is_private === 1 ||
          row.is_private === "1" ||
          name !== "");

      return {
        sortOrder,
        item: {
          id: lineId,
          productId: catalogId ?? undefined,
          title: name,
          name,
          description,
          qty: isText ? 0 : qty,
          unitPrice: isText ? 0 : unitPrice,
          unitCost: isText ? 0 : (unitCost ?? 0),
          markupPercent: isText ? 0 : (markupPercent ?? 0),
          is_text: isText || undefined,
          ...(isPrivate
            ? {
                is_private: true as const,
                item_type: resolvePrivateLineItemType(
                  row.item_type ?? row.item_type_key,
                  1,
                ),
              }
            : {}),
          ...(attachments.length > 0 ? { attachments } : {}),
          // Text-only lines are never optional.
          ...(isText
            ? { is_selected: true }
            : isOptional
              ? { is_optional: true, is_selected: isSelected }
              : { is_selected: true }),
        } satisfies QuoteProductServiceItem,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row != null);

  indexed.sort((a, b) => a.sortOrder - b.sortOrder);
  return indexed.map((row) => row.item);
}

export function readQuoteNotesFromShowRaw(
  raw: Record<string, unknown>,
): Note[] {
  const notesRaw = raw.notes;
  if (!Array.isArray(notesRaw)) return [];
  return notesRaw.map((n) => mapNoteApiToNote(n as NoteApi));
}

export interface QuoteEditHydrateState {
  formValues: AddQuoteFormData;
  showIntroduction: boolean;
  introductionImage: UploadedFile[];
  attachmentFiles: UploadedFile[];
  imageFiles: UploadedFile[];
  attachmentsExpanded: boolean;
  imagesExpanded: boolean;
  isTaxSectionOpen: boolean;
  staleTaxSnapshot: InvoiceSelectSnapshot | null;
  serviceItems: QuoteProductServiceItem[];
  notes: Note[];
  selectedClientName: string | null;
  selectedPropertyText: string | null;
  depositPaymentConfig: DepositPaymentConfig | null;
}

function readQuoteAddressRecordFromShowRaw(
  raw: Record<string, unknown>,
): Record<string, unknown> | null {
  const directAddress = asRecord(raw.address);
  if (directAddress) return directAddress;

  const addresses = Array.isArray(raw.addresses) ? raw.addresses : [];
  const firstAddress = asRecord(addresses[0]);
  if (firstAddress) return firstAddress;

  for (const key of ["property", "service_property"]) {
    const property = asRecord(raw[key]);
    if (!property) continue;

    const nestedAddresses = property.addresses;
    if (Array.isArray(nestedAddresses) && nestedAddresses.length > 0) {
      const nested = asRecord(nestedAddresses[0]);
      if (nested) return nested;
    }

    const nestedAddress = asRecord(
      property.address ?? property.service_address ?? property.billing_address,
    );
    if (nestedAddress) return nestedAddress;

    if (
      property.city != null ||
      property.street != null ||
      property.title != null ||
      property.short_address != null
    ) {
      return property;
    }
  }

  for (const key of ["service_address", "billing_address"]) {
    const addr = asRecord(raw[key]);
    if (addr) return addr;
  }

  return null;
}

function readQuoteAddressIdFromShowRaw(
  raw: Record<string, unknown>,
  addressRecord: Record<string, unknown> | null,
): number | null {
  const fromPropertyNested = (): number | null => {
    for (const key of ["property", "service_property"]) {
      const property = asRecord(raw[key]);
      if (!property) continue;
      const id = positiveInt(
        property.id ?? property.address_id ?? property.property_id,
      );
      if (id != null) return id;
    }
    return null;
  };

  return (
    positiveInt(raw.address_id) ??
    positiveInt(raw.addressId) ??
    positiveInt(raw.property_id) ??
    positiveInt(raw.propertyId) ??
    (addressRecord ? positiveInt(addressRecord.id) : null) ??
    fromPropertyNested()
  );
}

export function buildQuoteEditHydrateState(
  raw: Record<string, unknown>,
): QuoteEditHydrateState {
  const client = asRecord(raw.client);
  const clientId =
    positiveInt(raw.client_id) ?? (client ? positiveInt(client.id) : null);
  const addressRecord = readQuoteAddressRecordFromShowRaw(raw);
  const propertyId = readQuoteAddressIdFromShowRaw(raw, addressRecord);

  const intro = readIntroductionFromRaw(raw);
  const attachmentFiles = (Array.isArray(raw.attachments) ? raw.attachments : [])
    .map(mapApiFileToUploadedFile)
    .filter((f): f is UploadedFile => f != null);
  const imageFiles = (Array.isArray(raw.images) ? raw.images : [])
    .map(mapApiFileToUploadedFile)
    .filter((f): f is UploadedFile => f != null);

  const clientName = client
    ? formatServiceRequestClientDisplayName(client) ||
      [client.first_name, client.last_name]
        .filter((part) => part != null && String(part).trim() !== "")
        .join(" ")
        .trim() ||
      String(client.company_name ?? client.name ?? "").trim() ||
      null
    : null;

  const propertyText = addressRecord
    ? formatPropertyAddressCardLine({
        city: String(addressRecord.city ?? ""),
        province: String(addressRecord.province ?? ""),
        street: String(addressRecord.street ?? ""),
        short_address: String(addressRecord.short_address ?? ""),
        title: String(addressRecord.title ?? ""),
      }) ||
      String(addressRecord.title ?? addressRecord.short_address ?? "").trim() ||
      null
    : null;

  const quoteNumber = readQuoteNumberFromRaw(raw);
  const taxSelectId = readQuoteTaxSelectIdFromShowRaw(raw);
  const showTax = readQuoteShowTaxFromShowRaw(raw);

  return {
    formValues: {
      name: readNullableString(raw.name),
      quote_number: quoteNumber,
      user_id: readQuoteUserIdFromShowRaw(raw),
      opportunity_rating: Math.trunc(Number(raw.opportunity_rating) || 0),
      client_id: clientId != null ? String(clientId) : "",
      property_id: propertyId != null ? String(propertyId) : "",
      show_discount: readQuoteShowDiscountFromShowRaw(raw),
      discount_type: readQuoteDiscountTypeFromShowRaw(raw),
      discount_amount: readQuoteDiscountAmountFromShowRaw(raw),
      show_tax: showTax,
      tax_amount: taxSelectId,
      client_message: readNullableString(raw.client_message),
      contract_disclaimer: readNullableString(raw.contract_disclaimer),
      introduction_title: intro.title,
      introduction_description: intro.description,
      custom_fields: {},
    },
    showIntroduction: intro.hasIntroduction,
    introductionImage: intro.image ? [intro.image] : [],
    attachmentFiles,
    imageFiles,
    attachmentsExpanded: attachmentFiles.length > 0,
    imagesExpanded: imageFiles.length > 0,
    isTaxSectionOpen: showTax || taxSelectId > 0,
    staleTaxSnapshot: readQuoteTaxSnapshotFromShowRaw(raw),
    serviceItems: readQuoteServiceItemsFromShowRaw(raw),
    notes: readQuoteNotesFromShowRaw(raw),
    selectedClientName: clientName,
    selectedPropertyText: propertyText,
    depositPaymentConfig: readDepositConfigFromQuoteShow(raw, null),
  };
}
