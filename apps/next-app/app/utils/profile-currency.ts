import type { IntlShape } from "react-intl";

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatAmountWithProfileCurrency(
  amount: number,
  intl: IntlShape,
  fallbackCurrency?: { code?: string; symbol?: string } | string | null,
): string {
  const formatted = intl.formatNumber(amount, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  let suffix = "";
  if (typeof fallbackCurrency === "string") {
    suffix = fallbackCurrency.trim();
  } else if (fallbackCurrency && typeof fallbackCurrency === "object") {
    const isArabic = intl.locale.startsWith("ar");
    suffix = (isArabic ? fallbackCurrency.symbol : fallbackCurrency.code)?.trim() ?? "";
  }
  return suffix ? `${formatted} ${suffix}` : formatted;
}
