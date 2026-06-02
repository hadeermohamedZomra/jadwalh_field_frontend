import { useIntl } from "react-intl";
import { FiMoreVertical } from "react-icons/fi";
import { DropdownMenu } from "@jadwalh-field/ui";
import type { InvoiceListItem } from "../types";

export interface InvoiceListCardMenuProps {
  invoice: InvoiceListItem;
  isRTL?: boolean;
  canSend: boolean;
  canDelete: boolean;
  canOpen: boolean;
  onSend: (invoice: InvoiceListItem) => void;
  onDelete: (invoice: InvoiceListItem) => void;
  onOpenInNewTab: (invoice: InvoiceListItem) => void;
  isSending?: boolean;
}

export function InvoiceListCardMenu({
  invoice,
  isRTL = false,
  canSend,
  canDelete,
  canOpen,
  onSend,
  onDelete,
  onOpenInNewTab,
  isSending = false,
}: InvoiceListCardMenuProps) {
  const intl = useIntl();

  if (!canSend && !canDelete && !canOpen) return null;

  return (
    <DropdownMenu
      isRTL={isRTL}
      width={200}
      align="right"
      trigger={
        <button
          type="button"
          className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300"
          aria-label={intl.formatMessage({ id: "invoices.list.moreActions" })}
        >
          <FiMoreVertical size={16} aria-hidden />
        </button>
      }
    >
      {(close) => (
        <div className="py-1">
          {canSend ? (
            <button
              type="button"
              disabled={isSending}
              onClick={(e) => {
                e.stopPropagation();
                onSend(invoice);
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {intl.formatMessage({ id: "invoices.list.sendInvoice" })}
            </button>
          ) : null}
          {canDelete ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(invoice);
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50"
            >
              {intl.formatMessage({ id: "invoices.detail.delete" })}
            </button>
          ) : null}
          {canOpen ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenInNewTab(invoice);
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50"
            >
              {intl.formatMessage({ id: "invoices.list.openInNewTab" })}
            </button>
          ) : null}
        </div>
      )}
    </DropdownMenu>
  );
}
