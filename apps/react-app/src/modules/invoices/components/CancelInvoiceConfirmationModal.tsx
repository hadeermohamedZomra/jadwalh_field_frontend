import { useEffect } from "react";
import { useIntl } from "react-intl";
import { Modal } from "@jadwalh-field/ui";

export interface CancelInvoiceConfirmationModalProps {
  isOpen: boolean;
  isPending?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const CANCEL_CONFIRM_STYLE_ID = "cancel-invoice-confirm-style";

function ensureCancelConfirmStyles() {
  if (document.getElementById(CANCEL_CONFIRM_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = CANCEL_CONFIRM_STYLE_ID;
  style.textContent = `
    #cancel-invoice-confirm-btn {
      background-color: #dc2626 !important;
      border-color: #dc2626 !important;
      color: #fff !important;
    }
  `;
  document.head.appendChild(style);
}

function removeCancelConfirmStyles() {
  const el = document.getElementById(CANCEL_CONFIRM_STYLE_ID);
  if (el) el.remove();
}

export function CancelInvoiceConfirmationModal({
  isOpen,
  isPending = false,
  onConfirm,
  onClose,
}: CancelInvoiceConfirmationModalProps) {
  const intl = useIntl();

  useEffect(() => {
    ensureCancelConfirmStyles();
    return () => removeCancelConfirmStyles();
  }, []);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({ id: "invoices.detail.cancelConfirmTitle" })}
      maxWidth="560px"
      closeButtonLabel={intl.formatMessage({ id: "invoices.detail.cancelConfirmGoBack" })}
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: intl.formatMessage({
              id: "invoices.detail.cancelConfirmGoBack",
            }),
          },
        },
        {
          click: onConfirm,
          buttonModel: {
            content: intl.formatMessage({
              id: "invoices.detail.cancelConfirmYes",
            }),
            id: "cancel-invoice-confirm-btn",
            disabled: isPending,
          },
        },
      ]}
    >
      <p className="m-0 whitespace-pre-line text-sm text-[#374151]">
        {intl.formatMessage({ id: "invoices.detail.cancelConfirmBody" })}
      </p>
    </Modal>
  );
}
