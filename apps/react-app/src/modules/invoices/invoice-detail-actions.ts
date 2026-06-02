import { InvoiceListFilterStatusId } from "./invoice-list-filters";
import { resolveInvoiceListFilterStatusKey } from "./invoice-list-status";

/** Detail header action groups (list-filter status ids 1–5). */
export type InvoiceDetailActionGroup =
  | "draft"
  | "awaiting_payment"
  | "paid"
  | "bad_debt"
  | "unknown";

export type InvoiceDetailPrimaryActionId =
  | "send_invoice"
  | "collect_payment"
  | "reopen_invoice"
  | "unmark_bad_debt";

export interface InvoiceDetailPrimaryActionConfig {
  id: InvoiceDetailPrimaryActionId;
  labelKey: string;
}

const AWAITING_PAYMENT_TARGET_STATUS = InvoiceListFilterStatusId.AwaitingNotDue;

export function getAwaitingPaymentStatusForReopen(): number {
  return AWAITING_PAYMENT_TARGET_STATUS;
}

export function listFilterStatusKeyToDetailActionGroup(
  listStatusKey: number,
): InvoiceDetailActionGroup {
  switch (listStatusKey) {
    case InvoiceListFilterStatusId.Draft:
      return "draft";
    case InvoiceListFilterStatusId.AwaitingPastDue:
    case InvoiceListFilterStatusId.AwaitingNotDue:
      return "awaiting_payment";
    case InvoiceListFilterStatusId.Paid:
      return "paid";
    case InvoiceListFilterStatusId.BadDebt:
      return "bad_debt";
    default:
      return "unknown";
  }
}

/**
 * Maps invoice status (list-filter ids 1–5) to header action group.
 * Status key 5 is always bad debt (not legacy record "paid").
 */
export function resolveInvoiceDetailActionGroup(
  statusKey: number,
  statusLabel?: string,
): InvoiceDetailActionGroup {
  const listStatusKey = resolveInvoiceListFilterStatusKey({
    status_key: statusKey,
    status_value: statusLabel,
  });
  return listFilterStatusKeyToDetailActionGroup(listStatusKey);
}

export function getInvoiceDetailPrimaryAction(
  group: InvoiceDetailActionGroup,
): InvoiceDetailPrimaryActionConfig | null {
  switch (group) {
    case "draft":
      return {
        id: "send_invoice",
        labelKey: "invoices.list.sendInvoice",
      };
    case "awaiting_payment":
      return {
        id: "collect_payment",
        labelKey: "invoices.detail.collectPayment",
      };
    case "paid":
      return {
        id: "reopen_invoice",
        labelKey: "invoices.detail.reopenInvoice",
      };
    case "bad_debt":
      return {
        id: "unmark_bad_debt",
        labelKey: "invoices.detail.unmarkBadDebt",
      };
    default:
      return null;
  }
}

export function shouldShowSendInvoiceEmailInMoreMenu(
  group: InvoiceDetailActionGroup,
): boolean {
  return group === "awaiting_payment" || group === "paid" || group === "bad_debt";
}

/** Close invoice is hidden for paid and bad debt statuses. */
export function shouldShowCloseInvoiceInMoreMenu(
  group: InvoiceDetailActionGroup,
): boolean {
  return group === "draft" || group === "awaiting_payment";
}
