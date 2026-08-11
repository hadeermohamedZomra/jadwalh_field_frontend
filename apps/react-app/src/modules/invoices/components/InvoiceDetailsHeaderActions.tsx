import { useCallback, useMemo } from "react";
import { useIntl } from "react-intl";
import {
  HiOutlineChevronDown,
  HiOutlineEllipsisHorizontal,
} from "react-icons/hi2";
import { DropdownMenu, SyncfusionButton } from "@jadwalh-field/ui";
import { useInvoiceDetailAction } from "@/services/invoice-service";
import type { InvoiceListItem } from "../types";
import {
  canShowInvoiceDetailPrimaryAction,
  filterInvoiceDetailMoreActions,
  getInvoiceActionKeyForMoreAction,
  getInvoiceActionKeyForPrimaryAction,
  getInvoiceDetailActionGroup,
  resolveInvoiceDetailActionGroup,
  type InvoiceDetailMoreActionId,
  type InvoiceDetailPrimaryActionId,
} from "../invoice-detail-actions";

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

export interface InvoiceDetailsHeaderActionsProps {
  invoice: InvoiceListItem;
  invoiceId: number;
  isRTL: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSendInvoice: () => void;
  onCancelInvoice: () => void;
  onCreateSimilar: () => void;
  onDownloadPdf: () => void;
  isSendPending?: boolean;
}

export function InvoiceDetailsHeaderActions({
  invoice,
  invoiceId,
  isRTL,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
  onSendInvoice,
  onCancelInvoice,
  onCreateSimilar,
  onDownloadPdf,
  isSendPending = false,
}: InvoiceDetailsHeaderActionsProps) {
  const intl = useIntl();

  const actionGroupKey = useMemo(
    () =>
      resolveInvoiceDetailActionGroup(invoice.statusKey, invoice.statusLabel),
    [invoice.statusKey, invoice.statusLabel],
  );

  const actionGroup = useMemo(
    () => getInvoiceDetailActionGroup(actionGroupKey),
    [actionGroupKey],
  );

  const visibleMoreActions = useMemo(
    () =>
      filterInvoiceDetailMoreActions(actionGroup.moreActions, {
        canUpdate,
        canDelete,
      }),
    [actionGroup.moreActions, canUpdate, canDelete],
  );

  const showPrimaryAction = canShowInvoiceDetailPrimaryAction(
    actionGroup.primaryAction,
    { canUpdate },
  );

  const invoiceActionMutation = useInvoiceDetailAction(invoiceId);

  const isActionPending = isSendPending || invoiceActionMutation.isPending;

  const handlePrimaryAction = useCallback(
    (actionId: InvoiceDetailPrimaryActionId) => {
      switch (actionId) {
        case "collect_payment": {
          const actionKey = getInvoiceActionKeyForPrimaryAction(actionId);
          if (actionKey != null) {
            invoiceActionMutation.mutate(actionKey);
          }
          break;
        }
        case "download_pdf":
          onDownloadPdf();
          break;
        case "create_similar":
          onCreateSimilar();
          break;
      }
    },
    [invoiceActionMutation, onCreateSimilar, onDownloadPdf],
  );

  const handleMoreAction = useCallback(
    (actionId: InvoiceDetailMoreActionId) => {
      switch (actionId) {
        case "send_invoice":
          onSendInvoice();
          break;
        case "create_similar":
          onCreateSimilar();
          break;
        case "download_pdf":
          onDownloadPdf();
          break;
        case "edit":
          onEdit();
          break;
        case "delete":
          onDelete();
          break;
        case "cancel_invoice":
          onCancelInvoice();
          break;
        case "collect_payment": {
          const actionKey = getInvoiceActionKeyForMoreAction(actionId);
          if (actionKey != null) {
            invoiceActionMutation.mutate(actionKey);
          }
          break;
        }
      }
    },
    [
      onSendInvoice,
      onCreateSimilar,
      onDownloadPdf,
      onEdit,
      onDelete,
      onCancelInvoice,
      invoiceActionMutation,
    ],
  );

  if (!canUpdate && !canDelete) return null;
  if (visibleMoreActions.length === 0 && !showPrimaryAction) return null;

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
      {visibleMoreActions.length > 0 ? (
        <DropdownMenu
          isRTL={isRTL}
          width={220}
          align="right"
          trigger={moreTrigger}
        >
          {(close) => (
            <div className="py-1">
              {visibleMoreActions.map((action) => (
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
      ) : null}

      {showPrimaryAction && actionGroup.primaryAction != null ? (
        <SyncfusionButton
          variant="primary"
          className="client-form-header-primary-accent"
          disabled={isActionPending}
          onClick={() => handlePrimaryAction(actionGroup.primaryAction!.id)}
        >
          {intl.formatMessage({ id: actionGroup.primaryAction.labelKey })}
        </SyncfusionButton>
      ) : null}
    </div>
  );
}
