import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import {
  HiOutlineArchiveBox,
  HiOutlineClipboardDocumentCheck,
  HiOutlineDocumentText,
  HiXMark,
  HiOutlineWrenchScrewdriver
} from "react-icons/hi2";
import { useNavigate, useParams } from "react-router-dom";

interface AssessmentCompletedModalProps {
  isOpen: boolean;
  /** When omitted, falls back to `:requestId` route param (request details page). */
  requestId?: string;
  onClose: () => void;
  /** Called after any option is chosen (e.g. close the parent details modal). */
  onDismiss?: () => void;
  onArchive: () => void;
  onLeaveAsCompleted: () => void;
}


export function AssessmentCompletedModal({
  isOpen,
  requestId: requestIdProp,
  onClose,
  onDismiss,
  onArchive,
  onLeaveAsCompleted,
}: AssessmentCompletedModalProps) {
  const intl = useIntl();
  const navigate = useNavigate();
  const { requestId: requestIdParam } = useParams();
  const resolvedRequestId = requestIdProp ?? requestIdParam ?? "";

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  const handleConvertToJob = () => {
    if (!resolvedRequestId) return;
    navigate(`/jobs/new?request_id=${resolvedRequestId}`, {
      state: {
        requestId: resolvedRequestId,
      },
    });
  };

  const handleConvertToQuote = () => {
    if (!resolvedRequestId) return;
    navigate(`/quotes/new?request_id=${resolvedRequestId}`, {
      state: {
        requestId: resolvedRequestId,
      },
    });
  };

  const finishAction = () => {
    onClose();
    onDismiss?.();
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1000000] flex items-center justify-center"
      style={{ backgroundColor: "rgba(0,0,0,0.45)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-[480px] mx-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <h2 className="text-lg font-bold text-foreground">
            {intl.formatMessage({
              id: "requests.details.schedule.assessmentCompleted",
            })}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full text-[#9CA3AF] hover:text-[#6B7280] hover:bg-[#F3F4F6] transition-colors bg-transparent border-none cursor-pointer"
          >
            <HiXMark className="w-4 h-4" />
          </button>
        </div>

        {/* Options */}
        <div className="flex flex-col">
          {/* Convert to job */}
          <button
            type="button"
            disabled={!resolvedRequestId}
            onClick={() => {
              handleConvertToJob();
              finishAction();
            }}
            className="flex items-center gap-3 px-6 py-4 text-sm text-foreground hover:bg-[#F9FAFB] transition-colors bg-transparent border-none cursor-pointer text-start disabled:cursor-not-allowed disabled:opacity-50"
          >
            <HiOutlineWrenchScrewdriver className="w-5 h-5 text-[#6B7280] shrink-0" />
            {intl.formatMessage({
              id: "requests.details.schedule.convertToJob",
            })}
          </button>

          <div className="border-t border-[#E5E7EB] mx-6" />

          <button
            type="button"
            onClick={() => {
              handleConvertToQuote();
              finishAction();
            }}
            className="flex items-center gap-3 px-6 py-4 text-sm text-foreground hover:bg-[#F9FAFB] transition-colors bg-transparent border-none cursor-pointer text-start"
          >
            <HiOutlineDocumentText className="w-5 h-5 text-[#6B7280] shrink-0" />
            {intl.formatMessage({ id: "requests.details.schedule.convertToQuote" })}
          </button>

          <div className="border-t border-[#E5E7EB] mx-6" />

          {/* Archive */}
          <button
            type="button"
            onClick={() => {
              onArchive();
              finishAction();
            }}
            className="flex items-center gap-3 px-6 py-4 text-sm text-foreground hover:bg-[#F9FAFB] transition-colors bg-transparent border-none cursor-pointer text-start"
          >
            <HiOutlineArchiveBox className="w-5 h-5 text-[#6B7280] shrink-0" />
            {intl.formatMessage({
              id: "requests.details.schedule.archiveAssesment",
            })}
          </button>

          <div className="border-t border-[#E5E7EB] mx-6" />

          {/* Leave as assessment completed */}
          <button
            type="button"
            onClick={() => {
              onLeaveAsCompleted();
              finishAction();
            }}
            className="flex items-center gap-3 px-6 py-4 text-sm text-foreground bg-[#F9FAFB] hover:bg-[#F3F4F6] transition-colors border-none cursor-pointer text-start"
          >
            <HiOutlineClipboardDocumentCheck className="w-5 h-5 text-[#6B7280] shrink-0" />
            {intl.formatMessage({
              id: "requests.details.schedule.leaveAsCompleted",
            })}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
