import { FormattedMessage, type IntlShape } from "react-intl";
import {
  HiOutlineComputerDesktop,
  HiOutlineDocumentCurrencyDollar,
} from "react-icons/hi2";
import { Modal } from "@jadwalh-field/ui";

export interface VisitCompletedModalProps {
  isOpen: boolean;
  intl: IntlShape;
  isBusy: boolean;
  onClose: () => void;
  onCreateInvoice: () => void;
  onLeaveRequiresInvoicing: () => void;
  showCreateInvoice?: boolean;
  showLeaveRequiresInvoicing?: boolean;
}

/** After each visit is completed — Create Invoice + Leave as Requires Invoicing. */
export function VisitCompletedModal({
  isOpen,
  intl,
  isBusy,
  onClose,
  onCreateInvoice,
  onLeaveRequiresInvoicing,
  showCreateInvoice = true,
  showLeaveRequiresInvoicing = true,
}: VisitCompletedModalProps) {
  if (!isOpen) return null;

  const rowClass =
    "cursor-pointer flex w-full items-center gap-3 rounded-lg  py-3 text-start text-sm font-medium text-[#374151] transition-colors hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-50";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({
        id: "jobs.visits.visitCompletedModal.title",
      })}
      maxWidth="420px"
      closeOnBackdropClick={!isBusy}
      contentClassName="!p-0"
    >
      <div className="flex flex-col">
        {showCreateInvoice ? (
          <button
            type="button"
            className={rowClass}
            disabled={isBusy}
            onClick={onCreateInvoice}
          >
            <HiOutlineDocumentCurrencyDollar
              className="h-6 w-6 shrink-0 text-[#374151]"
              aria-hidden
            />
            {intl.formatMessage({
              id: "jobs.visits.visitCompletedModal.createInvoice",
            })}
          </button>
        ) : null}

        {showLeaveRequiresInvoicing ? (
          <>
            <div className="my-1 border-t border-[#E5E7EB]" role="separator" />
            <button
              type="button"
              className={rowClass}
              disabled={isBusy}
              onClick={onLeaveRequiresInvoicing}
            >
              <HiOutlineComputerDesktop
                className="h-6 w-6 shrink-0 text-[#374151]"
                aria-hidden
              />
              <FormattedMessage id="jobs.visits.visitCompletedModal.leaveRequiresInvoicing" />
            </button>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
