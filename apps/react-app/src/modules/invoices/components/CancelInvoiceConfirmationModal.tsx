import { useIntl } from "react-intl";
import { Modal, SyncfusionButton } from "@jadwalh-field/ui";

export interface CancelInvoiceConfirmationModalProps {
  isOpen: boolean;
  isPending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function CancelInvoiceConfirmationModal({
  isOpen,
  isPending = false,
  onConfirm,
  onClose,
}: CancelInvoiceConfirmationModalProps) {
  const intl = useIntl();

  const goBackLabel = intl.formatMessage({
    id: "invoices.detail.cancelConfirmGoBack",
  });
  const confirmLabel = intl.formatMessage({
    id: "invoices.detail.cancelConfirmYes",
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({ id: "invoices.detail.cancelConfirmTitle" })}
      maxWidth="560px"
      closeButtonLabel={goBackLabel}
      footer={
        <>
          <SyncfusionButton
            variant="outline"
            onClick={onClose}
            disabled={isPending}
          >
            {goBackLabel}
          </SyncfusionButton>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="inline-flex h-[38px] min-w-[88px] cursor-pointer items-center justify-center rounded-lg border border-[#dc2626] bg-[#dc2626] px-3.5 text-sm font-medium text-white transition-colors hover:bg-[#b91c1c] hover:border-[#b91c1c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="m-0 whitespace-pre-line mb-4 text-sm text-[#374151]">
        {intl.formatMessage({ id: "invoices.detail.cancelConfirmBody" })}
      </p>
    </Modal>
  );
}
