import { useIntl } from "react-intl";
import { DeleteConfirmationModal } from "@jadwalh-field/ui";

export interface QuoteTemplateDeleteConfirmationModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onClose: () => void;
  confirmDisabled?: boolean;
}

export function QuoteTemplateDeleteConfirmationModal({
  isOpen,
  onConfirm,
  onClose,
  confirmDisabled = false,
}: QuoteTemplateDeleteConfirmationModalProps) {
  const intl = useIntl();

  return (
    <DeleteConfirmationModal
      isOpen={isOpen}
      title={intl.formatMessage({
        id: "quotes.templates.deleteConfirmTitle",
      })}
      maxWidth="480px"
      onConfirm={onConfirm}
      onClose={onClose}
      cancelLabel={intl.formatMessage({
        id: "quotes.detail.deleteConfirmCancel",
      })}
      confirmLabel={intl.formatMessage({
        id: "quotes.templates.deleteConfirmConfirm",
      })}
      confirmDisabled={confirmDisabled}
    >
      <p className="m-0 text-sm text-[#374151]">
        {intl.formatMessage({ id: "quotes.templates.deleteConfirmMessage" })}
      </p>
    </DeleteConfirmationModal>
  );
}
