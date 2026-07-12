export type QuoteClientViewVisibilityKey =
  | "quantities"
  | "unitPrices"
  | "quoteTotals"
  | "totals";

export interface QuoteClientViewVisibility {
  quantities: boolean;
  unitPrices: boolean;
  quoteTotals: boolean;
  totals: boolean;
}

export const DEFAULT_QUOTE_CLIENT_VIEW_VISIBILITY: QuoteClientViewVisibility = {
  quantities: true,
  unitPrices: true,
  quoteTotals: true,
  totals: true,
};

export interface QuoteClientHubVisibilityApi {
  quantities: boolean;
  unit_prices: boolean;
  quote_total: boolean;
  totals: boolean;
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
    quoteTotals: pickBoolFromApi(
      o.quote_total ?? o.quoteTotals,
      d.quoteTotals,
    ),
    totals: pickBoolFromApi(o.totals, d.totals),
  };
}

export function quoteClientViewVisibilityToApiPayload(
  view: QuoteClientViewVisibility,
): QuoteClientHubVisibilityApi {
  return {
    quantities: view.quantities,
    unit_prices: view.unitPrices,
    quote_total: view.quoteTotals,
    totals: view.totals,
  };
}
