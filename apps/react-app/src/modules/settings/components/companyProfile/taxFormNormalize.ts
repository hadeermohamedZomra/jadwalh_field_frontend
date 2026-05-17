import type {
  CompanyFormData,
  CompanyTaxGroup,
  CompanyTaxRate,
} from "../../types";
import type {
  CompanyFormData as CompanyProfileApiSavePayload,
  CompanyProfileTaxSummaryPayload,
} from "@/services/types";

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

/** Resolves group members for UI from `member_client_ids` or API `member_tax_ids`. */
export function resolveTaxGroupMemberClientIds(
  group: Pick<CompanyTaxGroup, "member_client_ids" | "member_tax_ids">,
  rates: CompanyTaxRate[],
): string[] {
  const validRateClientIds = new Set(rates.map((r) => r.client_id));
  const fromExisting = (group.member_client_ids ?? []).filter((cid) =>
    validRateClientIds.has(cid),
  );
  if (fromExisting.length > 0) return fromExisting;
  return mapMemberTaxIdsToClientIds(group.member_tax_ids ?? [], rates);
}

export function normalizeTaxRatesFromApi(raw: unknown): CompanyTaxRate[] {
  if (!Array.isArray(raw)) return [];
  const rows = raw.map((item, index) => {
    if (!item || typeof item !== "object") {
      return {
        client_id: newTaxClientId(),
        name: "",
        rate_percent: "0.0",
        internal_description: "",
        is_default: index === 0,
      };
    }
    const o = item as Record<string, unknown>;
    const rateRaw = o.rate_percent ?? o.rate ?? "0.0";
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
      rate_percent: String(rateRaw),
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
    return {
      client_id: existingCid || newTaxClientId(),
      ...(gid !== undefined ? { id: gid } : {}),
      name: String(o.name ?? ""),
      internal_description: String(
        o.internal_description ?? o.description ?? "",
      ),
      is_default: Boolean(o.is_default),
      member_client_ids,
      ...(member_tax_ids.length > 0 ? { member_tax_ids } : {}),
    };
  });
  if (rows.length === 0) return rows;
  const firstDefault = rows.findIndex((g) => g.is_default);
  if (firstDefault < 0) return rows;
  return rows.map((g, i) => ({ ...g, is_default: i === firstDefault }));
}

export function buildCompanyProfileTaxPayload(
  data: Pick<
    CompanyFormData,
    "tax_id_name" | "tax_id" | "tax_rates" | "tax_groups"
  >,
): CompanyProfileTaxSummaryPayload {
  const defaultRate = data.tax_rates.find((r) => r.is_default);
  const defaultGroup = data.tax_groups.find((g) => g.is_default);

  return {
    tax_id_name: data.tax_id_name?.trim() ?? "",
    tax_id: data.tax_id?.trim() ?? "",
    default_tax_rate:
      defaultRate?.id != null
        ? {
            id: defaultRate.id,
            name: defaultRate.name.trim(),
            rate_percent: String(defaultRate.rate_percent ?? "0.0"),
            internal_description: (defaultRate.internal_description ?? "").trim(),
          }
        : null,
    default_tax_group:
      defaultGroup?.id != null
        ? {
            id: defaultGroup.id,
            name: defaultGroup.name.trim(),
            internal_description: (defaultGroup.internal_description ?? "").trim(),
          }
        : null,
  };
}

function defaultTaxWireId(
  selected: { id?: number } | null | undefined,
): number | null {
  if (selected?.id == null) return null;
  const id = Number(selected.id);
  return Number.isFinite(id) ? id : null;
}

function coerceTaxListArray(
  listRaw: unknown,
): Record<string, unknown>[] {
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
  const defaultSingleRaw = o.default_single_tax;
  const defaultGroupRaw = o.default_group_tax;
  const singleId =
    typeof defaultSingleRaw === "number" && Number.isFinite(defaultSingleRaw)
      ? defaultSingleRaw
      : typeof defaultSingleRaw === "string" && defaultSingleRaw.trim() !== ""
        ? Number.parseInt(defaultSingleRaw, 10)
        : NaN;
  const groupId =
    typeof defaultGroupRaw === "number" && Number.isFinite(defaultGroupRaw)
      ? defaultGroupRaw
      : typeof defaultGroupRaw === "string" && defaultGroupRaw.trim() !== ""
        ? Number.parseInt(defaultGroupRaw, 10)
        : NaN;

  const listArray = coerceTaxListArray(o.list);
  const rawRateRows = listArray
    .filter((row) => !Boolean(row.is_group))
    .map((row) => {
      const idRaw = row.id;
      const idNum =
        typeof idRaw === "number"
          ? idRaw
          : typeof idRaw === "string" && idRaw.trim() !== ""
            ? Number.parseInt(String(idRaw), 10)
            : NaN;
      const id = Number.isFinite(idNum) ? idNum : undefined;
      const isDefault = Number.isFinite(singleId) && id === singleId;
      return {
        id,
        name: row.name,
        rate: row.rate ?? row.rate_percent,
        internal_description: row.internal_description ?? row.description,
        is_default: isDefault,
      };
    });

  let tax_rates = normalizeTaxRatesFromApi(rawRateRows);
  if (
    Number.isFinite(singleId) &&
    tax_rates.some((r) => r.id === singleId)
  ) {
    tax_rates = tax_rates.map((r) => ({
      ...r,
      is_default: r.id === singleId,
    }));
  }

  const rawGroupRows = listArray
    .filter((row) => Boolean(row.is_group))
    .map((row) => {
      const idRaw = row.id;
      const idNum =
        typeof idRaw === "number"
          ? idRaw
          : typeof idRaw === "string" && idRaw.trim() !== ""
            ? Number.parseInt(String(idRaw), 10)
            : NaN;
      const id = Number.isFinite(idNum) ? idNum : undefined;
      const isDefault = Number.isFinite(groupId) && id === groupId;
      return {
        id,
        name: row.name,
        internal_description: row.internal_description ?? row.description,
        member_tax_ids: row.member_tax_ids ?? row.tax_rate_ids,
        is_default: isDefault,
      };
    });

  const tax_groups = normalizeTaxGroupsFromApi(rawGroupRows, tax_rates);
  let tax_groupsAdjusted = tax_groups;
  if (
    Number.isFinite(groupId) &&
    tax_groups.some((g) => g.id === groupId)
  ) {
    tax_groupsAdjusted = tax_groups.map((g) => ({
      ...g,
      is_default: g.id === groupId,
    }));
  }

  const taxSummary = buildCompanyProfileTaxPayload({
    tax_id,
    tax_id_name,
    tax_rates,
    tax_groups: tax_groupsAdjusted,
  });

  return {
    tax_id,
    tax_id_name,
    tax_rates,
    tax_groups: tax_groupsAdjusted,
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
    company_name: cp.company_name,
    phone_country_code: cp.phone_country_code,
    phone_national_number: cp.phone_national_number,
    email: cp.email,
    cr_number: cp.cr_number,
    address_title: cp.address_title,
    street_1: cp.street_1,
    city: cp.city,
    province: cp.province,
    short_address: cp.short_address,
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
      default_single_tax: defaultTaxWireId(tax?.default_tax_rate),
      default_group_tax: defaultTaxWireId(tax?.default_tax_group),
    },
  };
}
