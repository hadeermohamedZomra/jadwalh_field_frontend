export type ClientViewVisibilityKey =
  | "quantities"
  | "unitPrices"
  | "lineTotals"
  | "accountBalance"
  | "lateStamp";

export interface ClientViewVisibility {
  quantities: boolean;
  unitPrices: boolean;
  lineTotals: boolean;
  accountBalance: boolean;
  lateStamp: boolean;
}

/** Default visibility when API / invoice row omits `clientHubVisibility`. */
export const DEFAULT_CLIENT_VIEW_VISIBILITY: ClientViewVisibility = {
  quantities: true,
  unitPrices: true,
  lineTotals: true,
  accountBalance: true,
  lateStamp: true,
};

/** POST/PUT `client_view` body (snake_case keys). */
export interface ClientHubVisibilityApi {
  quantities: boolean;
  unit_prices: boolean;
  line_item_totals: boolean;
  account_balance: boolean;
  late_stamp: boolean;
}

function pickBoolFromApi(v: unknown, fallback: boolean): boolean {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1") return true;
  if (v === 0 || v === "0") return false;
  return fallback;
}

export function parseClientHubVisibilityFromRaw(
  raw: unknown,
): ClientViewVisibility | null {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const o = raw as Record<string, unknown>;
  const d = DEFAULT_CLIENT_VIEW_VISIBILITY;
  return {
    quantities: pickBoolFromApi(o.quantities, d.quantities),
    unitPrices: pickBoolFromApi(
      o.unit_prices ?? o.unitPrices,
      d.unitPrices,
    ),
    lineTotals: pickBoolFromApi(
      o.line_item_totals ?? o.lineTotals,
      d.lineTotals,
    ),
    accountBalance: pickBoolFromApi(
      o.account_balance ?? o.accountBalance,
      d.accountBalance,
    ),
    lateStamp: pickBoolFromApi(o.late_stamp ?? o.lateStamp, d.lateStamp),
  };
}

export function clientViewVisibilityToApiPayload(
  view: ClientViewVisibility,
): ClientHubVisibilityApi {
  return {
    quantities: view.quantities,
    unit_prices: view.unitPrices,
    line_item_totals: view.lineTotals,
    account_balance: view.accountBalance,
    late_stamp: view.lateStamp,
  };
}
