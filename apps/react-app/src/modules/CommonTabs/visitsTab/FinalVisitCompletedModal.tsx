import type { IntlShape } from "react-intl";
import {
  HiOutlineComputerDesktop,
  HiOutlineTruck,
  HiOutlineWrenchScrewdriver,
} from "react-icons/hi2";
import { Modal } from "@jadwalh-field/ui";

export interface FinalVisitCompletedModalProps {
  isOpen: boolean;
  intl: IntlShape;
  isBusy: boolean;
  onClose: () => void;
  onCloseJob: () => void;
  onScheduleNewVisit: () => void;
  onLeaveActionRequired: () => void;
}

export function FinalVisitCompletedModal({
  isOpen,
  intl,
  isBusy,
  onClose,
  onCloseJob,
  onScheduleNewVisit,
  onLeaveActionRequired,
}: FinalVisitCompletedModalProps) {
  if (!isOpen) return null;

  const rowClass =
    "cursor-pointer flex w-full items-center gap-3 rounded-lg  py-3 text-start text-sm font-medium text-[#374151] transition-colors hover:bg-gray-50 disabled:pointer-events-none disabled:opacity-50";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={intl.formatMessage({
        id: "jobs.visits.finalVisitModal.title",
      })}
      maxWidth="420px"
      closeOnBackdropClick={!isBusy}
      contentClassName="!p-0"
    >
      <div className="flex flex-col">
        <button
          type="button"
          className={rowClass}
          disabled={isBusy}
          onClick={onCloseJob}
        >
          <HiOutlineWrenchScrewdriver
            className="h-6 w-6 shrink-0 text-[#374151]"
            aria-hidden
          />
          {intl.formatMessage({ id: "jobs.visits.finalVisitModal.closeJob" })}
        </button>
        <button
          type="button"
          className={rowClass}
          disabled={isBusy}
          onClick={onScheduleNewVisit}
        >
          <HiOutlineTruck
            className="h-6 w-6 shrink-0 text-[#374151]"
            aria-hidden
          />
          {intl.formatMessage({
            id: "jobs.visits.finalVisitModal.scheduleNewVisit",
          })}
        </button>

        <div className="my-1 border-t border-[#E5E7EB]" role="separator" />

        <button
          type="button"
          className={rowClass}
          disabled={isBusy}
          onClick={onLeaveActionRequired}
        >
          <HiOutlineComputerDesktop
            className="h-6 w-6 shrink-0 text-[#374151]"
            aria-hidden
          />
          {intl.formatMessage({
            id: "jobs.visits.finalVisitModal.leaveActionRequired",
          })}
        </button>
      </div>
    </Modal>
  );
}
