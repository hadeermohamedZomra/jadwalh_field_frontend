import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlinePencilSquare,
} from "react-icons/hi2";
import { IoIosInformationCircle } from "react-icons/io";
import {
  SyncfusionButton,
  DropdownMenu,
  DeleteConfirmationModal,
  SyncfusionCheckbox,
  SyncfusionFieldRadio,
} from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import { useLayout } from "@/contexts/LayoutContext";
import {
  boundedScrollRootClassName,
  useBoundedScrollRootRef,
} from "@/hooks/useBoundedScrollRoot";
import {
  useGetJobDetails,
  useUpdateJobStatus,
  useDeleteJob,
  useGetJobVisitsCount,
  useOpenCloseJob,
} from "@/services/jobs-service";
import { RequestClientCard } from "@/modules/requests/components/details/RequestClientCard";

import { NotesPanel } from "@/modules/requests/components/note/NotesPanel";
import { JobDetailsSkeleton } from "@/modules/jobs/components/detail/JobDetailsSkeleton";
import {
  JobScheduleTabsCard,
  JobOverviewCard,
} from "@/modules/jobs/components/detail/JobDetailsCards";
import {
  HiOutlineChevronDown,
  HiOutlineDocumentPlus,
  HiOutlineEllipsisHorizontal,
} from "react-icons/hi2";
import { ViewCustomFields } from "../customFields/ViewCustomFields";

