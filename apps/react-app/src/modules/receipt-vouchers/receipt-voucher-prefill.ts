import type { InvoiceListItem } from "../invoices/types";
import { generateAllocationRowId, roundMoney2 } from "./allocation";
import type { ReceiptVoucherAllocationRow } from "./types";

/**
 * Deterministic invoice → receipt voucher prefill mapping used when arriving
 * at the create form via `from_invoice_id` (invoice details → Collect Payment).
 *
 * The balance drives both the voucher amount and the seeded row's distributed
 * amount. A zero/invalid balance still produces a zero prefill so the form
 * always loads.
 */

export function resolveSourceInvoiceBalance(invoice: InvoiceListItem): number {
  const balance = invoice.balanceAmount;
  if (typeof balance !== "number" || !Number.isFinite(balance)) return 0;
  return roundMoney2(Math.max(0, balance));
}

export function buildAllocationRowForInvoice(
  invoice: InvoiceListItem,
  distributedAmount: number,
): ReceiptVoucherAllocationRow {
  return {
    rowId: generateAllocationRowId(),
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumberDisplay || `#${invoice.id}`,
    invoiceTitle: invoice.subject?.trim() || invoice.invoiceTitle,
    invoiceTotal: invoice.totalAmount ?? 0,
    issueDate: invoice.issue_date ?? invoice.issueDate ?? null,
    invoiceBalance: resolveSourceInvoiceBalance(invoice),
    distributedAmount: roundMoney2(distributedAmount),
  };
}

export interface InvoiceVoucherPrefill {
  clientId: string;
  voucherAmount: string;
  rows: ReceiptVoucherAllocationRow[];
}

export function buildInvoiceVoucherPrefill(
  invoice: InvoiceListItem,
): InvoiceVoucherPrefill {
  const balance = resolveSourceInvoiceBalance(invoice);

  return {
    clientId:
      invoice.clientId != null && invoice.clientId > 0
        ? String(invoice.clientId)
        : "",
    voucherAmount: String(balance),
    rows:
      invoice.id > 0
        ? [buildAllocationRowForInvoice(invoice, balance)]
        : [],
  };
}