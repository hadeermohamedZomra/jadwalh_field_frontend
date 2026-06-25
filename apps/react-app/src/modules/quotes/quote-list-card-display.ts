import type { IntlShape } from "react-intl";
import type { QuoteListItem } from "./types";
import type { ProfileCurrencyValue } from "@/services/types";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";
import {
  apiDateStringToIsoDate,
  formatDateWithRegionalPattern,
} from "@/utils/date";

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

export function formatQuoteListTotalAmount(
  quote: QuoteListItem,
  intl: IntlShape,
  currency: ProfileCurrencyValue,
): string | undefined {
  const display = quote.totalDisplay?.trim();
  if (display) return display;

  if (
    quote.totalAmount == null ||
    !Number.isFinite(Number(quote.totalAmount))
  ) {
    return undefined;
  }

  return formatAmountWithProfileCurrency(
    Number(quote.totalAmount),
    intl,
    currency,
  );
}

export function quoteListCardCreatedDateLine(
  quote: QuoteListItem,
  dateFormat: string | undefined,
  locale: "en" | "ar",
): string | undefined {
  const raw = quote.createdDate?.trim() ?? quote.createdAt?.trim() ?? "";
  if (!raw) return undefined;

  const iso = apiDateStringToIsoDate(raw);
  if (iso) {
    return formatDateWithRegionalPattern(
      new Date(`${iso}T12:00:00`),
      dateFormat,
      locale,
    );
  }
  return raw;
}
