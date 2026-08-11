import { InvoiceListFilterStatusId } from "./invoice-list-filters";
import { InvoiceRecordStatusKey } from "./invoice-status";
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

export type InvoiceDetailMoreActionId =
  | "send_invoice"
  | "create_similar"
  | "download_pdf"
  | "edit"
  | "delete"
  | "cancel_invoice"
  | "collect_payment";

export type InvoiceDetailPrimaryActionId =
  | "collect_payment"
  | "download_pdf"
  | "create_similar";

export interface InvoiceDetailActionConfig {
  id: InvoiceDetailMoreActionId | InvoiceDetailPrimaryActionId;
  labelKey: string;
}

export interface InvoiceDetailPrimaryActionConfig
  extends InvoiceDetailActionConfig {
  id: InvoiceDetailPrimaryActionId;
}

export interface InvoiceDetailMoreActionConfig
  extends InvoiceDetailActionConfig {
  id: InvoiceDetailMoreActionId;
}

export interface InvoiceDetailActionGroup {
  primaryAction: InvoiceDetailPrimaryActionConfig | null;
  moreActions: InvoiceDetailMoreActionConfig[];
}

/** Detail header action groups (`invoice_status_enum` ids 1–6). */
export type InvoiceDetailActionGroupKey =
  | "draft"
  | "paid"
  | "bad_debt"
  | "verified"
  | "partially_paid"
  | "canceled"
  | "awaiting_payment"
  | "unknown";

function action(
  id: InvoiceDetailMoreActionId | InvoiceDetailPrimaryActionId,
  labelKey: string,
): InvoiceDetailActionConfig {
  return { id, labelKey };
}

const SEND_INVOICE = action(
  "send_invoice",
  "invoices.list.sendInvoice",
) as InvoiceDetailMoreActionConfig;
const CREATE_SIMILAR = action(
  "create_similar",
  "invoices.detail.createSimilar",
) as InvoiceDetailMoreActionConfig;
const DOWNLOAD_PDF = action(
  "download_pdf",
  "invoices.detail.downloadPdf",
) as InvoiceDetailMoreActionConfig;
const EDIT = action("edit", "invoices.detail.edit") as InvoiceDetailMoreActionConfig;
const DELETE = action(
  "delete",
  "invoices.detail.delete",
) as InvoiceDetailMoreActionConfig;
const CANCEL_INVOICE = action(
  "cancel_invoice",
  "invoices.detail.cancelInvoice",
) as InvoiceDetailMoreActionConfig;

const COLLECT_PAYMENT_PRIMARY: InvoiceDetailPrimaryActionConfig = {
  id: "collect_payment",
  labelKey: "invoices.detail.collectPayment",
};
const DOWNLOAD_PDF_PRIMARY: InvoiceDetailPrimaryActionConfig = {
  id: "download_pdf",
  labelKey: "invoices.detail.downloadPdf",
};
const CREATE_SIMILAR_PRIMARY: InvoiceDetailPrimaryActionConfig = {
  id: "create_similar",
  labelKey: "invoices.detail.createSimilar",
};

const ACTION_GROUPS: Record<
  InvoiceDetailActionGroupKey,
  InvoiceDetailActionGroup
> = {
  draft: {
    primaryAction: COLLECT_PAYMENT_PRIMARY,
    moreActions: [
      SEND_INVOICE,
      CREATE_SIMILAR,
      DOWNLOAD_PDF,
      EDIT,
      DELETE,
    ],
  },
  paid: {
    primaryAction: DOWNLOAD_PDF_PRIMARY,
    moreActions: [SEND_INVOICE, CREATE_SIMILAR, CANCEL_INVOICE],
  },
  partially_paid: {
    primaryAction: COLLECT_PAYMENT_PRIMARY,
    moreActions: [
      SEND_INVOICE,
      CREATE_SIMILAR,
      DOWNLOAD_PDF,
      CANCEL_INVOICE,
    ],
  },
  verified: {
    primaryAction: COLLECT_PAYMENT_PRIMARY,
    moreActions: [
      SEND_INVOICE,
      CREATE_SIMILAR,
      DOWNLOAD_PDF,
      CANCEL_INVOICE,
    ],
  },
  canceled: {
    primaryAction: CREATE_SIMILAR_PRIMARY,
    moreActions: [SEND_INVOICE, DOWNLOAD_PDF],
  },
  bad_debt: {
    primaryAction: null,
    moreActions: [SEND_INVOICE, CREATE_SIMILAR, DOWNLOAD_PDF],
  },
  awaiting_payment: {
    primaryAction: COLLECT_PAYMENT_PRIMARY,
    moreActions: [
      SEND_INVOICE,
      CREATE_SIMILAR,
      DOWNLOAD_PDF,
      CANCEL_INVOICE,
    ],
  },
  unknown: {
    primaryAction: null,
    moreActions: [],
  },
};

