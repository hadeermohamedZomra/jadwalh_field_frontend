import type { SearchableSelectOption } from "@jadwalh-field/ui";
import type { PropertyAddressApi } from "@/services/types";
import { formatPropertyAddressCardLine } from "@/utils/propertyAddressSelect";
import type { InvoiceClientJob } from "@/modules/invoices/types/invoice-selectable-job";
import type { InvoiceClientJobSelection } from "@/modules/invoices/types/invoice-selectable-job";

/** Normalizes form/API values to unique numeric string ids. */
export function normalizeInvoiceAddressIds(
  value: string | string[] | null | undefined,
): string[] {
  const raw = Array.isArray(value)
    ? value
    : value != null && String(value).trim() !== ""
      ? [String(value).trim()]
      : [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of raw) {
    const trimmed = String(id).trim();
    if (!trimmed || !/^\d+$/.test(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

function readAddressIdFromApiValue(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return String(Math.trunc(value));
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    return /^\d+$/.test(trimmed) ? trimmed : null;
  }
  if (typeof value === "object" && !Array.isArray(value)) {
    const row = value as { id?: unknown; address_id?: unknown };
    return (
      readAddressIdFromApiValue(row.id) ??
      readAddressIdFromApiValue(row.address_id)
    );
  }
  return null;
}

export function normalizeInvoiceAddressIdsFromApi(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    const ids = raw
      .map(readAddressIdFromApiValue)
      .filter((id): id is string => id != null);
    return normalizeInvoiceAddressIds(ids);
  }
  if (raw != null && typeof raw === "object") {
    const row = raw as Record<string, unknown>;
    if (Array.isArray(row.addresses)) {
      return normalizeInvoiceAddressIdsFromApi(row.addresses);
    }
    if (row.address_ids != null) {
      return normalizeInvoiceAddressIdsFromApi(row.address_ids);
    }
    const nested = row.data;
    if (Array.isArray(nested)) {
      return normalizeInvoiceAddressIdsFromApi(nested);
    }
    const singleId = readAddressIdFromApiValue(row.id ?? row.address_id);
    if (singleId) return normalizeInvoiceAddressIds(singleId);
  }
  if (raw == null) return [];
  const singleId = readAddressIdFromApiValue(raw);
  return singleId ? normalizeInvoiceAddressIds(singleId) : [];
}

export function parseInvoiceAddressIdsAsNumbers(
  value: string | string[] | null | undefined,
): number[] {
  return normalizeInvoiceAddressIds(value).map((id) => Number.parseInt(id, 10));
}

export function hasInvoiceAddressIds(
  value: string | string[] | null | undefined,
): boolean {
  return normalizeInvoiceAddressIds(value).length > 0;
}

/** React Hook Form rule — at least one property id is required. */
export function validateInvoiceAddressIdsRequired(
  value: string | string[] | null | undefined,
  message: string,
): true | string {
  return hasInvoiceAddressIds(value) ? true : message;
}

export function hasValidInvoiceClientId(
  value: string | null | undefined,
): boolean {
  const trimmed = (value ?? "").trim();
  if (!/^\d+$/.test(trimmed)) return false;
  const id = Number.parseInt(trimmed, 10);
  return Number.isFinite(id) && id > 0;
}

export function readInvoiceJobAddressId(job: InvoiceClientJob): number | null {
  const nestedId = job.address?.id;
  if (nestedId != null) {
    const fromAddress = Number(nestedId);
    if (Number.isFinite(fromAddress) && fromAddress > 0) {
      return Math.trunc(fromAddress);
    }
  }
  if (job.address_id != null) {
    const fromJob = Number(job.address_id);
    if (Number.isFinite(fromJob) && fromJob > 0) return Math.trunc(fromJob);
  }
  return null;
}

/** Unique property ids from selected jobs/visits (deduped by address id, selection order). */
export function collectUniqueAddressIdsFromJobSelections(
  selected: InvoiceClientJobSelection[],
): number[] {
  const seenAddressIds = new Set<number>();
  const ids: number[] = [];

  for (const job of selected) {
    const addressId = readInvoiceJobAddressId(job);
    if (addressId == null || seenAddressIds.has(addressId)) continue;
    seenAddressIds.add(addressId);
    ids.push(addressId);
  }

  return ids;
}

/** Card/dropdown line — city, province, street from options; else property title. */
export function resolvePropertyAddressLineFromOptions(
  addressId: number | null | undefined,
  propertyOptions: SearchableSelectOption[],
): string {
  if (addressId == null || addressId <= 0) return "";
  const option = propertyOptions.find((o) => o.value === String(addressId));
  return option?.description?.trim() || option?.text?.trim() || "";
}

/** @deprecated Use {@link resolvePropertyAddressLineFromOptions}. */
export function resolvePropertyAddressNameFromOptions(
  addressId: number | null | undefined,
  propertyOptions: SearchableSelectOption[],
): string {
  return resolvePropertyAddressLineFromOptions(addressId, propertyOptions);
}

function findPropertyAddressRecord(
  addressId: string,
  records: PropertyAddressApi[],
): PropertyAddressApi | undefined {
  return records.find((row) => String(row.id) === addressId);
}

/** Ordered display lines from raw property address records (preferred for edit hydrate). */
export function resolveAddressDisplayLinesFromPropertyRecords(
  addressIds: string[],
  records: PropertyAddressApi[],
): string[] {
  const seenIds = new Set<string>();
  const lines: string[] = [];

  for (const rawId of normalizeInvoiceAddressIds(addressIds)) {
    if (seenIds.has(rawId)) continue;
    seenIds.add(rawId);

    const record = findPropertyAddressRecord(rawId, records);
    const line = record ? formatPropertyAddressCardLine(record) : "";
    if (!line) continue;
    lines.push(line);
  }

  return lines;
}

/** Ordered property lines for `address_ids` (city, province, street; else title). */
export function resolveAddressNamesFromPropertyOptions(
  addressIds: string[],
  propertyOptions: SearchableSelectOption[],
  records: PropertyAddressApi[] = [],
): string[] {
  const seenIds = new Set<string>();
  const lines: string[] = [];

  for (const rawId of normalizeInvoiceAddressIds(addressIds)) {
    if (seenIds.has(rawId)) continue;
    seenIds.add(rawId);

    const record = findPropertyAddressRecord(rawId, records);
    let line = record ? formatPropertyAddressCardLine(record) : "";
    if (!line) {
      line = resolvePropertyAddressLineFromOptions(Number(rawId), propertyOptions);
    }
    if (!line) continue;
    lines.push(line);
  }

  return lines;
}

/** Unique display lines for property ids (deduped by id and normalized text). */
export function resolveAddressLinesFromPropertyOptions(
  addressIds: string[],
  propertyOptions: SearchableSelectOption[],
): string[] {
  const seenIds = new Set<string>();
  const seenText = new Set<string>();
  const lines: string[] = [];

  for (const rawId of normalizeInvoiceAddressIds(addressIds)) {
    if (seenIds.has(rawId)) continue;
    seenIds.add(rawId);

    const line = resolvePropertyAddressLineFromOptions(Number(rawId), propertyOptions);
    if (!line) continue;

    const textKey = line.toLowerCase();
    if (seenText.has(textKey)) continue;
    seenText.add(textKey);
    lines.push(line);
  }

  return lines;
}

export function mergeUniqueAddressDisplayLines(
  ...groups: string[][]
): string[] {
  const seenText = new Set<string>();
  const lines: string[] = [];

  for (const group of groups) {
    for (const raw of group) {
      const line = raw.trim();
      if (!line) continue;
      const textKey = line.toLowerCase();
      if (seenText.has(textKey)) continue;
      seenText.add(textKey);
      lines.push(line);
    }
  }

  return lines;
}
