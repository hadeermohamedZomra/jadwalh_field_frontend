import type { UploadedFile } from "@/components/shared";
import type { AddQuoteFormData } from "@/modules/quotes/components/addQuote/constants";
import type { QuoteProductServiceItem } from "@/modules/quotes/components/addQuote/types";
import type { RequestNote } from "@/modules/requests/components/note/types";
import {
  formatServiceRequestClientDisplayName,
  mapNoteApiToNote,
  type NoteApi,
} from "@/services/request-service";
import { coalesceUnitPriceFromApi } from "@/utils/coalesce-unit-price";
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

function readNullableString(value: unknown): string {
  if (value == null) return "";
  const trimmed = String(value).trim();
  return trimmed === "null" ? "" : trimmed;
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

export function mapApiFileToUploadedFile(row: unknown): UploadedFile | null {
  const file = asRecord(row);
  if (!file) return null;
  const id = positiveInt(file.id);
  if (id == null) return null;
  return {
    id: String(id),
    url: String(file.url ?? ""),
    name: String(file.name ?? ""),
    size: file.size ?? "",
  };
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

function readMediaRowId(row: Record<string, unknown>): number | null {
  return positiveInt(
    row.id ??
      row.image_id ??
      row.attachment_id ??
      row.file_id ??
      row.media_id,
  );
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
        size: row.size ?? "",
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
    size: file.size ?? "",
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
            size: intro.image_size ?? "",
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
          size: raw.introduction_image_size ?? "",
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
      const isOptional =
        row.is_optional === true ||
        row.is_optional === 1 ||
        row.is_optional === "1";
      const isSelected =
        row.is_selected === true ||
        row.is_selected === 1 ||
        row.is_selected === "1";

      return {
        sortOrder,
        item: {
          id: serverId != null ? String(serverId) : `quote-prod-${index}`,
          productId: catalogId ?? undefined,
          title: name,
          name,
          description,
          qty,
          unitPrice,
          unitCost,
          ...(isOptional ? { is_optional: true } : {}),
          ...(isSelected ? { is_selected: true } : {}),
        } satisfies QuoteProductServiceItem,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row != null);

  indexed.sort((a, b) => a.sortOrder - b.sortOrder);
  return indexed.map((row) => row.item);
}

export function readQuoteNotesFromShowRaw(
  raw: Record<string, unknown>,
): RequestNote[] {
  const notesRaw = raw.notes;
  if (!Array.isArray(notesRaw)) return [];
  return notesRaw.map((n) => {
    const mapped = mapNoteApiToNote(n as NoteApi);
    return {
      id: mapped.id,
      content: mapped.content,
      attachments: mapped.attachments?.map((a) => ({
        id: a.id,
        url: a.url,
        name: a.name ?? "",
        size: a.size,
      })),
      related_links: mapped.related_links,
    };
  });
}

export interface QuoteEditHydrateState {
  formValues: AddQuoteFormData;
  showIntroduction: boolean;
  introductionImage: UploadedFile[];
  attachmentFiles: UploadedFile[];
  imageFiles: UploadedFile[];
  attachmentsExpanded: boolean;
  imagesExpanded: boolean;
  serviceItems: QuoteProductServiceItem[];
  notes: RequestNote[];
  selectedClientName: string | null;
  selectedPropertyText: string | null;
}

export function buildQuoteEditHydrateState(
  raw: Record<string, unknown>,
): QuoteEditHydrateState {
  const client = asRecord(raw.client);
  const clientId =
    positiveInt(raw.client_id) ?? (client ? positiveInt(client.id) : null);
  const addresses = Array.isArray(raw.addresses) ? raw.addresses : [];
  const firstAddress = asRecord(addresses[0]);
  const propertyId = firstAddress ? positiveInt(firstAddress.id) : null;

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

  const propertyText = firstAddress
    ? formatPropertyAddressCardLine({
        city: String(firstAddress.city ?? ""),
        province: String(firstAddress.province ?? ""),
        street: String(firstAddress.street ?? ""),
        short_address: String(firstAddress.short_address ?? ""),
        title: String(firstAddress.title ?? ""),
      }) ||
      String(firstAddress.title ?? firstAddress.short_address ?? "").trim() ||
      null
    : null;

  const quoteNumber = readQuoteNumberFromRaw(raw);

  return {
    formValues: {
      name: readNullableString(raw.name),
      quote_number: quoteNumber,
      user_id: readQuoteUserIdFromShowRaw(raw),
      opportunity_rating: Math.trunc(Number(raw.opportunity_rating) || 0),
      client_id: clientId != null ? String(clientId) : "",
      property_id: propertyId != null ? String(propertyId) : "",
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
    serviceItems: readQuoteServiceItemsFromShowRaw(raw),
    notes: readQuoteNotesFromShowRaw(raw),
    selectedClientName: clientName,
    selectedPropertyText: propertyText,
  };
}