export function getInvoiceActionKeyForPrimaryAction(
  actionId: InvoiceDetailPrimaryActionId,
): InvoiceDetailActionKeyValue | null {
  if (actionId === "collect_payment") {
    return InvoiceDetailActionKey.CollectPayment;
  }
  return null;
}

export function getInvoiceActionKeyForMoreAction(
  actionId: InvoiceDetailMoreActionId,
): InvoiceDetailActionKeyValue | null {
  if (actionId === "collect_payment") {
    return InvoiceDetailActionKey.CollectPayment;
  }
  return null;
}

export function listFilterStatusKeyToDetailActionGroup(
  listStatusKey: number,
): InvoiceDetailActionGroupKey {
  switch (listStatusKey) {
    case InvoiceListFilterStatusId.Draft:
    case InvoiceRecordStatusKey.Draft:
      return "draft";
    case InvoiceListFilterStatusId.AwaitingPastDue:
    case InvoiceListFilterStatusId.AwaitingNotDue:
      return "awaiting_payment";
    case InvoiceListFilterStatusId.Paid:
    case InvoiceRecordStatusKey.Paid:
      return "paid";
    case InvoiceListFilterStatusId.BadDebt:
    case InvoiceRecordStatusKey.BadDebt:
      return "bad_debt";
    case InvoiceListFilterStatusId.Verified:
    case InvoiceRecordStatusKey.Verified:
      return "verified";
    case InvoiceListFilterStatusId.PartiallyPaid:
    case InvoiceRecordStatusKey.PartiallyPaid:
      return "partially_paid";
    case InvoiceListFilterStatusId.Canceled:
    case InvoiceRecordStatusKey.Canceled:
      return "canceled";
    default:
      return "unknown";
  }
}

/** Maps invoice status (`invoice_status_enum` ids 1–6) to header action group. */
export function resolveInvoiceDetailActionGroup(
  statusKey: number,
  statusLabel?: string,
): InvoiceDetailActionGroupKey {
  const listStatusKey = resolveInvoiceListFilterStatusKey({
    status_key: statusKey,
    status_value: statusLabel,
  });
  return listFilterStatusKeyToDetailActionGroup(listStatusKey);
}

export function getInvoiceDetailActionGroup(
  groupKey: InvoiceDetailActionGroupKey,
): InvoiceDetailActionGroup {
  return ACTION_GROUPS[groupKey] ?? ACTION_GROUPS.unknown;
}

export function filterInvoiceDetailMoreActions(
  actions: InvoiceDetailMoreActionConfig[],
  permissions: { canUpdate: boolean; canDelete: boolean },
): InvoiceDetailMoreActionConfig[] {
  return actions.filter((action) => {
    switch (action.id) {
      case "edit":
      case "send_invoice":
      case "create_similar":
      case "download_pdf":
      case "cancel_invoice":
      case "collect_payment":
        return permissions.canUpdate;
      case "delete":
        return permissions.canDelete;
      default:
        return false;
    }
  });
}

export function canShowInvoiceDetailPrimaryAction(
  action: InvoiceDetailPrimaryActionConfig | null,
  permissions: { canUpdate: boolean },
): boolean {
  if (action == null) return false;
  return permissions.canUpdate;
}

/** @deprecated Use getInvoiceDetailActionGroup instead. */
export function getInvoiceDetailPrimaryAction(
  group: InvoiceDetailActionGroupKey,
): InvoiceDetailPrimaryActionConfig | null {
  return getInvoiceDetailActionGroup(group).primaryAction;
}
