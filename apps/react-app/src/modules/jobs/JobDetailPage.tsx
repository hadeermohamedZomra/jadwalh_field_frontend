import {
  useCallback,
  useEffect,
  useRef,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlinePencilSquare,
} from "react-icons/hi2";
import {
  SyncfusionButton,
  DropdownMenu,
  DeleteConfirmationModal,
} from "@jadwalh-field/ui";
import { useLayout } from "@/contexts/LayoutContext";
import {
  useGetJobDetails,
  useUpdateJobStatus,
  useDeleteJob,
} from "@/services/jobs-service";
import { RequestClientCard } from "@/modules/requests/components/details/RequestClientCard";

import { NotesPanel } from "@/modules/requests/components/note/NotesPanel";
import { JobDetailsSkeleton } from "@/modules/jobs/components/detail/JobDetailsSkeleton";
import {
  JobScheduleTabsCard,
  JobOverviewCard,
} from "@/modules/jobs/components/detail/JobDetailsCards";
import {
  HiOutlineEllipsisVertical,
  HiOutlineChevronDown,
} from "react-icons/hi2";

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

  const { mutate: deleteJob } = useDeleteJob();

  /** Reserves vertical space for fixed `AddRequestFormHeader` (same pattern as client form). */
  const addJobFormHeaderRef = useRef<HTMLDivElement>(null);
  const [addJobFormHeaderSpacerPx, setAddJobFormHeaderSpacerPx] = useState(64);

  useLayoutEffect(() => {
    const el = addJobFormHeaderRef.current;
    if (!el) return;
    const sync = () => {
      // Prefer layout box height (content can wrap; never use a fixed h-[…] on the bar).
      const h = el.getBoundingClientRect().height;
      setAddJobFormHeaderSpacerPx(Math.max(0, Math.round(h)));
    };
    sync();
    const ro = new ResizeObserver(() => sync());
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile, isLoading, isError, job]);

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
    deleteJob(jobId ?? "", {
      onSuccess: () => {
        navigate("/jobs");
      },
    });
    setShowDeleteConfirm(false);
  }, [deleteJob, jobId]);

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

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
    <div className={`-m-6 bg-[#f5f5f5] ${isMobile ? "px-4" : "px-0"}`}>
      <div className="w-full flex flex-col items-center">
        {/* Page header — stays under app header while scrolling main */}
        <div className="fixed top-[64px] min-h-[64px] left-0 right-0  z-10 mb-[15px] w-full border-b-[0.5px] border-[#3C3C434A] bg-[#f5f5f5]">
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
                    className="flex items-center gap-1.5 px-3 h-[34px] text-sm font-medium border border-[#D1D5DB] rounded-lg bg-white text-label hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <HiOutlineEllipsisVertical className="w-4 h-4" />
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
                          updateJobStatus(undefined);
                        }
                      }}
                    />
                    <MenuRow
                      label={intl.formatMessage({
                        id: "requests.details.delete",
                      })}
                      onClick={() => {
                        setShowDeleteConfirm(true);
                        close();
                      }}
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

        <div
          className="mb-7 shrink-0"
          style={{ height: addJobFormHeaderSpacerPx / 2 }}
          aria-hidden
        />

        {/* Two-column layout */}
        <div
          className={`flex ${isMobile ? "flex-col" : "flex-row items-start"} mt-5 gap-4 pb-10 ${containerWidth}`}
        >
          {/* Left column */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            <RequestClientCard object={job} />
            <JobScheduleTabsCard jobId={jobId} />
          </div>

          {/* Right column */}
          <div
            className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
          >
            <JobOverviewCard job={job} />
            <NotesPanel
              moduleInfo={{ moduleId: Number(jobId), module: "job" }}
              notes={job.notes ?? []}
              onChange={() => {}}
              isInAddView={false}
            />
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
        title={intl.formatMessage({
          id: "jobs.details.deleteConfirmTitle",
        })}
        message={intl.formatMessage({
          id: "jobs.details.deleteConfirmMessage",
        })}
        onConfirm={handleDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        cancelLabel={intl.formatMessage({ id: "client.details.deleteTag.no" })}
        confirmLabel={intl.formatMessage({
          id: "client.details.deleteTag.yes",
        })}
      />
    </div>
  );
}

function MenuRow({
  icon,
  label,
  onClick,
}: {
  icon?: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-label hover:bg-gray-50 text-start border-none bg-transparent cursor-pointer"
    >
      {icon && <span className="text-gray-500 shrink-0">{icon}</span>}
      {label}
    </button>
  );
}
