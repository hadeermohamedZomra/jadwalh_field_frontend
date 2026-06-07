import { useMemo } from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { DeleteConfirmationModal } from "@jadwalh-field/ui";
import { useGetInvoiceDeleteCheck } from "@/services/invoice-service";

export interface InvoiceDeleteConfirmationModalProps {
  invoiceId: number | null;
  isOpen: boolean;
  onConfirm: () => void;
  onClose: () => void;
  confirmDisabled?: boolean;
}

export function InvoiceDeleteConfirmationModal({
  invoiceId,
  isOpen,
  onConfirm,
  onClose,
  confirmDisabled = false,
}: InvoiceDeleteConfirmationModalProps) {
  const intl = useIntl();
  const navigate = useNavigate();

  const numericId =
    invoiceId != null && Number.isFinite(invoiceId) && invoiceId > 0
      ? invoiceId
      : null;

  const { data: deleteCheck, isPending: isDeleteCheckPending } =
    useGetInvoiceDeleteCheck(numericId, {
      enabled: isOpen && numericId != null,
    });

  const linkedJobsCount = deleteCheck?.linkedJobsCount ?? 0;
  const showLinkedJobsLine = !isDeleteCheckPending && linkedJobsCount > 0;

  const jobsFilterHref = useMemo(() => {
    if (numericId == null) return "/jobs";
    const params = new URLSearchParams();
    params.set("invoice", String(numericId));
    return `/jobs?${params.toString()}`;
  }, [numericId]);

  const handleJobsCountClick = () => {
    onClose();
    navigate(jobsFilterHref);
  };

  const jobsCountLabel = intl.formatMessage(
    { id: "invoices.detail.deleteConfirmLinkedJobsCount" },
    { count: linkedJobsCount },
  );

  const bulletItems = [
    intl.formatMessage({ id: "invoices.detail.deleteConfirmBulletBalance" }),
    intl.formatMessage({ id: "invoices.detail.deleteConfirmBulletReports" }),
    ...(showLinkedJobsLine
      ? [
          intl.formatMessage(
            { id: "invoices.detail.deleteConfirmBulletLinkedJobsPrefix" },
          ),
        ]
      : []),
    intl.formatMessage({ id: "invoices.detail.deleteConfirmBulletReminder" }),
  ];

  return (
    <DeleteConfirmationModal
      isOpen={isOpen}
      title={intl.formatMessage({
        id: "invoices.detail.deleteConfirmTitle",
      })}
      maxWidth="480px"
      onConfirm={onConfirm}
      onClose={onClose}
      cancelLabel={intl.formatMessage({
        id: "invoices.detail.deleteConfirmCancel",
      })}
      confirmLabel={intl.formatMessage({
        id: "invoices.detail.deleteConfirmConfirm",
      })}
      confirmDisabled={confirmDisabled || isDeleteCheckPending}
    >
      <div className="flex flex-col gap-3">
        <p className="m-0 text-sm text-[#374151]">
          {intl.formatMessage({ id: "invoices.detail.deleteConfirmIntro" })}
        </p>
        <ul className="m-0 list-disc space-y-2 ps-5 text-sm text-[#374151]">
          {bulletItems.map((text, index) => {
            const isLinkedJobsLine =
              showLinkedJobsLine && index === bulletItems.length - 2;
            if (!isLinkedJobsLine) {
              return <li key={text}>{text}</li>;
            }
            return (
              <li key="linked-jobs">
                {text}{" "}
                <button
                  type="button"
                  onClick={handleJobsCountClick}
                  className="cursor-pointer border-none bg-transparent p-0 text-sm font-semibold text-[#2563EB] underline hover:text-[#1D4ED8]"
                >
                  {jobsCountLabel}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </DeleteConfirmationModal>
  );
}
