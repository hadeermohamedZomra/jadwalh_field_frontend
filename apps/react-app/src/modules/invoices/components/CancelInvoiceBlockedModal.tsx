import { useCallback } from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { Modal } from "@jadwalh-field/ui";

export interface CancelInvoiceBlockedModalProps {
  isOpen: boolean;
  invoiceNumberDisplay: string;
  onClose: () => void;
}

export function CancelInvoiceBlockedModal({
  isOpen,
  invoiceNumberDisplay,
  onClose,
}: CancelInvoiceBlockedModalProps) {
  const intl = useIntl();
  const navigate = useNavigate();

  const handleViewReceipts = useCallback(() => {
    navigate(`/receipt-vouchers?search=${encodeURIComponent(invoiceNumberDisplay.split("#")[1])}`);
  }, [navigate, invoiceNumberDisplay]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({ id: "invoices.detail.cancelBlockedTitle" })}
      maxWidth="480px"
      closeButtonLabel={intl.formatMessage({ id: "invoices.detail.cancelBlockedClose" })}
      buttons={[
        {
          click: onClose,
          buttonModel: {
            content: intl.formatMessage({
              id: "invoices.detail.cancelBlockedClose",
            }),
          },
        },
        {
          click: handleViewReceipts,
          buttonModel: {
            isPrimary: true,
            content: intl.formatMessage({
              id: "invoices.detail.cancelBlockedViewReceipts",
            }),
          },
        },
      ]}
    >
      <p className="m-0 text-sm text-[#374151]">
        {intl.formatMessage({ id: "invoices.detail.cancelBlockedBody" })}
      </p>
    </Modal>
  );
}
