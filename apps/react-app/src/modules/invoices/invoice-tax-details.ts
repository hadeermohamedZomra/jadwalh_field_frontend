import type { InvoiceTaxJson, InvoiceTaxJsonItem } from "@/modules/invoices/invoice-create-payload";
import { resolveTaxRatePercentFromTax } from "@/modules/invoices/invoice-financial-summary";
import {
  combinedTaxGroupRatePercent,
  resolveTaxGroupMemberClientIds,
} from "@/modules/settings/components/companyProfile/taxFormNormalize";
import type {
  CompanyTaxGroup,
  CompanyTaxRate,
} from "@/modules/settings/types";
import { roundMoney2 } from "@/modules/requests/components/addRequest/moneyRounding";

export interface InvoiceTaxCatalog {
  rates: CompanyTaxRate[];
  groups: CompanyTaxGroup[];
}

function findTaxGroup(
  catalog: InvoiceTaxCatalog,
  selectedTaxId: number,
): CompanyTaxGroup | undefined {
  return catalog.groups.find(
    (g) => g.id != null && Number(g.id) === Number(selectedTaxId),
  );
}

function findTaxRate(
  catalog: InvoiceTaxCatalog,
  selectedTaxId: number,
): CompanyTaxRate | undefined {
  return catalog.rates.find(
    (r) => r.id != null && Number(r.id) === Number(selectedTaxId),
  );
}

function resolveGroupMemberTaxIds(
  group: CompanyTaxGroup,
  rates: CompanyTaxRate[],
): number[] {
  if (group.member_tax_ids && group.member_tax_ids.length > 0) {
    return group.member_tax_ids;
  }
  return resolveTaxGroupMemberClientIds(group, rates)
    .map((cid) => rates.find((r) => r.client_id === cid)?.id)
    .filter((id): id is number => id != null);
}

function scaleSavedTaxJson(
  saved: InvoiceTaxJson,
  totalTaxAmount: number,
  taxRatePercent: number,
  taxRateName?: string,
): InvoiceTaxJson {
  const effectiveRate = taxRatePercent > 0 ? taxRatePercent : saved.rate;

  if (saved.is_group === 1 && saved.items && saved.items.length > 0) {
    const items: InvoiceTaxJsonItem[] = [];
    const baseTotal = saved.value > 0 ? saved.value : totalTaxAmount;
    const scale = baseTotal > 0 ? totalTaxAmount / baseTotal : 1;
    for (const item of saved.items) {
      items.push({
        ...item,
        value: roundMoney2(item.value * scale),
      });
    }
    return {
      ...saved,
      name: taxRateName?.trim() || saved.name,
      value: totalTaxAmount,
      rate: effectiveRate,
      items,
    };
  }

  return {
    ...saved,
    name: taxRateName?.trim() || saved.name,
    value: totalTaxAmount,
    rate: effectiveRate,
    items: [],
  };
}

function buildTaxJsonFromGroup(
  group: CompanyTaxGroup,
  rates: CompanyTaxRate[],
  totalTaxAmount: number,
  groupRatePercent: number,
): InvoiceTaxJson {
  const memberIds = resolveGroupMemberTaxIds(group, rates);
  const memberRates = memberIds
    .map((id) => rates.find((r) => r.id != null && Number(r.id) === Number(id)))
    .filter((r): r is CompanyTaxRate => r != null)
    .map((r) => ({
      id: Number(r.id),
      name: r.name?.trim() || String(r.id),
      rate: resolveTaxRatePercentFromTax(r),
    }));

  const rateSum =
    memberRates.reduce((sum, m) => sum + m.rate, 0) || groupRatePercent;

  const items: InvoiceTaxJsonItem[] = [];
  let allocated = 0;

  for (let i = 0; i < memberRates.length; i++) {
    const member = memberRates[i]!;
    const isLast = i === memberRates.length - 1;
    const value = isLast
      ? roundMoney2(totalTaxAmount - allocated)
      : rateSum > 0
        ? roundMoney2(totalTaxAmount * (member.rate / rateSum))
        : 0;
    allocated = roundMoney2(allocated + value);
    items.push({
      id: member.id,
      name: member.name,
      rate: member.rate,
      value,
    });
  }

  return {
    is_group: 1,
    id: Number(group.id),
    name: group.name?.trim() || String(group.id),
    rate: groupRatePercent,
    value: totalTaxAmount,
    items: items.length > 0 ? items : null,
  };
}

