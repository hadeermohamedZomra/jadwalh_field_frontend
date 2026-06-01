import type { InvoiceListItem } from "@/modules/invoices/types";
import type { IntlShape } from "react-intl";

/** Subject or first product/service line for the card body. */
export function invoiceListCardServiceLine(
  inv: InvoiceListItem,
): string | undefined {
  const subject = inv.subject?.trim();
  if (subject) return subject;
  const first = inv.lineItems?.[0]?.title?.trim();
  return first || undefined;
}

/** List API `due_date` — payment term or due date, shown exactly as returned. */
export function invoiceListCardDateLine(
  inv: InvoiceListItem,
): string | undefined {
  const dueRaw = inv.due_date?.trim() ?? inv.dueDate?.trim();
  return dueRaw || undefined;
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
