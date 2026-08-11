import type {
  CompanyFormData,
  CompanyTaxGroup,
  CompanyTaxRate,
} from "../../types";
import type {
  CompanyFormData as CompanyProfileApiSavePayload,
  CompanyProfileTaxSummaryPayload,
} from "@/services/types";
import { getBackendValidationErrors } from "@/utils/form-errors";

export function newTaxClientId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `tax-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function parseTaxServerId(value: unknown): number | undefined {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number.parseInt(value, 10)
        : NaN;
  return Number.isFinite(n) ? n : undefined;
}

function findTaxRateByServerId(
  rates: CompanyTaxRate[],
  taxId: number,
): CompanyTaxRate | undefined {
  return rates.find((r) => r.id != null && Number(r.id) === taxId);
}

export function memberTaxIdsFromApiRecord(
  record: Record<string, unknown>,
): number[] {
  const raw =
    record.tax_rate_ids ??
    record.member_tax_rate_ids ??
    record.member_tax_ids ??
    record.member_ids;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((id) => parseTaxServerId(id))
    .filter((id): id is number => id !== undefined);
}

function mapMemberTaxIdsToClientIds(
  memberTaxIds: number[],
  rates: CompanyTaxRate[],
): string[] {
  const member_client_ids: string[] = [];
  for (const taxId of memberTaxIds) {
    const rate = findTaxRateByServerId(rates, taxId);
    if (rate && !member_client_ids.includes(rate.client_id)) {
      member_client_ids.push(rate.client_id);
    }
  }
  return member_client_ids;
}

function mapMemberRefsToClientIds(
  refs: string[],
  rates: CompanyTaxRate[],
): string[] {
  const member_client_ids: string[] = [];
  for (const ref of refs) {
    const rate = findTaxRateForMemberRef(ref, rates);
    if (rate && !member_client_ids.includes(rate.client_id)) {
      member_client_ids.push(rate.client_id);
    }
  }
  return member_client_ids;
}

function memberRefsFromApiRecord(record: Record<string, unknown>): string[] {
  const raw =
    record.member_client_ids ??
    record.tax_rate_ids ??
    record.member_tax_rate_ids ??
    record.member_tax_ids ??
    record.member_ids;
  if (!Array.isArray(raw)) return [];
  const refs: string[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      refs.push(item.trim());
      continue;
    }
    const serverId = parseTaxServerId(item);
    if (serverId != null) refs.push(String(serverId));
  }
  return refs;
}

/** Finds a tax rate by form `client_id` or server id (string/number). */
export function findTaxRateForMemberRef(
  ref: string,
  rates: CompanyTaxRate[],
): CompanyTaxRate | undefined {
  const byClientId = rates.find((r) => r.client_id === ref);
  if (byClientId) return byClientId;
  const asServerId = parseTaxServerId(ref);
  if (asServerId != null) return findTaxRateByServerId(rates, asServerId);
  return undefined;
}

/** Resolves group members for UI from `member_client_ids` or API `member_tax_ids`. */
export function resolveTaxGroupMemberClientIds(
  group: Pick<CompanyTaxGroup, "member_client_ids" | "member_tax_ids">,
  rates: CompanyTaxRate[],
): string[] {
  const member_tax_ids = group.member_tax_ids ?? [];
  const fromTaxIds = mapMemberTaxIdsToClientIds(member_tax_ids, rates);
  if (fromTaxIds.length >= 2) return fromTaxIds;

  const fromApiRefs = mapMemberRefsToClientIds(
    memberRefsFromApiRecord({
      member_client_ids: group.member_client_ids,
      member_tax_ids: group.member_tax_ids,
    }),
    rates,
  );
  if (fromApiRefs.length >= 2) return fromApiRefs;

  const validRateClientIds = new Set(rates.map((r) => r.client_id));
  const fromExisting = (group.member_client_ids ?? []).filter((cid) =>
    validRateClientIds.has(cid),
  );
  if (fromExisting.length > 0) return fromExisting;
  if (fromApiRefs.length > 0) return fromApiRefs;
  return fromTaxIds;
}

export function normalizeTaxRatesFromApi(raw: unknown): CompanyTaxRate[] {
  if (!Array.isArray(raw)) return [];
  const rows = raw.map((item, index) => {
    if (!item || typeof item !== "object") {
      return {
        client_id: newTaxClientId(),
        name: "",
        rate_percent: "0",
        internal_description: "",
        is_default: index === 0,
      };
    }
    const o = item as Record<string, unknown>;
    const rateRaw = o.rate_percent ?? o.rate ?? "0";
    const idRaw = o.id;
    const idNum =
      typeof idRaw === "number"
        ? idRaw
        : typeof idRaw === "string" && idRaw.trim() !== ""
          ? Number.parseInt(idRaw, 10)
          : NaN;
    const id = Number.isFinite(idNum) ? idNum : undefined;
    const existingCid =
      typeof o.client_id === "string" && o.client_id ? o.client_id : "";
    return {
      client_id: existingCid || newTaxClientId(),
      ...(id !== undefined ? { id } : {}),
      name: String(o.name ?? ""),
      rate_percent: formatTaxRatePercentStorage(String(rateRaw)),
      internal_description: String(
        o.internal_description ?? o.description ?? "",
      ),
      is_default: Boolean(o.is_default),
    };
  });
  if (rows.length === 0) return rows;
  if (!rows.some((r) => r.is_default)) {
    return rows;
  }
  const firstDefault = rows.findIndex((r) => r.is_default);
  return rows.map((r, i) => ({ ...r, is_default: i === firstDefault }));
}

export function normalizeTaxGroupsFromApi(
  raw: unknown,
  rates: CompanyTaxRate[],
): CompanyTaxGroup[] {
  if (!Array.isArray(raw)) return [];
  const rows = raw.map((item) => {
    if (!item || typeof item !== "object") {
      return {
        client_id: newTaxClientId(),
        name: "",
        internal_description: "",
        is_default: false,
        member_client_ids: [],
      };
    }
    const o = item as Record<string, unknown>;
    const existingCid =
      typeof o.client_id === "string" && o.client_id ? o.client_id : "";
    const member_tax_ids = memberTaxIdsFromApiRecord(o);
    let member_client_ids: string[] = [];
    if (Array.isArray(o.member_client_ids)) {
      member_client_ids = (o.member_client_ids as unknown[]).filter(
        (x): x is string => typeof x === "string" && x.length > 0,
      );
    }
    if (member_client_ids.length === 0 && member_tax_ids.length > 0) {
      member_client_ids = mapMemberTaxIdsToClientIds(member_tax_ids, rates);
    }
    if (member_client_ids.length === 0) {
      const indices = o.member_indices;
      if (Array.isArray(indices)) {
        for (const idx of indices) {
          const i = typeof idx === "number" ? idx : Number(idx);
          if (Number.isFinite(i) && rates[i]) {
            const cid = rates[i].client_id;
            if (!member_client_ids.includes(cid)) member_client_ids.push(cid);
          }
        }
      }
      const nested = o.tax_rates ?? o.members;
      if (Array.isArray(nested)) {
        for (const tr of nested) {
          if (tr && typeof tr === "object") {
            const tid = parseTaxServerId((tr as Record<string, unknown>).id);
            if (tid === undefined) continue;
            const rate = findTaxRateByServerId(rates, tid);
            if (rate && !member_client_ids.includes(rate.client_id)) {
              member_client_ids.push(rate.client_id);
            }
          }
        }
      }
    }
    const gid = parseTaxServerId(o.id);
    const resolvedMemberClientIds = resolveTaxGroupMemberClientIds(
      { member_client_ids, member_tax_ids },
      rates,
    );
    return {
      client_id: existingCid || newTaxClientId(),
      ...(gid !== undefined ? { id: gid } : {}),
      name: String(o.name ?? ""),
      internal_description: String(
        o.internal_description ?? o.description ?? "",
      ),
      is_default: Boolean(o.is_default),
      member_client_ids: resolvedMemberClientIds,
      ...(member_tax_ids.length > 0 ? { member_tax_ids } : {}),
    };
  });
  if (rows.length === 0) return rows;
  const firstDefault = rows.findIndex((g) => g.is_default);
  if (firstDefault < 0) return rows;
  return rows.map((g, i) => ({ ...g, is_default: i === firstDefault }));
}

/** Resolves default tax server id from list rows' `is_default` flags. */
export function defaultTaxIdFromTaxLists(
  rates: CompanyTaxRate[],
  groups: CompanyTaxGroup[],
): number | null {
  const defaultRate = rates.find((r) => r.is_default && r.id != null);
  if (defaultRate?.id != null) return defaultRate.id;
  const defaultGroup = groups.find((g) => g.is_default && g.id != null);
  if (defaultGroup?.id != null) return defaultGroup.id;
  return null;
}

export function buildCompanyProfileTaxPayload(
  data: Pick<CompanyFormData, "tax_id_name" | "tax_id" | "default_tax_id">,
): CompanyProfileTaxSummaryPayload {
  const raw = data.default_tax_id;
  const default_tax_id =
    raw != null && Number.isFinite(Number(raw)) ? Number(raw) : null;

  return {
    tax_id_name: data.tax_id_name?.trim() ?? "",
    tax_id: data.tax_id?.trim() ?? "",
    default_tax_id,
  };
}

function defaultTaxWireId(id: number | null | undefined): number | null {
  if (id == null) return null;
  const n = Number(id);
  return Number.isFinite(n) ? n : null;
}

function coerceTaxListArray(listRaw: unknown): Record<string, unknown>[] {
  if (Array.isArray(listRaw)) {
    return listRaw.filter((x) => x && typeof x === "object") as Record<
      string,
      unknown
    >[];
  }
  if (listRaw != null && typeof listRaw === "object") {
    return [listRaw as Record<string, unknown>];
  }
  return [];
}

/** Rates + groups from GET taxes list (array or `{ list: [...] }`). */
export function parseTaxCatalogFromApiList(raw: unknown): {
  rates: CompanyTaxRate[];
  groups: CompanyTaxGroup[];
} {
  const listArray = coerceTaxListArray(
    raw != null &&
      typeof raw === "object" &&
      !Array.isArray(raw) &&
      "list" in raw
      ? (raw as Record<string, unknown>).list
      : raw,
  );

  const rawRateRows = listArray
    .filter((row) => !row.is_group)
    .map((row) => {
      const idRaw = row.id;
      const idNum =
        typeof idRaw === "number"
          ? idRaw
          : typeof idRaw === "string" && idRaw.trim() !== ""
            ? Number.parseInt(String(idRaw), 10)
            : NaN;
      const id = Number.isFinite(idNum) ? idNum : undefined;
      return {
        id,
        name: row.name,
        rate: row.rate ?? row.rate_percent,
        internal_description: row.internal_description ?? row.description,
        is_default: Boolean(row.is_default),
      };
    });

  const rates = normalizeTaxRatesFromApi(rawRateRows);

  const rawGroupRows = listArray
    .filter((row) => !!row.is_group)
    .map((row) => {
      const idRaw = row.id;
      const idNum =
        typeof idRaw === "number"
          ? idRaw
          : typeof idRaw === "string" && idRaw.trim() !== ""
            ? Number.parseInt(String(idRaw), 10)
            : NaN;
      const id = Number.isFinite(idNum) ? idNum : undefined;
      return {
        id,
        name: row.name,
        internal_description: row.internal_description ?? row.description,
        member_tax_ids: row.member_tax_ids ?? row.tax_rate_ids,
        is_default: Boolean(row.is_default),
      };
    });

  const groups = normalizeTaxGroupsFromApi(rawGroupRows, rates);
  return { rates, groups };
}

function parseRatePercentString(ratePercent: string): number {
  return normalizeTaxRatePercentFloat(ratePercent);
}

/** Parses a tax rate percent field (UI or API string). */
export function parseTaxRatePercentInput(value: string): number {
  const n = Number.parseFloat(
    String(value ?? "")
      .replace("%", "")
      .replace(/,/g, "")
      .trim(),
  );
  return Number.isFinite(n) ? n : NaN;
}

export function isIntegerTaxRatePercent(value: number): boolean {
  return Number.isFinite(value) && Number.isInteger(value);
}

/** Valid UI/API tax rate: greater than 0 and at most 100 (decimals allowed). */
export function isTaxRatePercentInRange(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value <= 100;
}

const TAX_RATE_FLOAT_DECIMALS = 4;

/** Clamps to 0–100 and keeps up to 4 decimal places (e.g. 0.9 stays 0.9). */
export function normalizeTaxRatePercentFloat(value: string | number): number {
  const n =
    typeof value === "number" ? value : parseTaxRatePercentInput(String(value));
  if (!Number.isFinite(n)) return 0;
  const clamped = Math.min(100, Math.max(0, n));
  const factor = 10 ** TAX_RATE_FLOAT_DECIMALS;
  return Math.round(clamped * factor) / factor;
}

function formatTaxRateNumberString(value: string | number): string {
  const n = normalizeTaxRatePercentFloat(value);
  if (Number.isInteger(n)) return String(n);
  return String(parseFloat(n.toFixed(TAX_RATE_FLOAT_DECIMALS)));
}

/** @deprecated Prefer {@link normalizeTaxRatePercentFloat} for non-integer rates. */
export function normalizeTaxRatePercentInteger(value: string | number): number {
  return Math.round(normalizeTaxRatePercentFloat(value));
}

/** Stores tax rate in form state / API payload (float string, not rounded to integer). */
export function formatTaxRatePercentStorage(value: string | number): string {
  return formatTaxRateNumberString(value);
}

export function clampTaxRatePercentInput(raw: string): string {
  return formatTaxRatePercentStorage(raw);
}

export function formatTaxRatePercentDisplay(value: string | number): string {
  return `${formatTaxRateNumberString(value)} %`;
}

export function isValidTaxRatePercentInput(value: string): boolean {
  const n = parseTaxRatePercentInput(value);
  return isTaxRatePercentInRange(n);
}

/** Sum of member single-tax rates for a group (settings list). */
export function combinedTaxGroupRatePercent(
  group: CompanyTaxGroup,
  rates: CompanyTaxRate[],
): number {
  const memberIds =
    group.member_tax_ids && group.member_tax_ids.length > 0
      ? group.member_tax_ids
      : resolveTaxGroupMemberClientIds(group, rates)
          .map((cid) => rates.find((r) => r.client_id === cid)?.id)
          .filter((id): id is number => id != null);

  let sum = 0;
  for (const taxId of memberIds) {
    const rate = rates.find(
      (r) => r.id != null && Number(r.id) === Number(taxId),
    );
    if (rate) sum += parseRatePercentString(rate.rate_percent);
  }
  return normalizeTaxRatePercentFloat(sum);
}

/**
 * Maps GET `data.taxes` (combined list + defaults + VAT id/name) into form rows
 * and a compact `CompanyProfileTaxSummaryPayload` for the rest of the app.
 */
export function parseTaxesApiBlockFromCompanyDetails(raw: unknown): {
  tax_id: string;
  tax_id_name: string;
  tax_rates: CompanyTaxRate[];
  tax_groups: CompanyTaxGroup[];
  taxSummary: CompanyProfileTaxSummaryPayload;
} {
  const o =
    raw != null && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const tax_id = String(o.tax_id ?? "");
  const tax_id_name = String(o.tax_name ?? o.tax_id_name ?? "");

  const { rates: tax_rates, groups: tax_groups } =
    parseTaxCatalogFromApiList(o);
  const default_tax_id = defaultTaxIdFromTaxLists(tax_rates, tax_groups);

  const taxSummary = buildCompanyProfileTaxPayload({
    tax_id,
    tax_id_name,
    default_tax_id,
  });

  return {
    tax_id,
    tax_id_name,
    tax_rates,
    tax_groups,
    taxSummary,
  };
}

/** Laravel-style body for `member/settings/update` (PascalCase roots + `taxes` summary). */
export function mapCompanyProfileSaveToWirePayload(
  data: CompanyProfileApiSavePayload,
): Record<string, unknown> {
  const cp = data.company_profile;
  const rs = data.regional_settings;
  const tax = data.tax;

  const companyProfileOut: Record<string, unknown> = {
    company_name_en: cp.company_name_en,
    company_name_ar: cp.company_name_ar ?? "",
    phone_country_code: cp.phone_country_code,
    phone_national_number: cp.phone_national_number,
    email: cp.email,
    cr_number: cp.cr_number,
    address_title_en: cp.address_title_en,
    address_title_ar: cp.address_title_ar ?? "",
    street_1_en: cp.street_1_en,
    street_1_ar: cp.street_1_ar ?? "",
    city_en: cp.city_en,
    city_ar: cp.city_ar ?? "",
    province_en: cp.province_en,
    province_ar: cp.province_ar ?? "",
    short_address: cp.short_address,
    vat_number: cp.vat_number ?? "",
  };
  if (
    "is_short_address_verified" in cp &&
    cp.is_short_address_verified !== undefined
  ) {
    companyProfileOut.is_short_address_verified = Boolean(
      cp.is_short_address_verified,
    );
  }

  return {
    _method: "PUT",
    Company_profile: companyProfileOut,
    Regional_settings: {
      date_format: rs.date_format,
      time_format: rs.time_format,
      first_day_of_week: rs.first_day_of_week,
      timezone: rs.timezone,
      country: rs.country,
    },
    taxes: {
      tax_id: tax?.tax_id ?? cp.tax_id ?? "",
      tax_name: tax?.tax_id_name ?? cp.tax_id_name ?? "",
      default_tax_id: defaultTaxWireId(tax?.default_tax_id),
    },
  };
}

export interface CompanyTaxFormFieldErrors {
  name?: string;
  rate?: string;
  description?: string;
  members?: string;
}

/** @deprecated Use `CompanyTaxFormFieldErrors` */
export type InvoiceTaxFormFieldErrors = CompanyTaxFormFieldErrors;

function firstBackendMessage(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/** Maps Laravel validation keys for company tax create/update to modal fields. */
export function companyTaxFieldErrorsFromBackend(
  error: unknown,
): CompanyTaxFormFieldErrors {
  const apiErrors = getBackendValidationErrors(error);
  if (!apiErrors) return {};

  const name = firstBackendMessage(apiErrors.name);
  const rate =
    firstBackendMessage(apiErrors.rate) ??
    firstBackendMessage(apiErrors.rate_percent);
  const description =
    firstBackendMessage(apiErrors.internal_description) ??
    firstBackendMessage(apiErrors.description);
  const members =
    firstBackendMessage(apiErrors.member_tax_ids) ??
    firstBackendMessage(apiErrors.tax_rate_ids) ??
    firstBackendMessage(apiErrors.member_tax_rate_ids);

  return {
    ...(name ? { name } : {}),
    ...(rate ? { rate } : {}),
    ...(description ? { description } : {}),
    ...(members ? { members } : {}),
  };
}

/** @deprecated Use `companyTaxFieldErrorsFromBackend` */
export const invoiceTaxFieldErrorsFromBackend =
  companyTaxFieldErrorsFromBackend;

export function hasCompanyTaxFieldErrors(
  errors: CompanyTaxFormFieldErrors,
): boolean {
  return Boolean(
    errors.name || errors.rate || errors.description || errors.members,
  );
}

/** @deprecated Use `hasCompanyTaxFieldErrors` */
export const hasInvoiceTaxFieldErrors = hasCompanyTaxFieldErrors;
