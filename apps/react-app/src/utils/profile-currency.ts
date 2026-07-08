import type { ProfileCurrencyValue } from "@/services/types";
import { getLangState } from "@/store/lang.slice";
import { getProfileData } from "@/store/profile.slice";
import { store } from "@/store/store";
import type { IntlShape } from "react-intl";

function resolveLocale(locale?: string): string {
  return locale ?? getLangState(store.getState()).lang ?? "ar";
}

export function normalizeProfileCurrency(
  currency: ProfileCurrencyValue | null | undefined,
): { code: string; symbol: string } | null {
  if (currency == null) return null;
  if (typeof currency === "string") {
    const trimmed = currency.trim();
    return trimmed ? { code: trimmed, symbol: trimmed } : null;
  }
  const code = currency.code?.trim() ?? "";
  const symbol = currency.symbol?.trim() ?? "";
  if (!code && !symbol) return null;
  return { code, symbol };
}

/** Uses `code` for English and `symbol` for Arabic (legacy string values work for both). */
export function resolveProfileCurrencyDisplay(
  currency: ProfileCurrencyValue | null | undefined,
  locale?: string,
  fallback = "",
): string {
  const normalized = normalizeProfileCurrency(currency);
  if (!normalized) return fallback.trim();
  const isArabic = resolveLocale(locale).startsWith("ar");
  if (isArabic) {
    return normalized.symbol || normalized.code || fallback.trim();
  }
  return normalized.code || normalized.symbol || fallback.trim();
}

export function getProfileCurrencyCode(
  fallbackCurrency: ProfileCurrencyValue = "",
  locale?: string,
): string {
  const profileCurrency = getProfileData(store.getState()).currency;
  const source =
    normalizeProfileCurrency(profileCurrency) != null
      ? profileCurrency
      : fallbackCurrency;
  const fallbackText =
    typeof fallbackCurrency === "string" ? fallbackCurrency.trim() : "";
  return resolveProfileCurrencyDisplay(source, locale, fallbackText);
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
  fallbackCurrency: ProfileCurrencyValue = "",
  fractionDigits = 2,
  localeOverride?: string,
): string {
  const formatted = formatNumberAmount(intl, amount, fractionDigits);
  const locale = localeOverride ?? intl.locale;
  const currency = getProfileCurrencyCode(fallbackCurrency, locale);
  return currency ? `${formatted} ${currency}` : formatted;
}

/** Non-intl formatter (en-US grouping) for legacy `formatCurrency` call sites. */
export function formatCurrencyWithProfile(
  value: number,
  fallbackCurrency: ProfileCurrencyValue = "",
): string {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  const currency = getProfileCurrencyCode(
    fallbackCurrency,
    getLangState(store.getState()).lang,
  );
  return currency ? `${formatted} ${currency}` : formatted;
}
