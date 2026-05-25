import type { InvoiceListItem } from "@/modules/invoices/types";
import {
  apiDateStringToIsoDate,
  formatDateWithRegionalPattern,
} from "@/utils/date";
import type { IntlShape } from "react-intl";

const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function isIsoDateOnly(value: string): boolean {
  return ISO_DATE_ONLY.test(value.trim());
}

/** Subject or first product/service line for the card body. */
export function invoiceListCardServiceLine(
  inv: InvoiceListItem,
): string | undefined {
  const subject = inv.subject?.trim();
  if (subject) return subject;
  const first = inv.lineItems?.[0]?.title?.trim();
  return first || undefined;
}

/** Due date (regional format), or payment term alone when no concrete due date. */
export function invoiceListCardDateLine(
  inv: InvoiceListItem,
  intl: IntlShape,
  options?: {
    dateFormat?: string;
    locale?: "en" | "ar";
  },
): string | undefined {
  const locale = options?.locale === "ar" ? "ar" : "en";
  const term =
    inv.paymentTerms?.trim() ||
    inv.paymentTermLabel?.trim() ||
    undefined;
  if (term) {
    return term;
  }

  const dueRaw = inv.dueDate?.trim();
  if (dueRaw) {
    const iso = isIsoDateOnly(dueRaw) ? dueRaw : apiDateStringToIsoDate(dueRaw);
    if (iso) {
      const display = formatDateWithRegionalPattern(
        new Date(`${iso}T00:00:00`),
        options?.dateFormat,
        locale,
      );
      return `${intl.formatMessage({ id: "invoices.dueLabel" })} ${display}`;
    }
    return dueRaw;
  }

  return undefined;
}

/** Top-right balance e.g. `900.00 SAR` (API `balance` or computed). */
export function formatInvoiceListBalanceRemain(
  inv: InvoiceListItem,
  intl: IntlShape,
  currencyCode: string,
): string | undefined {
  const preformatted = inv.balanceDisplay?.trim();
  if (preformatted) return preformatted;

  const currency =
    currencyCode?.trim() ||
    intl.formatMessage({ id: "jobs.currencySar" });

  const amount = inv.balanceAmount ?? inv.totalAmount;
  if (amount == null || !Number.isFinite(amount)) {
    return undefined;
  }

  const formatted = intl.formatNumber(amount, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${currency}`;
}

export function formatInvoiceListClientName(
  inv: InvoiceListItem,
): string {
  const clientName = inv.clientName.trim();
  if (!clientName) return "";
  return inv.clientTitle ? `${inv.clientTitle} ${clientName}` : clientName;
}
