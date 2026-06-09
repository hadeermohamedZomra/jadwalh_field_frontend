import { Fragment, useMemo } from "react";
import { useIntl } from "react-intl";
import { Link } from "react-router-dom";
import { DeleteConfirmationModal } from "@jadwalh-field/ui";
import { useGetInvoiceDeleteCheck } from "@/services/invoice-service";
import { formatInvoiceDeleteLinkedJobNumber } from "@/modules/invoices/utils/invoiceDeleteImpact";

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

  const numericId =
    invoiceId != null && Number.isFinite(invoiceId) && invoiceId > 0
      ? invoiceId
      : null;

  const { data: deleteCheck, isPending: isDeleteCheckPending } =
    useGetInvoiceDeleteCheck(numericId, {
      enabled: isOpen && numericId != null,
    });

  const linkedJobs = useMemo(
    () => deleteCheck?.linkedJobs ?? [],
    [deleteCheck?.linkedJobs],
  );
  const showLinkedJobsLine = !isDeleteCheckPending && linkedJobs.length > 0;

  const bulletItems = [
    intl.formatMessage({ id: "invoices.detail.deleteConfirmBulletBalance" }),
    intl.formatMessage({ id: "invoices.detail.deleteConfirmBulletReports" }),
    ...(showLinkedJobsLine ? ["linked-jobs"] : []),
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
          {bulletItems.map((text) => {
            if (text !== "linked-jobs") {
              return <li key={text}>{text}</li>;
            }
            return (
              <li key="linked-jobs">
                {intl.formatMessage({
                  id: "invoices.detail.deleteConfirmBulletLinkedJobsPrefix",
                })}{" "}
                {linkedJobs.map((job, jobIndex) => (
                  <Fragment key={job.id}>
                    {jobIndex > 0 ? (
                      <span className="text-[#374151]">, </span>
                    ) : null}
                    <Link
                      to={`/jobs/${job.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#2563EB] underline hover:text-[#1D4ED8]"
                    >
                      {formatInvoiceDeleteLinkedJobNumber(job)}
                    </Link>
                  </Fragment>
                ))}
              </li>
            );
          })}
        </ul>
      </div>
    </DeleteConfirmationModal>
  );
}