export function JobDetailPage() {
  const navigate = useNavigate();
  const { jobId } = useParams<{ jobId: string }>();
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";

  const { data: jobBundle, isLoading, isError } = useGetJobDetails(jobId ?? "");
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const job = jobBundle?.job;
  const { mutate: updateJob } = useUpdateJobStatus();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showCloseJobModal, setShowCloseJobModal] = useState(false);
  const [closeJobAction, setCloseJobAction] = useState<1 | 2 | null>(null);
  /** User must check this to allow delete (visits / consequences acknowledged). */
  const [deleteJobAcknowledged, setDeleteJobAcknowledged] = useState(false);
  /** Red strip only after user clicks Delete / Yes without checking the box first. */
  const [showDeleteAckWarning, setShowDeleteAckWarning] = useState(false);
  const { mutate: deleteJob } = useDeleteJob();
  const { mutate: openCloseJob, isPending: openClosePending } =
    useOpenCloseJob();
  const {
    data: visitsCount,
    refetch: refetchVisitsCount,
    isFetching: isVisitsCountFetching,
  } = useGetJobVisitsCount(jobId ?? "", { enabled: false });
  const totalVisits = Number(visitsCount?.total ?? 0);
  const pastVisits = Number(visitsCount?.past ?? 0);
  const futureVisits = Number(visitsCount?.future ?? 0);
  const hasNoIncompleteVisits = pastVisits <= 0 && totalVisits <= 0;
  const isJobClosed = isClosedJob(job?.statusKey, job?.statusLabel);

  const handleBack = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
    setTimeout(() => {
      navigate("/jobs");
    }, 100);
  }, [navigate]);

  const updateJobStatus = useCallback(
    (status?: number) => {
      updateJob({
        jobId: jobId ?? "",
        status,
      });
    },
    [jobId, updateJob],
  );

  const handleArchiveConfirm = useCallback(() => {
    updateJobStatus(8);
    setShowArchiveConfirm(false);
  }, [updateJobStatus]);

  const handleDeleteConfirm = useCallback(() => {
    if (totalVisits > 0 && !deleteJobAcknowledged) {
      setShowDeleteAckWarning(true);
      return;
    }
    deleteJob(jobId ?? "", {
      onSuccess: () => {
        navigate("/jobs");
      },
    });
    setShowDeleteConfirm(false);
    setDeleteJobAcknowledged(false);
    setShowDeleteAckWarning(false);
  }, [deleteJob, deleteJobAcknowledged, jobId, navigate, totalVisits]);

  const handleOpenDeleteConfirm = useCallback(async () => {
    if (!jobId) return;
    setDeleteJobAcknowledged(false);
    setShowDeleteAckWarning(false);
    const result = await refetchVisitsCount();
    if (result.isError) {
      toast.error(
        intl.formatMessage({ id: "jobs.detail.visitsCountRequestFailed" }),
      );
      return;
    }
    setShowDeleteConfirm(true);
  }, [intl, jobId, refetchVisitsCount]);

  const handleReopenJob = useCallback(() => {
    openCloseJob(
      {
        jobId: jobId ?? "",
        payload: { action: 0 },
      },
      {
        onSuccess: () => {
          toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
        },
        onError: () => {
          toast.error(
            intl.formatMessage({ id: "jobs.detail.closeJobRequestFailed" }),
          );
        },
      },
    );
  }, [intl, jobId, openCloseJob]);

  const handleOpenCloseJobModal = useCallback(async () => {
    if (!jobId) return;
    setCloseJobAction(null);
    const result = await refetchVisitsCount();
    if (result.isError) {
      toast.error(
        intl.formatMessage({ id: "jobs.detail.visitsCountRequestFailed" }),
      );
      return;
    }
    setShowCloseJobModal(true);
  }, [intl, jobId, refetchVisitsCount]);

  const handleCloseJobConfirm = useCallback(() => {
    const resolvedCloseAction =
      closeJobAction ?? (hasNoIncompleteVisits ? 2 : null);
    if (resolvedCloseAction == null) return;
    openCloseJob(
      {
        jobId: jobId ?? "",
        payload: { action: 1, close_action: resolvedCloseAction },
      },
      {
        onSuccess: () => {
          setShowCloseJobModal(false);
          setCloseJobAction(null);
          toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
        },
        onError: () => {
          toast.error(
            intl.formatMessage({ id: "jobs.detail.closeJobRequestFailed" }),
          );
        },
      },
    );
  }, [closeJobAction, hasNoIncompleteVisits, intl, jobId, openCloseJob]);

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const deleteJobInfo = (
    <div className="flex flex-col gap-2">
      {totalVisits > 0 && showDeleteAckWarning && (
        <div className="flex items-center gap-1 text-sm text-[#B91C1C] bg-[#FEE2E2] p-2 rounded-md">
          <div
            className="box-border flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[#B91C1C] bg-[#B91C1C]"
            aria-hidden
          >
            <IoIosInformationCircle className="h-3.5 w-3.5 text-white" />
          </div>
          {intl.formatMessage({ id: "jobs.detail.deleteJobInfoConfirm" })}
        </div>
      )}

      <p className="text-sm text-[#374151]">
        {totalVisits > 0
          ? intl.formatMessage({ id: "jobs.detail.deleteJobInfo" })
          : intl.formatMessage({
              id: "jobs.details.deleteConfirmMessage",
            })}
      </p>
      {totalVisits > 0 && (
        <SyncfusionCheckbox
          checked={deleteJobAcknowledged}
          label={`${totalVisits} ${intl.formatMessage({ id: "jobs.detail.deleteJobInfoVisits" })}`}
          change={(checked) => {
            setDeleteJobAcknowledged(checked);
            if (checked) setShowDeleteAckWarning(false);
          }}
        />
      )}
    </div>
  );
  const closeJobInfo = (
    <div className="flex flex-col gap-3">
      {pastVisits > 0 && (
        <SyncfusionFieldRadio
          name="close-job-action"
          value="1"
          checked={closeJobAction === 1}
          label={intl.formatMessage(
            { id: "jobs.detail.closeJobOptionCompleteAndRemove" },
            { past: pastVisits, future: futureVisits },
          )}
          change={(value) => setCloseJobAction(value === "1" ? 1 : 2)}
          disabled={openClosePending}
          className="close-job-action-radio"
          enableRtl={isRTL}
        />
      )}
      {totalVisits > 0 && (
        <SyncfusionFieldRadio
          name="close-job-action"
          value="2"
          checked={closeJobAction === 2}
          label={intl.formatMessage(
            { id: "jobs.detail.closeJobOptionRemoveIncomplete" },
            { total: totalVisits },
          )}
          change={(value) => setCloseJobAction(value === "1" ? 1 : 2)}
          disabled={openClosePending}
          className="close-job-action-radio"
          enableRtl={isRTL}
        />
      )}
      {pastVisits <= 0 && totalVisits <= 0 && (
        <p className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "jobs.detail.closeJobNoVisits" })}
        </p>
      )}
    </div>
  );
  const jobDetailMainVisible =
    Boolean(jobId) && !isLoading && !isError && !!job;
  const jobDetailScrollRef = useBoundedScrollRootRef(jobDetailMainVisible);

  if (!jobId) {
    return <div>Job ID is required</div>;
  }

  if (isLoading) {
    return <JobDetailsSkeleton />;
  }

  if (isError || !job) {
    return (
      <div className="-m-6 bg-[#f5f5f5] flex items-center justify-center px-4">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "jobs.detail.notFound" })}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE] ${isMobile ? "px-4" : "px-0"}`}
    >
      <style>{`
        .e-dialog.custom-modal-dialog.close-job-confirmation-modal .e-dlg-header,
        .e-dialog.custom-modal-dialog.close-job-confirmation-modal .e-dlg-header-content {
          font-size: 16px !important;
          line-height: 24px !important;
        }
        .close-job-confirmation-modal .close-job-action-radio .e-label {
          font-size: 12px !important;
          line-height: 18px !important;
        }
      `}</style>
      <div
        ref={jobDetailScrollRef}
        tabIndex={-1}
        className={boundedScrollRootClassName}
      >
        {/* Page header — sticky inside this scroll area */}
        <div className="sticky top-0 z-10 flex w-full shrink-0 min-h-[64px] border-b-[0.5px] border-[#E5E7EB] bg-[#EEEEEE]">
          <div
            className={`mx-auto flex flex-col items-start justify-between gap-4 py-[15px] md:flex-row md:items-center md:gap-0 ${containerWidth}`}
          >
            <div className="flex items-center gap-2 text-foreground bg-transparent border-none p-0 min-w-0">
              {isRTL ? (
                <HiMiniArrowRight
                  onClick={handleBack}
                  className="h-5 w-5 shrink-0 cursor-pointer"
                />
              ) : (
                <HiMiniArrowLeft
                  onClick={handleBack}
                  className="h-5 w-5 shrink-0 cursor-pointer"
                />
              )}
              <span className="text-lg font-semibold truncate">
                {job.title}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <SyncfusionButton
                variant="secondary"
                onClick={() => jobId && navigate(`/jobs/${jobId}/edit`)}
              >
                <span className="flex items-center gap-2">
                  <HiOutlinePencilSquare
                    style={{ width: 16, height: 16, flexShrink: 0 }}
                  />
                  {intl.formatMessage({ id: "edit" })}
                </span>
              </SyncfusionButton>

              <DropdownMenu
                isRTL={isRTL}
                width={160}
                align="right"
                trigger={
                  <button
                    type="button"
                    className="flex items-center gap-1.5 px-3 h-[38px] text-sm font-medium border border-[#D1D5DB] rounded-lg bg-white text-label hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <HiOutlineEllipsisHorizontal className="w-4 h-4" />
                    {intl.formatMessage({ id: "settings.more" })}
                    <HiOutlineChevronDown className="w-4 h-4 opacity-70" />
                  </button>
                }
              >
                {(close) => (
                  <div className="py-1">
                    <MenuRow
                      label={
                        job.statusKey !== 8
                          ? intl.formatMessage({
                              id: "requests.details.archive",
                            })
                          : intl.formatMessage({
                              id: "client.list.unarchive",
                            })
                      }
                      onClick={() => {
                        if (job.statusKey !== 8) {
                          setShowArchiveConfirm(true);
                          close();
                        } else {
                          updateJobStatus();
                        }
                      }}
                    />
                    <MenuRow
                      label={
                        isJobClosed
                          ? intl.formatMessage({ id: "jobs.detail.reopenJob" })
                          : intl.formatMessage({
                              id: "jobs.detail.actionCloseJob",
                            })
                      }
                      onClick={() => {
                        close();
                        if (isJobClosed) {
                          handleReopenJob();
                          return;
                        }
                        void handleOpenCloseJobModal();
                      }}
                      disabled={isVisitsCountFetching}
                    />
                    <MenuRow
                      icon={<HiOutlineDocumentPlus className="w-4 h-4" />}
                      label={intl.formatMessage({
                        id: "jobs.detail.actionCreateInvoice",
                      })}
                      onClick={() => {
                        close();
                        if (!job?.clientId || !jobId) return;
                        const addressId = jobBundle?.raw?.address?.id;
                        const params = new URLSearchParams({
                          from_job: "1",
                          client_id: String(job.clientId),
                          job_id: String(jobId),
                        });
                        if (addressId != null && addressId > 0) {
                          params.set("address_id", String(addressId));
                        }
                        navigate(`/invoices/new?${params.toString()}`);
                      }}
                    />
                    <MenuRow
                      label={intl.formatMessage({
                        id: "requests.details.delete",
                      })}
                      onClick={() => {
                        close();
                        void handleOpenDeleteConfirm();
                      }}
                      disabled={isVisitsCountFetching}
                    />
                    {/* <MenuRow
                      icon={<HiOutlineXMark className="w-4 h-4" />}
                      label={intl.formatMessage({
                        id: "jobs.detail.actionCloseJob",
                      })}
                      onClick={() => {
                        close();
                        toastSoon("jobs.detail.actionComingSoon");
                      }}
                    />

                    <MenuRow
                      icon={<HiOutlineSquare2Stack className="w-4 h-4" />}
                      label={intl.formatMessage({
                        id: "jobs.detail.actionCreateSimilar",
                      })}
                      onClick={() => {
                        close();
                        toastSoon("jobs.detail.actionComingSoon");
                      }}
                    /> */}
                    {/* <MenuRow
                      icon={<HiOutlineSquare2Stack className="w-4 h-4" />}
                      label={intl.formatMessage({
                        id: "jobs.detail.actionCreateSimilar",
                      })}
                      onClick={() => {
                        close();
                        toastSoon("jobs.detail.actionComingSoon");
                      }}
                    />
                    <MenuRow
                      icon={<HiOutlineDocumentPlus className="w-4 h-4" />}
                      label={intl.formatMessage({
                        id: "jobs.detail.actionCreateInvoice",
                      })}
                      onClick={() => {
                        close();
                        toastSoon("jobs.detail.actionComingSoon");
                      }}
                    />
                    <MenuRow
                      icon={<HiOutlinePencil className="w-4 h-4" />}
                      label={intl.formatMessage({
                        id: "jobs.detail.actionCollectSignature",
                      })}
                      onClick={() => {
                        close();
                        toastSoon("jobs.detail.actionComingSoon");
                      }}
                    /> */}
                    {/* <MenuRow
                      icon={<HiOutlineAtSymbol className="w-4 h-4" />}
                      label={intl.formatMessage({
                        id: "jobs.detail.actionEmailCosts",
                      })}
                      onClick={() => {
                        close();
                        toastSoon("jobs.detail.actionComingSoon");
                      }}
                    />
                    <MenuRow
                      icon={<HiOutlineArrowDownTray className="w-4 h-4" />}
                      label={intl.formatMessage({
                        id: "jobs.detail.actionDownloadPdf",
                      })}
                      onClick={() => {
                        close();
                        toastSoon("jobs.detail.actionComingSoon");
                      }}
                    />
                    <MenuRow
                      icon={<HiOutlinePrinter className="w-4 h-4" />}
                      label={intl.formatMessage({
                        id: "jobs.detail.actionPrint",
                      })}
                      onClick={() => {
                        close();
                        toastSoon("jobs.detail.actionComingSoon");
                      }} */}
                    {/* /> */}
                  </div>
                )}
              </DropdownMenu>
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col items-center">
          {/* Two-column layout */}
          <div
            className={`flex ${isMobile ? "flex-col" : "flex-row items-start"} mt-5 gap-4 pb-10 ${containerWidth}`}
          >
            {/* Left column */}
            <div className="flex-1 min-w-0 flex flex-col gap-4">
              <RequestClientCard object={job} />
              <JobScheduleTabsCard jobId={jobId} jobDetailRaw={jobBundle.raw} />
            </div>

            {/* Right column */}
            <div
              className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
            >
              <JobOverviewCard job={job} />
              {job?.customFields?.length ? (
                <ViewCustomFields fields={job.customFields} />
              ) : null}
              <NotesPanel
                moduleInfo={{ moduleId: Number(jobId), module: "job" }}
                notes={job.notes ?? []}
                onChange={() => {}}
                isInAddView={false}
              />
            </div>
          </div>
        </div>
      </div>
      <DeleteConfirmationModal
        isOpen={showArchiveConfirm}
        title={intl.formatMessage({
          id: "jobs.details.archiveConfirmTitle",
        })}
        message={intl.formatMessage({
          id: "jobs.details.archiveConfirmMessage",
        })}
        onConfirm={handleArchiveConfirm}
        onClose={() => setShowArchiveConfirm(false)}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteTag.yes",
        })}
      />
      <DeleteConfirmationModal
        isOpen={showDeleteConfirm}
        title={`${intl.formatMessage({
          id: "jobs.details.deleteConfirmTitle",
        })} ${job.jobId}`}
        children={deleteJobInfo}
        onConfirm={handleDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setDeleteJobAcknowledged(false);
          setShowDeleteAckWarning(false);
        }}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteTag.yes",
        })}
      />
      <DeleteConfirmationModal
        isOpen={showCloseJobModal}
        onClose={() => {
          if (openClosePending) return;
          setShowCloseJobModal(false);
          setCloseJobAction(null);
        }}
        title={intl.formatMessage({
          id: hasNoIncompleteVisits
            ? "jobs.detail.closeJobModalTitle"
            : "jobs.detail.closeJobModalTitleWithIncompleteVisits",
        })}
        className="close-job-confirmation-modal"
        maxWidth="400px"
        children={closeJobInfo}
        onConfirm={handleCloseJobConfirm}
        cancelLabel={intl.formatMessage({ id: "cancel" })}
        confirmLabel={intl.formatMessage({ id: "jobs.detail.actionCloseJob" })}
        confirmDisabled={
          openClosePending || (!hasNoIncompleteVisits && closeJobAction == null)
        }
      />
    </div>
  );
}

function isClosedJob(
  statusKey: number | undefined,
  statusLabel: string | undefined,
): boolean {
  if (statusKey === 5) return true;
  const normalized = (statusLabel ?? "").trim().toLowerCase();
  if (!normalized) return false;
  return normalized.includes("closed") || normalized.includes("مغلق");
}

function MenuRow({
  icon,
  label,
  onClick,
  disabled = false,
}: {
  icon?: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-label hover:bg-gray-50 text-start border-none bg-transparent cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
    >
      {icon && <span className="text-gray-500 shrink-0">{icon}</span>}
      {label}
    </button>
  );
}
