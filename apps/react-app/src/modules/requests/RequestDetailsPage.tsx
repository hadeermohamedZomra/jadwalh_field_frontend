import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlinePencilSquare,
  HiOutlineEllipsisVertical,
} from "react-icons/hi2";
import {
  SyncfusionButton,
  DropdownMenu,
  DeleteConfirmationModal,
} from "@jadwalh-field/ui";
import { useLayout } from "@/contexts/LayoutContext";
import {
  useServiceRequestDetails,
  useUpdateRequestStatus,
  useDeleteServiceRequest,
} from "@/services/request-service";
import { NotesPanel } from "./components/note/NotesPanel";
import { OverviewPanel } from "./components/details/OverviewPanel";
import { RequestClientCard } from "./components/details/RequestClientCard";
import { ScheduleCard } from "./components/details/ScheduleCard";
import { RequestDetailsSkeleton } from "./components/details/RequestDetailsSkeleton";
import { toast } from "react-toastify";
import { useHasPermission } from "@/hooks/usePermission";

export function RequestDetailsPage() {
  const navigate = useNavigate();
  const { requestId } = useParams<{ requestId: string }>();
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const hasUpdate = useHasPermission("clients.service_requests.update");
  const hasUpdateStatus = useHasPermission(
    "clients.service_requests.update_status",
  );
  const hasDestroy = useHasPermission("clients.service_requests.destroy");
  const hasHeaderActions = hasUpdate || hasUpdateStatus || hasDestroy;
  const hasConvertToJob = useHasPermission(
    "clients.service_requests.convert_to_job",
  );
  const {
    data: request,
    isLoading,
    isError,
  } = useServiceRequestDetails(requestId);

  const { mutate: updateRequestStatus } = useUpdateRequestStatus();
  const { mutate: deleteRequest } = useDeleteServiceRequest();
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  /** Reserves vertical space for fixed `RequestDetailsFormHeader` (same pattern as request form). */
  const requestDetailsFormHeaderRef = useRef<HTMLDivElement>(null);
  const [
    requestDetailsFormHeaderSpacerPx,
    setRequestDetailsFormHeaderSpacerPx,
  ] = useState(64);
  useLayoutEffect(() => {
    const el = requestDetailsFormHeaderRef.current;
    if (!el) return;
    const sync = () => {
      const h = el.getBoundingClientRect().height;
      setRequestDetailsFormHeaderSpacerPx(Math.max(0, Math.round(h)));
    };
    sync();
    const ro = new ResizeObserver(() => sync());
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile, isLoading, request]);

  const handleChangeStatus = useCallback(
    (status?: number) => {
      updateRequestStatus({
        requestId: requestId ?? "",
        status,
      });
    },
    [requestId, updateRequestStatus],
  );

  const handleDeleteRequest = useCallback(() => {
    deleteRequest(
      {
        requestId: requestId ?? "",
      },
      {
        onSuccess: () => {
          navigate("/requests");
        },
        onError: () => {
          toast.error(
            intl.formatMessage({ id: "requests.details.deleteError" }),
          );
        },
      },
    );
  }, [requestId, deleteRequest, navigate, intl]);

  const handleArchiveConfirm = useCallback(() => {
    handleChangeStatus(1);
    setShowArchiveConfirm(false);
  }, [handleChangeStatus]);

  const handleDeleteConfirm = useCallback(() => {
    handleDeleteRequest();
    setShowDeleteConfirm(false);
  }, [handleDeleteRequest]);

  const handleBack = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
    setTimeout(() => {
      navigate("/requests");
    }, 100);
  };

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  if (isLoading) {
    return <RequestDetailsSkeleton />;
  }

  if (isError || !request) {
    return (
      <div
        className="-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] flex items-center justify-center"
        style={{ minHeight: "var(--app-content-height)" }}
      >
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "requests.details.notFound" })}
        </span>
      </div>
    );
  }

  // const handleConvertToJob = () => {
  //   if (!requestId) return;
  //   navigate(`/requests/${requestId}/edit?convert=job`);
  // };

  // const handleConvertToQuote = () => {
  //   if (!requestId) return;
  //   navigate(`/requests/${requestId}/edit?convert=quote`);
  // };

  return (
    <div
      className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] ${isMobile ? "px-4" : "px-0"}`}
      style={{ minHeight: "var(--app-content-height)" }}
    >
      <div className="w-full flex flex-col items-center">
        {/* Page header */}
        <div
          ref={requestDetailsFormHeaderRef}
          className="fixed top-[64px] min-h-[64px] left-0 right-0  z-10 mb-[15px] w-full border-b-[0.5px] border-[#3C3C434A] bg-[#f5f5f5] mb-[15px]"
        >
          <div
            className={`flex flex-col md:flex-row  items-start md:items-center gap-4 md:gap-0 justify-between py-[15px] ${containerWidth} mx-auto`}
          >
            <div className="flex items-center gap-2 text-foreground bg-transparent border-none p-0">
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
              <span className="text-lg font-semibold">{request?.title}</span>
            </div>

            {/* Header actions */}
            {hasHeaderActions && (
              <div className="flex items-center gap-2">
                {hasUpdate && (
                  <SyncfusionButton
                    variant="secondary"
                    onClick={() =>
                      requestId && navigate(`/requests/${requestId}/edit`)
                    }
                  >
                    <span className="flex items-center gap-2">
                      <HiOutlinePencilSquare
                        style={{ width: 16, height: 16, flexShrink: 0 }}
                      />
                      {intl.formatMessage({ id: "requests.details.edit" })}
                    </span>
                  </SyncfusionButton>
                )}

                {(hasUpdateStatus || hasDestroy) && (
                  <DropdownMenu
                    isRTL={isRTL}
                    width={160}
                    trigger={
                      <button
                        type="button"
                        className="flex items-center gap-1.5 px-3 h-[34px] text-sm font-medium border border-[#D1D5DB] rounded-lg bg-white text-label hover:bg-gray-50 cursor-pointer transition-colors"
                      >
                        <HiOutlineEllipsisVertical className="w-4 h-4" />
                        {intl.formatMessage({ id: "settings.more" })}
                      </button>
                    }
                  >
                    {(close) => (
                      <>
                        {hasUpdateStatus && (
                          <button
                            type="button"
                            onClick={() => {
                              if (request.statusKey !== 1) {
                                setShowArchiveConfirm(true);
                                close();
                              } else {
                                handleChangeStatus(undefined);
                                close();
                              }
                            }}
                            className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                          >
                            {request.statusKey !== 1
                              ? intl.formatMessage({
                                  id: "requests.details.archive",
                                })
                              : intl.formatMessage({
                                  id: "client.list.unarchive",
                                })}
                          </button>
                        )}
                        {hasDestroy && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowDeleteConfirm(true);
                              close();
                            }}
                            className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                          >
                            {intl.formatMessage({
                              id: "requests.details.delete",
                            })}
                          </button>
                        )}
                        {hasConvertToJob && (
                          <button
                            type="button"
                            disabled={request.statusKey !== 1}
                            onClick={() =>
                              navigate(
                                `/requests/${requestId}/edit?convert=job`,
                              )
                            }
                            className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {intl.formatMessage({
                              id: "requests.details.convertToJob",
                            })}
                          </button>
                        )}
                      </>
                    )}
                  </DropdownMenu>
                )}
              </div>
            )}
          </div>
        </div>

        <div
          className="mb-7 shrink-0"
          style={{ height: requestDetailsFormHeaderSpacerPx }}
          aria-hidden
        />

        {/* Two-column layout */}
        <div
          className={`flex ${isMobile ? "flex-col" : "flex-row items-start"} gap-4 pb-10 ${containerWidth}`}
        >
          {/* Left column */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            <RequestClientCard object={request} />
            {request?.scheduleAssessments &&
              request?.scheduleAssessments.length > 0 && (
                <ScheduleCard
                  assessments={request?.scheduleAssessments ?? []}
                />
              )}
            {/* <div className="w-full bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29">
              <div className="flex items-center justify-between px-4 py-3 border-b-[0.5px] border-[#3C3C434A]/29">
                <h3 className="text-sm font-semibold text-foreground">
                  {intl.formatMessage({ id: "requests.details.quotation" })}
                </h3>
                <button
                  type="button"
                  onClick={handleConvertToQuote}
                  className="text-sm font-medium text-[var(--color-text-primary)] hover:opacity-80 transition-opacity bg-transparent border-none cursor-pointer"
                >
                  {intl.formatMessage({
                    id: "requests.details.convertToQuote",
                  })}
                </button>
              </div>
              <div className="px-4 py-4">
                <p className="text-sm text-[#6B7280]">
                  {intl.formatMessage({ id: "requests.details.noQuotation" })}
                </p>
              </div>
            </div> */}
          </div>

          {/* Right column */}
          <div
            className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
          >
            <OverviewPanel request={request} />
            <NotesPanel
              moduleInfo={{
                moduleId: Number(requestId),
                module: "service_request",
              }}
              notes={request.notes ?? []}
              onChange={() => {}}
              isInAddView={false}
            />
          </div>
        </div>
      </div>

      <DeleteConfirmationModal
        isOpen={showArchiveConfirm}
        title={intl.formatMessage({
          id: "requests.details.archiveConfirmTitle",
        })}
        message={intl.formatMessage({
          id: "requests.details.archiveConfirmMessage",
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
          id: "requests.details.deleteConfirmTitle",
        })}
        message={intl.formatMessage({
          id: "requests.details.deleteConfirmMessage",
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
