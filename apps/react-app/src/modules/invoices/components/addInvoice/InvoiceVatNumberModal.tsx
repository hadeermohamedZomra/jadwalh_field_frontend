import { useState } from "react";
import { useIntl } from "react-intl";
import {
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionInput,
} from "@jadwalh-field/ui";

export interface InvoiceVatNumberModalProps {
  isOpen: boolean;
  isPending: boolean;
  onConfirm: (vatNumber: string) => void;
  onDecline: () => void;
  onClose: () => void;
}

export function InvoiceVatNumberModal({
  isOpen,
  isPending,
  onConfirm,
  onDecline,
  onClose,
}: InvoiceVatNumberModalProps) {
  const { formatMessage } = useIntl();
  const [vatNumber, setVatNumber] = useState("");
  const [validationError, setValidationError] = useState(false);

  const handleConfirm = () => {
    const trimmed = vatNumber.trim();
    if (!trimmed) {
      setValidationError(true);
      return;
    }
    setValidationError(false);
    onConfirm(trimmed);
  };

  const handleDecline = () => {
    setVatNumber("");
    setValidationError(false);
    onDecline();
  };

  const handleClose = () => {
    setVatNumber("");
    setValidationError(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={formatMessage({ id: "invoices.vatModal.title" })}
      className="invoice-vat-modal"
      closeButtonLabel={formatMessage({ id: "addClient.modalClose" })}
    >
      <div className="flex flex-col gap-4 p-2">
        <p className="text-sm text-[#374151]">
          {formatMessage({ id: "invoices.vatModal.message" })}
        </p>
        <div className="flex flex-col gap-1">
          <SyncfusionInput
            id="invoice-vat-number"
            label={formatMessage({ id: "invoices.vatModal.title" })}
            placeholder={formatMessage({ id: "invoices.vatModal.title" })}
            maxLength={50}
            value={vatNumber}
            change={(e: { value?: string }) => {
              const raw = (e as { value?: string })?.value ?? "";
              setVatNumber(raw.slice(0, 50));
              if (raw.trim()) setValidationError(false);
            }}
            error={validationError}
          />
          {validationError ? (
            <FieldErrorMessage
              message={formatMessage({ id: "invoices.vatModal.required" })}
              className="mt-1"
              fieldName="invoice-vat-number"
            />
          ) : null}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <SyncfusionButton variant="outline" onClick={handleDecline}>
            {formatMessage({ id: "invoices.vatModal.decline" })}
          </SyncfusionButton>
          <SyncfusionButton
            variant="primary"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {formatMessage({ id: "invoices.vatModal.confirm" })}
          </SyncfusionButton>
        </div>
      </div>
    </Modal>
  );
}
