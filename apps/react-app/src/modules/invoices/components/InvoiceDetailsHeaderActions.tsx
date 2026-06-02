import { useCallback, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import {
  HiOutlineChevronDown,
  HiOutlineEllipsisHorizontal,
} from "react-icons/hi2";
import { DropdownMenu, SyncfusionButton } from "@jadwalh-field/ui";
import {
  useCloseInvoiceAction,
  useCollectInvoicePaymentById,
  useSendInvoiceById,
  useUpdateInvoiceStatusById,
  type CloseInvoiceAction,
} from "@/services/invoice-service";
import { CloseInvoiceModal } from "./CloseInvoiceModal";
import type { InvoiceListItem } from "../types";
import {
  getAwaitingPaymentStatusForReopen,
  getInvoiceDetailPrimaryAction,
  resolveInvoiceDetailActionGroup,
  shouldShowCloseInvoiceInMoreMenu,
  shouldShowSendInvoiceEmailInMoreMenu,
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
}

export function InvoiceDetailsHeaderActions({
  invoice,
  invoiceId,
  isRTL,
  canUpdate,
  canDelete,
  onEdit,
  onDelete,
}: InvoiceDetailsHeaderActionsProps) {
  const intl = useIntl();
  const [showCloseInvoiceModal, setShowCloseInvoiceModal] = useState(false);

  const actionGroup = useMemo(
    () => resolveInvoiceDetailActionGroup(invoice.statusKey, invoice.statusLabel),
    [invoice.statusKey, invoice.statusLabel],
  );
  const primaryAction = useMemo(
    () => getInvoiceDetailPrimaryAction(actionGroup),
    [actionGroup],
  );
  const showSendEmailInMore = shouldShowSendInvoiceEmailInMoreMenu(actionGroup);
  const showCloseInvoiceInMore = shouldShowCloseInvoiceInMoreMenu(actionGroup);

  const sendInvoiceMutation = useSendInvoiceById(invoiceId);
  const closeInvoiceMutation = useCloseInvoiceAction(invoiceId, {
    onSuccess: () => setShowCloseInvoiceModal(false),
  });
  const collectPaymentMutation = useCollectInvoicePaymentById(invoiceId);
  const updateStatusMutation = useUpdateInvoiceStatusById(invoiceId);

  const awaitingStatus = getAwaitingPaymentStatusForReopen();

  const isActionPending =
    sendInvoiceMutation.isPending ||
    closeInvoiceMutation.isPending ||
    collectPaymentMutation.isPending ||
    updateStatusMutation.isPending;

  const handlePrimaryAction = useCallback(
    (actionId: InvoiceDetailPrimaryActionId) => {
      switch (actionId) {
        case "send_invoice":
          sendInvoiceMutation.mutate();
          break;
        case "collect_payment":
          collectPaymentMutation.mutate();
          break;
        case "reopen_invoice":
        case "unmark_bad_debt":
          updateStatusMutation.mutate(awaitingStatus);
          break;
        default:
          break;
      }
    },
    [
      awaitingStatus,
      collectPaymentMutation,
      sendInvoiceMutation,
      updateStatusMutation,
    ],
  );

  const handleCloseInvoiceAction = useCallback(
    (action: CloseInvoiceAction) => {
      closeInvoiceMutation.mutate(action);
    },
    [closeInvoiceMutation],
  );

  if (!canUpdate && !canDelete) return null;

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
    <>
      <div className="flex shrink-0 items-center gap-2">
        <DropdownMenu isRTL={isRTL} width={220} align="right" trigger={moreTrigger}>
          {(close) => (
            <div className="py-1">
              {canDelete ? (
                <MenuRow
                  label={intl.formatMessage({ id: "invoices.detail.delete" })}
                  onClick={() => {
                    onDelete();
                    close();
                  }}
                />
              ) : null}
              {canUpdate ? (
                <MenuRow
                  label={intl.formatMessage({ id: "invoices.detail.edit" })}
                  onClick={() => {
                    onEdit();
                    close();
                  }}
                />
              ) : null}
              {canUpdate && showCloseInvoiceInMore ? (
                <MenuRow
                  label={intl.formatMessage({
                    id: "invoices.detail.closeInvoice",
                  })}
                  disabled={isActionPending}
                  onClick={() => {
                    setShowCloseInvoiceModal(true);
                    close();
                  }}
                />
              ) : null}
              {canUpdate && showSendEmailInMore ? (
                <MenuRow
                  label={intl.formatMessage({ id: "invoices.detail.sendEmail" })}
                  disabled={isActionPending}
                  onClick={() => {
                    sendInvoiceMutation.mutate();
                    close();
                  }}
                />
              ) : null}
            </div>
          )}
        </DropdownMenu>

        {canUpdate && primaryAction != null ? (
          <SyncfusionButton
            variant="primary"
            className="client-form-header-primary-accent"
            disabled={isActionPending}
            onClick={() => handlePrimaryAction(primaryAction.id)}
          >
            {intl.formatMessage({ id: primaryAction.labelKey })}
          </SyncfusionButton>
        ) : null}
      </div>

      <CloseInvoiceModal
        isOpen={showCloseInvoiceModal}
        isPending={closeInvoiceMutation.isPending}
        onClose={() => setShowCloseInvoiceModal(false)}
        onSelectAction={handleCloseInvoiceAction}
      />
    </>
  );
}
