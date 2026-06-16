import type { InvoiceListItem } from "@/modules/invoices/types";
import {
  apiDateStringToIsoDate,
  formatDateWithRegionalPattern,
} from "@/utils/date";
import type { IntlShape } from "react-intl";

/** List card property line — one address, or a count when multiple. */
export function invoiceListCardPropertyLine(
  inv: InvoiceListItem,
  intl: IntlShape,
): string | undefined {
  const lines = inv.addressLines?.map((line) => line.trim()).filter(Boolean) ?? [];
  if (lines.length > 1) {
    return intl.formatMessage(
      { id: "jobs.addressCountMany" },
      { count: lines.length },
    );
  }
  if (lines.length === 1) return lines[0];
  const line = inv.propertyLine?.trim();
  return line || undefined;
}

/** Detail view — each address on its own line (no joining). */
export function invoiceDetailAddressLines(inv: InvoiceListItem): string[] {
  const lines = inv.addressLines?.map((line) => line.trim()).filter(Boolean) ?? [];
  if (lines.length > 0) return lines;
  const single = inv.propertyLine?.trim();
  return single ? [single] : [];
}

/**
 * Footer schedule line: formatted due date when present, otherwise payment term.
 */
export function invoiceListCardScheduleLine(
  inv: InvoiceListItem,
  dateFormat: string | undefined,
  locale: "en" | "ar",
): string | undefined {
  const dueRaw = inv.due_date?.trim() ?? inv.dueDate?.trim();
  if (dueRaw) {
    const iso = apiDateStringToIsoDate(dueRaw);
    if (iso) {
      return formatDateWithRegionalPattern(
        new Date(`${iso}T12:00:00`),
        dateFormat,
        locale,
      );
    }
    return dueRaw;
  }

  const paymentTerm =
    inv.payment_name?.trim() ??
    inv.paymentTerms?.trim() ??
    inv.paymentTermLabel?.trim();
  return paymentTerm || undefined;
}

function resolveInvoiceListCurrency(
  inv: InvoiceListItem,
  intl: IntlShape,
  currencyCode: string,
): string {
  for (const display of [inv.totalDisplay, inv.balanceDisplay]) {
    const fromDisplay = display?.trim();
    if (fromDisplay) {
      const match = fromDisplay.match(/\s([A-Za-z]{3,})\s*$/);
      if (match?.[1]) return match[1];
    }
  }
  return currencyCode?.trim() || intl.formatMessage({ id: "jobs.currencySar" });
}

function resolveInvoiceListBalanceValue(
  inv: InvoiceListItem,
): number | undefined {
  const amount = inv.balanceAmount;
  if (amount == null || !Number.isFinite(amount)) {
    return undefined;
  }
  return amount;
}

function resolveInvoiceListTotalValue(
  inv: InvoiceListItem,
): number | undefined {
  const amount = inv.totalAmount ?? inv.invoiceTotalRowAmount;
  if (amount == null || !Number.isFinite(amount)) {
    return undefined;
  }
  return amount;
}

function formatInvoiceListMoneyAmount(
  amount: number,
  inv: InvoiceListItem,
  intl: IntlShape,
  currencyCode: string,
): string {
  const currency = resolveInvoiceListCurrency(inv, intl, currencyCode);
  const formatted = intl.formatNumber(amount, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${currency}`;
}

/** Top-right balance e.g. `1,072.00 SAR` (API `balance` or computed). */
export function formatInvoiceListBalanceAmount(
  inv: InvoiceListItem,
  intl: IntlShape,
  currencyCode: string,
): string | undefined {
  const preformatted = inv.balanceDisplay?.trim();
  if (preformatted) return preformatted;

  const amount = resolveInvoiceListBalanceValue(inv);
  if (amount == null) return undefined;

  return formatInvoiceListMoneyAmount(amount, inv, intl, currencyCode);
}

/** List card total e.g. `280.00 SAR` — uses API string when provided. */
export function formatInvoiceListTotalAmount(
  inv: InvoiceListItem,
  intl: IntlShape,
  currencyCode: string,
): string | undefined {
  const preformatted = inv.totalDisplay?.trim();
  if (preformatted) return preformatted;

  const amount = resolveInvoiceListTotalValue(inv);
  if (amount == null) return undefined;

  return formatInvoiceListMoneyAmount(amount, inv, intl, currencyCode);
}

export function formatInvoiceListClientName(inv: InvoiceListItem): string {
  const clientName = inv.clientName.trim();
  if (!clientName) return "";
  const titleKey = inv.clientTitleKey ?? 0;
  const title =
    titleKey !== 0
      ? (inv.clientTitle?.trim() ?? "")
      : "";
  return title ? `${title} ${clientName}` : clientName;
}

/** @deprecated Use {@link invoiceListCardPropertyLine}. */
export function invoiceListCardServiceLine(
  inv: InvoiceListItem,
): string | undefined {
  return inv.propertyLine?.trim() || undefined;
}

/** @deprecated Use {@link invoiceListCardScheduleLine}. */
export function invoiceListCardDateLine(
  inv: InvoiceListItem,
): string | undefined {
  const dueRaw = inv.due_date?.trim() ?? inv.dueDate?.trim();
  if (dueRaw) return dueRaw;
  return (
    inv.payment_name?.trim() ??
    inv.paymentTerms?.trim() ??
    inv.paymentTermLabel?.trim() ??
    undefined
  );
}

/** @deprecated Use {@link formatInvoiceListBalanceAmount}. */
export function formatInvoiceListBalanceRemain(
  inv: InvoiceListItem,
  intl: IntlShape,
  currencyCode: string,
): string | undefined {
  return formatInvoiceListBalanceAmount(inv, intl, currencyCode);
}