/**
 * Builds internal tax snapshot for POST/PUT (`tax_details` after `taxJsonToApiDetails`).
 */
export function buildInvoiceTaxJson(input: {
  selectedTaxId: number;
  catalog: InvoiceTaxCatalog;
  savedTaxJson?: InvoiceTaxJson | null;
  taxRatePercent: number;
  taxRateName?: string;
  totalTaxAmount: number;
}): InvoiceTaxJson | null {
  const {
    selectedTaxId,
    catalog,
    savedTaxJson,
    taxRatePercent,
    taxRateName,
    totalTaxAmount,
  } = input;

  if (selectedTaxId <= 0 || !Number.isFinite(totalTaxAmount) || totalTaxAmount < 0) {
    return null;
  }
  const normalizedTaxAmount = Math.max(0, totalTaxAmount);

  if (
    savedTaxJson != null &&
    Number(savedTaxJson.id) === selectedTaxId &&
    (savedTaxJson.rate > 0 || taxRatePercent > 0)
  ) {
    return scaleSavedTaxJson(
      savedTaxJson,
      normalizedTaxAmount,
      taxRatePercent,
      taxRateName,
    );
  }

  const group = findTaxGroup(catalog, selectedTaxId);
  if (group) {
    const groupRate =
      taxRatePercent > 0
        ? taxRatePercent
        : combinedTaxGroupRatePercent(group, catalog.rates);
    return buildTaxJsonFromGroup(
      group,
      catalog.rates,
      normalizedTaxAmount,
      groupRate,
    );
  }

  const rate = findTaxRate(catalog, selectedTaxId);
  if (rate) {
    const ratePercent =
      taxRatePercent > 0
        ? taxRatePercent
        : resolveTaxRatePercentFromTax(rate);
    return {
      is_group: 0,
      id: selectedTaxId,
      name: taxRateName?.trim() || rate.name?.trim() || String(selectedTaxId),
      value: normalizedTaxAmount,
      rate: ratePercent,
      items: [],
    };
  }

  if (taxRatePercent > 0) {
    return {
      is_group: 0,
      id: selectedTaxId,
      name: taxRateName?.trim() || String(selectedTaxId),
      value: normalizedTaxAmount,
      rate: taxRatePercent,
      items: [],
    };
  }

  return null;
}

/** Group tax rows for invoice form UI (member name, rate %, allocated amount). */
export function resolveInvoiceTaxGroupDisplayItems(input: {
  selectedTaxId: number;
  catalog: InvoiceTaxCatalog;
  savedTaxJson?: InvoiceTaxJson | null;
  taxRatePercent: number;
  taxRateName?: string;
  totalTaxAmount: number;
}): InvoiceTaxJsonItem[] {
  const { selectedTaxId, catalog } = input;
  if (selectedTaxId <= 0) return [];

  const group = findTaxGroup(catalog, selectedTaxId);
  if (!group) return [];

  const totalTaxAmount = Number.isFinite(input.totalTaxAmount)
    ? Math.max(0, input.totalTaxAmount)
    : 0;

  const taxJson = buildInvoiceTaxJson({
    selectedTaxId,
    catalog,
    savedTaxJson: input.savedTaxJson,
    taxRatePercent: input.taxRatePercent,
    taxRateName: input.taxRateName,
    totalTaxAmount,
  });

  if (taxJson?.is_group === 1 && taxJson.items?.length) {
    return taxJson.items;
  }

  const memberIds = resolveGroupMemberTaxIds(group, catalog.rates);
  return memberIds
    .map((id) =>
      catalog.rates.find((r) => r.id != null && Number(r.id) === Number(id)),
    )
    .filter((r): r is CompanyTaxRate => r != null)
    .map((r) => ({
      id: Number(r.id),
      name: r.name?.trim() || String(r.id),
      rate: resolveTaxRatePercentFromTax(r),
      value: 0,
    }));
}
