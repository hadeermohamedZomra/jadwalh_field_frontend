import type {
  CompanyFormData,
  CompanyTaxGroup,
  CompanyTaxRate,
} from "../../types";
import type { CompanyProfileTaxSummaryPayload } from "@/services/types";

export function newTaxClientId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `tax-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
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
    return rows.map((r, i) => ({ ...r, is_default: i === 0 }));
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
    const member_client_ids: string[] = [];
    const ids = o.tax_rate_ids ?? o.member_tax_rate_ids ?? o.member_ids;
    if (Array.isArray(ids)) {
      for (const id of ids) {
        const n = typeof id === "number" ? id : Number(id);
        const rate = rates.find((r) => r.id === n);
        if (rate && !member_client_ids.includes(rate.client_id)) {
          member_client_ids.push(rate.client_id);
        }
      }
    }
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
          const tid = (tr as Record<string, unknown>).id;
          const n = typeof tid === "number" ? tid : Number(tid);
          const rate = rates.find((r) => r.id === n);
          if (rate && !member_client_ids.includes(rate.client_id)) {
            member_client_ids.push(rate.client_id);
          }
        }
      }
    }
    const idRaw = o.id;
    const idNum =
      typeof idRaw === "number"
        ? idRaw
        : typeof idRaw === "string" && idRaw.trim() !== ""
          ? Number.parseInt(idRaw, 10)
          : NaN;
    const gid = Number.isFinite(idNum) ? idNum : undefined;
    return {
      client_id: newTaxClientId(),
      ...(gid !== undefined ? { id: gid } : {}),
      name: String(o.name ?? ""),
      internal_description: String(
        o.internal_description ?? o.description ?? "",
      ),
      is_default: Boolean(o.is_default),
      member_client_ids,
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
  const defaultRate = data.tax_rates.find((r) => r.is_default) ?? null;
  const defaultGroup = data.tax_groups.find((g) => g.is_default) ?? null;

  return {
    tax_id_name: data.tax_id_name?.trim() ?? "",
    tax_id: data.tax_id?.trim() ?? "",
    default_tax_rate: defaultRate
      ? {
          ...(defaultRate.id != null ? { id: defaultRate.id } : {}),
          name: defaultRate.name.trim(),
          rate_percent: String(defaultRate.rate_percent ?? "0.0"),
          internal_description: (defaultRate.internal_description ?? "").trim(),
        }
      : null,
    default_tax_group: defaultGroup
      ? {
          ...(defaultGroup.id != null ? { id: defaultGroup.id } : {}),
          name: defaultGroup.name.trim(),
          internal_description: (defaultGroup.internal_description ?? "").trim(),
        }
      : null,
  };
}
