import { useCallback, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import {
  HiOutlineChevronDown,
  HiOutlineEllipsisHorizontal,
} from "react-icons/hi2";
import { DropdownMenu, SyncfusionButton } from "@jadwalh-field/ui";
import {
  resolveQuoteDetailActionGroup,
  type QuoteDetailPrimaryActionId,
  type QuoteDetailMoreActionId,
} from "../quote-detail-actions";
import type { QuoteListItem } from "../types";

function MenuRow({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full cursor-pointer border-none bg-transparent px-4 py-2 text-start text-sm text-label hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {label}
    </button>
  );
}

export interface QuoteDetailsHeaderActionsProps {
  quote: QuoteListItem;
  isRTL: boolean;
  canUpdate: boolean;
  canCreateSimilar: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSendEmail: () => void;
  onConvertToJob: () => void;
  onCreateSimilar: () => void;
  onChangeStatus: (statusKey: number) => void;
  onPreview: () => void;
  onPrint: () => void;
  onCollectSignature?: () => void;
  isSendPending?: boolean;
  isConvertPending?: boolean;
  isStatusChangePending?: boolean;
}

export function QuoteDetailsHeaderActions({
  quote,
  isRTL,
  canUpdate,
  canCreateSimilar,
  canDelete,
  onEdit,
  onDelete,
  onSendEmail,
  onConvertToJob,
  onCreateSimilar,
  onChangeStatus,
  onPreview,
  onPrint,
  onCollectSignature,
  isSendPending = false,
  isConvertPending = false,
  isStatusChangePending = false,
}: QuoteDetailsHeaderActionsProps) {
  const intl = useIntl();

  const actionGroup = useMemo(
    () =>
      resolveQuoteDetailActionGroup(quote.statusKey, {
        canCreateSimilar,
      }),
    [canCreateSimilar, quote.statusKey],
  );

  const isActionPending =
    isSendPending || isConvertPending || isStatusChangePending;

  const handlePrimaryAction = useCallback(
    (actionId: QuoteDetailPrimaryActionId) => {
      switch (actionId) {
        case "send_email":
          onSendEmail();
          break;
        case "convert_to_job":
          onConvertToJob();
          break;
        case "create_similar":
          onCreateSimilar();
          break;
        case "unarchive":
          onChangeStatus(4);
          break;
      }
    },
    [onSendEmail, onConvertToJob, onCreateSimilar, onChangeStatus],
  );

  const handleMoreAction = useCallback(
    (actionId: QuoteDetailMoreActionId) => {
      switch (actionId) {
        case "edit":
          onEdit();
          break;
        case "delete":
          onDelete();
          break;
        case "send_email":
          onSendEmail();
          break;
        case "convert_to_job":
          onConvertToJob();
          break;
        case "create_similar":
          onCreateSimilar();
          break;
        case "preview_as_client":
          onPreview();
          break;
        case "print_or_save_pdf":
          onPrint();
          break;
        case "mark_awaiting_response":
          onChangeStatus(1);
          break;
        case "mark_approved":
          onChangeStatus(3);
          break;
        case "mark_archived":
          onChangeStatus(2);
          break;
        case "collect_signature":
          onCollectSignature?.();
          break;
      }
    },
    [
      onEdit,
      onDelete,
      onSendEmail,
      onConvertToJob,
      onCreateSimilar,
      onPreview,
      onPrint,
      onChangeStatus,
      onCollectSignature,
    ],
  );

  if (!canUpdate && !canDelete && !canCreateSimilar) return null;
  if (actionGroup == null) return null;

  const moreTrigger = (
    <button
      type="button"
      className="flex h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm font-medium text-label transition-colors hover:bg-gray-50"
    >
      <HiOutlineEllipsisHorizontal className="h-4 w-4" />
      {intl.formatMessage({ id: "settings.more" })}
      <HiOutlineChevronDown className="h-4 w-4 opacity-70" />
    </button>
  );

  return (
    <div className="flex shrink-0 items-center gap-2">
      <DropdownMenu isRTL={isRTL} width={220} align="right" trigger={moreTrigger}>
        {(close) => (
          <div className="py-1">
            {actionGroup.moreActions
              .filter((action) => {
                if (action.id === "collect_signature") {
                  return Boolean(canUpdate && onCollectSignature);
                }
                return true;
              })
              .map((action) => (
                <MenuRow
                  key={action.id}
                  label={intl.formatMessage({ id: action.labelKey })}
                  disabled={isActionPending}
                  onClick={() => {
                    handleMoreAction(action.id);
                    close();
                  }}
                />
              ))}
          </div>
        )}
      </DropdownMenu>

      {(canUpdate || canCreateSimilar) && actionGroup.primaryAction != null ? (
        <SyncfusionButton
          variant="primary"
          className="client-form-header-primary-accent"
          disabled={isActionPending}
          onClick={() => handlePrimaryAction(actionGroup.primaryAction.id)}
        >
          {intl.formatMessage({ id: actionGroup.primaryAction.labelKey })}
        </SyncfusionButton>
      ) : null}
    </div>
  );
}
