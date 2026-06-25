import { useIntl } from "react-intl";
import { FiMoreVertical } from "react-icons/fi";
import { DropdownMenu } from "@jadwalh-field/ui";
import type { QuoteListItem } from "../types";

export interface QuoteListCardMenuProps {
  quote: QuoteListItem;
  isRTL?: boolean;
  canEdit: boolean;
  canSend: boolean;
  canConvert: boolean;
  canDelete: boolean;
  canOpen: boolean;
  onEdit: (quote: QuoteListItem) => void;
  onSend: (quote: QuoteListItem) => void;
  onConvert: (quote: QuoteListItem) => void;
  onDelete: (quote: QuoteListItem) => void;
  onOpenInNewTab: (quote: QuoteListItem) => void;
  isSending?: boolean;
  isConverting?: boolean;
}

export function QuoteListCardMenu({
  quote,
  isRTL = false,
  canEdit,
  canSend,
  canConvert,
  canDelete,
  canOpen,
  // onEdit,
  onSend,
  onConvert,
  onDelete,
  onOpenInNewTab,
  isSending = false,
  isConverting = false,
}: QuoteListCardMenuProps) {
  const intl = useIntl();

  if (!canEdit && !canSend && !canConvert && !canDelete && !canOpen) return null;

  return (
    <DropdownMenu
      isRTL={isRTL}
      width={200}
      align="right"
      trigger={
        <button
          type="button"
          className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300"
          aria-label={intl.formatMessage({ id: "quotes.list.moreActions" })}
        >
          <FiMoreVertical size={16} aria-hidden />
        </button>
      }
    >
      {(close) => (
        <div className="py-1">
          {/* {canEdit ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(quote);
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50"
            >
              {intl.formatMessage({ id: "quotes.list.edit" })}
            </button>
          ) : null} */}
          {canSend ? (
            <button
              type="button"
              disabled={isSending}
              onClick={(e) => {
                e.stopPropagation();
                onSend(quote);
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {intl.formatMessage({ id: "quotes.list.sendEmail" })}
            </button>
          ) : null}
          {canConvert ? (
            <button
              type="button"
              disabled={isConverting}
              onClick={(e) => {
                e.stopPropagation();
                onConvert(quote);
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {intl.formatMessage({ id: "quotes.list.convertToJob" })}
            </button>
          ) : null}
          {canDelete ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(quote);
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50"
            >
              {intl.formatMessage({ id: "quotes.detail.delete" })}
            </button>
          ) : null}
          {canOpen ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenInNewTab(quote);
                close();
              }}
              className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50"
            >
              {intl.formatMessage({ id: "quotes.list.openInNewTab" })}
            </button>
          ) : null}
        </div>
      )}
    </DropdownMenu>
  );
}
