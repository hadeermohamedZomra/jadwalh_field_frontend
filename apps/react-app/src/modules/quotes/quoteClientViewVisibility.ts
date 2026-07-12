export type QuoteClientViewVisibilityKey =
  | "quantities"
  | "unitPrices"
  | "lineTotals"
  | "quoteTotals";

export interface QuoteClientViewVisibility {
  quantities: boolean;
  unitPrices: boolean;
  lineTotals: boolean;
  quoteTotals: boolean;
}

export const DEFAULT_QUOTE_CLIENT_VIEW_VISIBILITY: QuoteClientViewVisibility = {
  quantities: true,
  unitPrices: true,
  lineTotals: true,
  quoteTotals: true,
};

export interface QuoteClientHubVisibilityApi {
  quantities: boolean;
  unit_prices: boolean;
  line_item_totals: boolean;
  quote_total: boolean;
}

function pickBoolFromApi(v: unknown, fallback: boolean): boolean {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1") return true;
  if (v === 0 || v === "0") return false;
  return fallback;
}

export function parseQuoteClientViewVisibilityFromRaw(
  raw: unknown,
): QuoteClientViewVisibility | null {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const o = raw as Record<string, unknown>;
  const d = DEFAULT_QUOTE_CLIENT_VIEW_VISIBILITY;
  return {
    quantities: pickBoolFromApi(o.quantities, d.quantities),
    unitPrices: pickBoolFromApi(o.unit_prices ?? o.unitPrices, d.unitPrices),
    lineTotals: pickBoolFromApi(
      o.line_item_totals ?? o.lineTotals,
      d.lineTotals,
    ),
    quoteTotals: pickBoolFromApi(
      o.quote_total ?? o.quoteTotals,
      d.quoteTotals,
    ),
  };
}

export function quoteClientViewVisibilityToApiPayload(
  view: QuoteClientViewVisibility,
): QuoteClientHubVisibilityApi {
  return {
    quantities: view.quantities,
    unit_prices: view.unitPrices,
    line_item_totals: view.lineTotals,
    quote_total: view.quoteTotals,
  };
}
