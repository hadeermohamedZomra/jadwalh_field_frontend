import { useCallback, useEffect, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlinePencilSquare,
  HiOutlineEllipsisVertical,
  HiOutlineXMark,
  HiOutlineSquare2Stack,
  HiOutlineDocumentPlus,
  HiOutlinePencil,
  HiOutlineAtSymbol,
  HiOutlineArrowDownTray,
  HiOutlinePrinter,
  HiOutlineChevronDown,
} from "react-icons/hi2";
import { toast } from "react-toastify";
import { SyncfusionButton, DropdownMenu } from "@jadwalh-field/ui";
import { useLayout } from "@/contexts/LayoutContext";
import { useGetJobDetails } from "@/services/jobs-service";
import { RequestClientCard } from "@/modules/requests/components/details/RequestClientCard";

import { NotesPanel } from "@/modules/requests/components/note/NotesPanel";
import { JobDetailsSkeleton } from "@/modules/jobs/components/detail/JobDetailsSkeleton";
// import { useHasPermission } from "@/hooks/usePermission";
import {
  // JobProfitabilityCard,
  JobScheduleTabsCard,
  JobOverviewCard,
} from "@/modules/jobs/components/detail/JobDetailsCards";

export function JobDetailPage() {
  const navigate = useNavigate();
  const { jobId } = useParams<{ jobId: string }>();
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1024px)");
  // const hasUpdate = useHasPermission("clients.jobs.update");

  const { data: jobBundle, isLoading, isError } = useGetJobDetails(
    jobId ?? "",
  );
  const job = jobBundle?.job;

  const handleBack = useCallback(() => {
    navigate("/jobs");
  }, [navigate]);

  const onAddSchedule = useCallback(() => {
    if (!jobId) return;
    navigate(`/jobs/${jobId}/edit`);
  }, [jobId, navigate]);

  const toastSoon = useCallback(
    (id: string) => {
      toast.info(intl.formatMessage({ id }));
    },
    [intl],
  );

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
      <div className="-m-6 min-h-[calc(100vh-4rem)] bg-[#f0f0f0] flex items-center justify-center px-4">
        <span className="text-sm text-gray-500">
          {intl.formatMessage({ id: "jobs.detail.notFound" })}
        </span>
      </div>
    );
  }

  const assessments = job.scheduleAssessments ?? [];
  const containerWidth = isMobile ? "w-full" : "max-w-[1200px]";

  return (
    <div
      className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#F5F5F5] ${isMobile ? "px-4" : "px-6"}`}
    >
      <div className={`mx-auto ${containerWidth} w-full pb-10`}>
        {/* Header — title + Edit + More actions */}
        <div className="border-b border-[#E5E7EB] my-[15px] pt-1 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              className="flex items-center gap-2.5 min-w-0 text-left  border-none  p-0"
            >
              {isRTL ? (
                <HiMiniArrowRight
                  onClick={handleBack}
                  className="w-5 h-5 shrink-0 text-gray-900 cursor-pointer"
                />
              ) : (
                <HiMiniArrowLeft
                  onClick={handleBack}
                  className="w-5 h-5 shrink-0 text-gray-900 cursor-pointer"
                />
              )}
              <span className="text-base md:text-[17px] font-semibold text-gray-900 truncate tracking-tight">
                {job.title}
              </span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {/* {hasUpdate && ( */}
              <SyncfusionButton
                variant="secondary"
                onClick={() => jobId && navigate(`/jobs/${jobId}/edit`)}
                className="!rounded-lg !border-[#E5E7EB] !bg-white !text-gray-900 !shadow-none hover:!bg-gray-50 !h-9"
              >
                <span className="flex items-center gap-2">
                  <HiOutlinePencilSquare className="w-4 h-4 text-gray-700" />
                  {intl.formatMessage({ id: "edit" })}
                </span>
              </SyncfusionButton>
              {/* )} */}
              <div className="hidden">
                <DropdownMenu
                  isRTL={isRTL}
                  width={240}
                  align="right"
                  wrapperClassName="hidden"
                  trigger={
                    <button
                      type="button"
                      disabled={true}
                      className="inline-flex items-center gap-1.5 px-3 h-9 text-sm font-medium border border-[#E5E7EB] rounded-lg bg-white text-gray-900 hover:bg-gray-50"
                    >
                      <HiOutlineEllipsisVertical className="w-4 h-4 text-gray-700" />
                      {intl.formatMessage({ id: "jobs.detail.moreActions" })}
                      <HiOutlineChevronDown className="w-4 h-4 text-gray-500" />
                    </button>
                  }
                >
                  {(close) => (
                    <div className="py-1">
                      <MenuRow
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
                      />
                      <MenuRow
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
                        }}
                      />
                    </div>
                  )}
                </DropdownMenu>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-5 items-start lg:items-stretch">
          <div className="flex-1 min-w-0 flex flex-col gap-4 w-full">
            <RequestClientCard object={job} />
            {/* <JobProfitabilityCard /> */}
            <JobScheduleTabsCard
              assessments={assessments}
              onAddNew={onAddSchedule}
            />
          </div>

          <div className="w-full lg:w-[340px] shrink-0 flex flex-col gap-4">
            {/* <JobQuotationCard job={job} /> */}
            <JobOverviewCard job={job} />
            <NotesPanel
              moduleInfo={{ moduleId: Number(jobId), module: 3 }}
              notes={job.notes ?? []}
              onChange={() => {}}
              isInAddView={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function MenuRow({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-800 hover:bg-gray-50 text-start border-none bg-transparent cursor-pointer"
    >
      <span className="text-gray-500 shrink-0">{icon}</span>
      {label}
    </button>
  );
}
