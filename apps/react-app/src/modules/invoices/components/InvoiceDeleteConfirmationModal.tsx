import { Fragment, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { Link } from "react-router-dom";
import { DeleteConfirmationModal } from "@jadwalh-field/ui";
import { fetchInvoiceDeleteCheck } from "@/services/invoice-service";
import {
  formatInvoiceDeleteLinkedJobNumber,
  type InvoiceDeleteLinkedJob,
} from "@/modules/invoices/utils/invoiceDeleteImpact";

export interface InvoiceDeleteConfirmationModalProps {
  invoiceId: number;
  onConfirm: () => void;
  onClose: () => void;
  confirmDisabled?: boolean;
}

export function InvoiceDeleteConfirmationModal({
  invoiceId,
  onConfirm,
  onClose,
  confirmDisabled = false,
}: InvoiceDeleteConfirmationModalProps) {
  const intl = useIntl();
  const [linkedJobs, setLinkedJobs] = useState<InvoiceDeleteLinkedJob[]>([]);
  const [isDeleteCheckPending, setIsDeleteCheckPending] = useState(true);
  const abortRef = useRef<AbortController | null>(null);
  const skipAbortOnUnmountRef = useRef(false);

  useEffect(() => {
    skipAbortOnUnmountRef.current = false;
    const controller = new AbortController();
    abortRef.current = controller;
    setIsDeleteCheckPending(true);
    setLinkedJobs([]);

    void fetchInvoiceDeleteCheck(invoiceId, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        setLinkedJobs(result?.linkedJobs ?? []);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "CanceledError") {
          return;
        }
        setLinkedJobs([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsDeleteCheckPending(false);
        }
      });

    return () => {
      if (!skipAbortOnUnmountRef.current) {
        controller.abort();
      }
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    };
  }, [invoiceId]);

  const handleConfirm = () => {
    skipAbortOnUnmountRef.current = true;
    abortRef.current = null;
    onConfirm();
  };

  const handleClose = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    onClose();
  };

  const showLinkedJobsLine = !isDeleteCheckPending && linkedJobs.length > 0;

  const bulletItems = [
    intl.formatMessage({ id: "invoices.detail.deleteConfirmBulletBalance" }),
    intl.formatMessage({ id: "invoices.detail.deleteConfirmBulletReports" }),
    ...(showLinkedJobsLine ? ["linked-jobs"] : []),
    intl.formatMessage({ id: "invoices.detail.deleteConfirmBulletReminder" }),
  ];

  return (
    <DeleteConfirmationModal
      isOpen
      title={intl.formatMessage({
        id: "invoices.detail.deleteConfirmTitle",
      })}
      maxWidth="480px"
      onConfirm={handleConfirm}
      onClose={handleClose}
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
