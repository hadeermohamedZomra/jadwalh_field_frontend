import type { IntlShape } from "react-intl";
import type { QuoteListItem } from "./types";
import type { ProfileCurrencyValue } from "@/services/types";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

export function quoteListCardPropertyLine(
  quote: QuoteListItem,
  intl: IntlShape,
): string | undefined {
  const lines =
    quote.addressLines?.map((line) => line.trim()).filter(Boolean) ?? [];
  if (lines.length > 1) {
    return intl.formatMessage(
      { id: "jobs.addressCountMany" },
      { count: lines.length },
    );
  }
  if (lines.length === 1) return lines[0];
  const line = quote.propertyLine?.trim();
  return line || undefined;
}

/** Top-right amount — API `balance` string first, then total fallbacks. */
export function formatQuoteListTotalAmount(
  quote: QuoteListItem,
  intl: IntlShape,
  currency: ProfileCurrencyValue,
): string | undefined {
  const balanceDisplay = quote.balanceDisplay?.trim();
  if (balanceDisplay) return balanceDisplay;

  if (quote.balanceAmount != null && Number.isFinite(quote.balanceAmount)) {
    return formatAmountWithProfileCurrency(
      Number(quote.balanceAmount),
      intl,
      currency,
    );
  }

  const totalDisplay = quote.totalDisplay?.trim();
  if (totalDisplay) return totalDisplay;

  if (
    quote.totalAmount != null &&
    Number.isFinite(Number(quote.totalAmount))
  ) {
    return formatAmountWithProfileCurrency(
      Number(quote.totalAmount),
      intl,
      currency,
    );
  }

  return undefined;
}

/** Creation date exactly as returned by the list API (no client formatting). */
export function quoteListCardCreatedDateLine(
  quote: QuoteListItem,
): string | undefined {
  const raw = quote.createdDate?.trim() ?? quote.createdAt?.trim() ?? "";
  return raw || undefined;
}
