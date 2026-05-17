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
