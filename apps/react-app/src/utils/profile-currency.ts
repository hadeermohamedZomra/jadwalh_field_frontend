import { getProfileData } from "@/store/profile.slice";
import { store } from "@/store/store";
import type { IntlShape } from "react-intl";

export function getProfileCurrencyCode(fallbackCurrencyCode = ""): string {
  return (
    getProfileData(store.getState()).currency?.trim() ||
    fallbackCurrencyCode.trim() ||
    ""
  );
}

export function formatNumberAmount(
  intl: IntlShape,
  amount: number,
  fractionDigits = 2,
): string {
  return intl.formatNumber(amount, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

export function formatAmountWithProfileCurrency(
  amount: number,
  intl: IntlShape,
  fallbackCurrencyCode = "",
  fractionDigits = 2,
): string {
  const formatted = formatNumberAmount(intl, amount, fractionDigits);
  const currency = getProfileCurrencyCode(fallbackCurrencyCode);
  return currency ? `${formatted} ${currency}` : formatted;
}

/** Non-intl formatter (en-US grouping) for legacy `formatCurrency` call sites. */
export function formatCurrencyWithProfile(
  value: number,
  fallbackCurrencyCode = "",
): string {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  const currency = getProfileCurrencyCode(fallbackCurrencyCode);
  return currency ? `${formatted} ${currency}` : formatted;
}
