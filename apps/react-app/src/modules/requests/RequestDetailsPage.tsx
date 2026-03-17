import { useCallback, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlinePencilSquare,
  HiOutlineEllipsisVertical,
} from "react-icons/hi2";
import { SyncfusionButton, DropdownMenu } from "@jadwalh-field/ui";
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

export function RequestDetailsPage() {
  const navigate = useNavigate();
  const { requestId } = useParams<{ requestId: string }>();
  const intl = useIntl();
  const isRTL = intl.locale === "ar";
  const { setHideSidebar } = useLayout();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const containerWidth = isMobile ? "w-full" : "w-[960px] max-w-[960px]";
  const {
    data: request,
    isLoading,
    isError,
  } = useServiceRequestDetails(requestId);

  const { mutate: updateRequestStatus } = useUpdateRequestStatus();
  const { mutate: deleteRequest } = useDeleteServiceRequest();

  const handleChangeStatus = useCallback(
    (status: number) => {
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
  }, [requestId, deleteRequest, navigate, handleChangeStatus]);

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  if (isLoading) {
    return <RequestDetailsSkeleton />;
  }


  if (isError || !request) {
    return (
      <div className="-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] flex items-center justify-center">
        <span className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "requests.details.notFound" })}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`-m-6 min-h-[calc(100vh-4rem)] bg-[#f5f5f5] ${isMobile ? "px-4" : "px-0"}`}
    >
      <div className="w-full flex flex-col items-center">
        {/* Page header */}
        <div className="w-full border-b-[0.5px] border-[#3C3C434A]/29 mb-[15px]">
          <div
            className={`flex items-center justify-between py-[15px] ${containerWidth} mx-auto`}
          >
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-foreground hover:opacity-70 transition-opacity bg-transparent border-none cursor-pointer p-0"
            >
              {isRTL ? (
                <HiMiniArrowRight className="w-4 h-4" />
              ) : (
                <HiMiniArrowLeft className="w-4 h-4" />
              )}
              <span className="text-lg font-semibold">{request?.title}</span>
            </button>

            {/* Header actions */}
            <div className="flex items-center gap-2">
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
                    <button
                      type="button"
                      onClick={() => {
                        handleChangeStatus(1);
                        close();  
                      }}
                      className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                    >
                      {intl.formatMessage({ id: "requests.details.archive" })}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleDeleteRequest();
                        close();
                      }}
                      className="w-full text-start px-4 py-2 text-sm text-label hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                    >
                      {intl.formatMessage({ id: "requests.details.delete" })}
                    </button>
                  </>
                )}
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Two-column layout */}
        <div
          className={`flex ${isMobile ? "flex-col" : "flex-row items-start"} gap-4 pb-10 ${containerWidth}`}
        >
          {/* Left column */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            <RequestClientCard request={request ?? undefined} />
            {request?.scheduleAssessments &&
              request?.scheduleAssessments.length > 0 && (
                <ScheduleCard assessments={request?.scheduleAssessments ?? []} />
              )}
          </div>

          {/* Right column */}
          <div
            className={`${isMobile ? "w-full" : "w-[314px]"} shrink-0 space-y-4`}
          >
            <OverviewPanel request={request} />
            <NotesPanel
              moduleInfo={{ moduleId: Number(requestId), module: 2 }}
              notes={request.notes ?? []}
              onChange={() => {}}
              isInAddView={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
