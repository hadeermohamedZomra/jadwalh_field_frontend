import { InvoiceListFilterStatusId } from "./invoice-list-filters";
import { resolveInvoiceListFilterStatusKey } from "./invoice-list-status";

/**
 * Backend `InvoiceActionEnum` for POST `…/member/invoices/{invoice}/action` (`{ action: number }`).
 * Send invoice stays on POST `…/send`.
 */
export const InvoiceDetailActionKey = {
  CollectPayment: 1,
  CloseWithPayment: 2,
  CloseBadDebt: 3,
  CloseWithoutPayment: 4,
  ReopenInvoice: 5,
  UnmarkBadDebt: 6,
  CancelInvoice: 7,
} as const;

export type InvoiceDetailActionKeyValue =
  (typeof InvoiceDetailActionKey)[keyof typeof InvoiceDetailActionKey];

export function getInvoiceActionSuccessMessageId(
  action: InvoiceDetailActionKeyValue,
): string {
  switch (action) {
    case InvoiceDetailActionKey.CloseWithPayment:
    case InvoiceDetailActionKey.CloseBadDebt:
    case InvoiceDetailActionKey.CloseWithoutPayment:
      return "invoices.detail.closeSuccess";
    case InvoiceDetailActionKey.CollectPayment:
      return "invoices.detail.collectPaymentSuccess";
    case InvoiceDetailActionKey.ReopenInvoice:
    case InvoiceDetailActionKey.UnmarkBadDebt:
      return "changedSuccessfully";
    case InvoiceDetailActionKey.CancelInvoice:
      return "invoices.detail.cancelInvoiceSuccess";
    default:
      return "changedSuccessfully";
  }
}

export function getInvoiceActionKeyForPrimaryAction(
  actionId: InvoiceDetailPrimaryActionId,
): InvoiceDetailActionKeyValue | null {
  switch (actionId) {
    case "collect_payment":
      return InvoiceDetailActionKey.CollectPayment;
    case "reopen_invoice":
      return InvoiceDetailActionKey.ReopenInvoice;
    case "unmark_bad_debt":
      return InvoiceDetailActionKey.UnmarkBadDebt;
    case "cancel_invoice":
      return InvoiceDetailActionKey.CancelInvoice;
    default:
      return null;
  }
}

/** Detail header action groups (list-filter status ids 1–5). */
export type InvoiceDetailActionGroup =
  | "draft"
  | "awaiting_payment"
  | "paid"
  | "bad_debt"
  | "verified"
  | "canceled"
  | "partially_paid"
  | "unknown";

export type InvoiceDetailPrimaryActionId =
  | "send_invoice"
  | "collect_payment"
  | "reopen_invoice"
  | "unmark_bad_debt"
  | "cancel_invoice";

export interface InvoiceDetailPrimaryActionConfig {
  id: InvoiceDetailPrimaryActionId;
  labelKey: string;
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
    case InvoiceListFilterStatusId.Canceled:
      return "canceled";
    case InvoiceListFilterStatusId.PartiallyPaid:
      return "partially_paid";
    case InvoiceListFilterStatusId.Verified:
      return "verified";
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
    case "verified":
      return {
        id: "cancel_invoice",
        labelKey: "invoices.detail.cancelInvoice",
      };
    case "partially_paid":
      return {
        id: "cancel_invoice",
        labelKey: "invoices.detail.cancelInvoice",
      };
    default:
      return null;
  }
}

export function shouldShowSendInvoiceEmailInMoreMenu(
  group: InvoiceDetailActionGroup,
): boolean {
  return group === "awaiting_payment" || group === "paid" || group === "partially_paid" || group === "verified";
}

/** Close invoice appears in the more menu for every known invoice status. */
export function shouldShowCloseInvoiceInMoreMenu(
  group: InvoiceDetailActionGroup,
): boolean {
  return (
    group !== "unknown" &&
    group !== "bad_debt" &&
    group !== "paid" &&
    group !== "partially_paid" &&
    group !== "verified"
  );
}

export function shouldShowDeleteOrEditInMoreMenu(
  group: InvoiceDetailActionGroup,
): boolean {
  return (
    group !== "unknown" &&
    group !== "paid" &&
    group !== "partially_paid" &&
    group !== "verified"
  );
}

export function shouldShowCancelInvoiceInMoreMenu(
  group: InvoiceDetailActionGroup,
): boolean {
  return (
    group !== "unknown" &&
    (group === "paid" || group === "partially_paid" || group === "verified")
  );
}
