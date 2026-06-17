import { useCallback } from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  useUpdateJobStatus,
  type JobDetailApiResponse,
} from "@/services/jobs-service";
import { JobsStatusEnum } from "@/modules/jobs/jobs-list-filters";
import { FinalVisitCompletedModal } from "./FinalVisitCompletedModal";
import { VisitCompletedModal } from "./VisitCompletedModal";
import {
  VISIT_COMPLETION_POPUP_TYPE,
  type VisitCompletionPopupState,
} from "./visitCompletionPopup";

export interface VisitCompletionPopupHostProps {
  popup: VisitCompletionPopupState | null;
  jobDetailRaw?: JobDetailApiResponse;
  onDismiss: () => void;
  onScheduleNewVisit?: () => void;
}

function readClientContext(
  popup: VisitCompletionPopupState,
  jobDetailRaw?: JobDetailApiResponse,
): { clientId: string; clientName?: string; addressId?: string } | null {
  const clientId =
    popup.clientId ||
    (jobDetailRaw?.client_id != null ? String(jobDetailRaw.client_id) : "") ||
    (jobDetailRaw?.client?.id != null ? String(jobDetailRaw.client.id) : "");

  if (!clientId) return null;

  const builtName = [
    jobDetailRaw?.client?.first_name,
    jobDetailRaw?.client?.last_name,
    jobDetailRaw?.client?.company_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const clientName = popup.clientName || builtName || undefined;

  const addressId =
    popup.addressId ||
    (jobDetailRaw?.address_id != null
      ? String(jobDetailRaw.address_id)
      : jobDetailRaw?.address?.id != null
        ? String(jobDetailRaw.address.id)
        : undefined);

  return {
    clientId,
    ...(clientName ? { clientName } : {}),
    ...(addressId ? { addressId } : {}),
  };
}

export function VisitCompletionPopupHost({
  popup,
  jobDetailRaw,
  onDismiss,
  onScheduleNewVisit,
}: VisitCompletionPopupHostProps) {
  const intl = useIntl();
  const navigate = useNavigate();
  const updateJobStatus = useUpdateJobStatus();

  const handleCreateInvoice = useCallback(() => {
    if (!popup) return;
    const client = readClientContext(popup, jobDetailRaw);
    if (!client) {
      toast.error(
        intl.formatMessage({
          id: "jobs.visits.visitCompletedModal.missingClient",
        }),
      );
      return;
    }
    const params = new URLSearchParams({
      from_job: "1",
      client_id: client.clientId,
      job_id: popup.jobId,
    });
    if (client.clientName) {
      params.set("client_name", client.clientName);
    }
    if (client.addressId) {
      params.set("address_id", client.addressId);
    }
    onDismiss();
    navigate(`/invoices/new?${params.toString()}`);
  }, [intl, jobDetailRaw, navigate, onDismiss, popup]);

  const handleLeaveRequiresInvoicing = useCallback(() => {
    if (!popup) return;
    updateJobStatus.mutate(
      { jobId: popup.jobId, status: JobsStatusEnum["Requires Invoices"] },
      {
        onSuccess: () => {
          onDismiss();
          toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
        },
        onError: () => {
          toast.error(
            intl.formatMessage({
              id: "jobs.visits.visitCompletedModal.actionError",
            }),
          );
        },
      },
    );
  }, [intl, onDismiss, popup, updateJobStatus]);

  const handleFinalVisitChoice = useCallback(
    (choice: "close" | "schedule" | "actionRequired") => {
      if (!popup) return;
      const status =
        choice === "close"
          ? jobDetailRaw?.frequency_key === 3
            ? JobsStatusEnum["Archived"]
            : JobsStatusEnum["Requires Invoices"]
          : JobsStatusEnum["Action Required"];
      updateJobStatus.mutate(
        { jobId: popup.jobId, status },
        {
          onSuccess: () => {
            onDismiss();
            toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
            if (choice === "schedule") {
              onScheduleNewVisit?.();
            }
          },
          onError: () => {
            toast.error(
              intl.formatMessage({
                id: "jobs.visits.finalVisitModal.jobStatusError",
              }),
            );
          },
        },
      );
    },
    [intl, onDismiss, onScheduleNewVisit, popup, updateJobStatus],
  );

  if (!popup) return null;

  const isBusy = updateJobStatus.isPending;

  if (popup.type === VISIT_COMPLETION_POPUP_TYPE.VISIT_COMPLETED) {
    return (
      <VisitCompletedModal
        isOpen
        intl={intl}
        isBusy={isBusy}
        onClose={onDismiss}
        onCreateInvoice={handleCreateInvoice}
        onLeaveRequiresInvoicing={handleLeaveRequiresInvoicing}
      />
    );
  }

  return (
    <FinalVisitCompletedModal
      isOpen
      intl={intl}
      isBusy={isBusy}
      onClose={onDismiss}
      onCloseJob={() => handleFinalVisitChoice("close")}
      onScheduleNewVisit={() => handleFinalVisitChoice("schedule")}
      onLeaveActionRequired={() => handleFinalVisitChoice("actionRequired")}
    />
  );
}
