import { useIntl } from "react-intl";
import { useSearchParams } from "react-router-dom";
import { RequestProductAndServiceTab } from "./RequestProductAndServiceTab";
import type { ScheduleAssessment } from "@/modules/requests/types";
import { ScheduleCard } from "./ScheduleCard";

const ACCENT_TAB = "#5B4CF5";

const REQUEST_DETAIL_TABS = ["assessment", "products"] as const;
type RequestDetailTabId = (typeof REQUEST_DETAIL_TABS)[number];

export function RequestAssessmentProductsTabs({
  requestId,
  scheduleAssessments,
  statusKey,
  isAssessmentCompleted,
}: {
  requestId: string;
  scheduleAssessments: ScheduleAssessment[];
  statusKey: number;
  isAssessmentCompleted: boolean;
}) {
  const intl = useIntl();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const active: RequestDetailTabId =
    tabParam != null &&
    (REQUEST_DETAIL_TABS as readonly string[]).includes(tabParam)
      ? (tabParam as RequestDetailTabId)
      : "assessment";

  const setActive = (id: RequestDetailTabId) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", id);
        return next;
      },
      { replace: true },
    );
  };

  return (
    <div className="flex min-h-0 w-full flex-col overflow-hidden rounded-xl border border-[#3C3C434A] bg-white shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-1 border-b border-[#3C3C434A] px-1 pt-1">
        <div className="flex min-w-0 flex-1 flex-wrap gap-0">
          {REQUEST_DETAIL_TABS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              className={`cursor-pointer w-fit whitespace-nowrap border-b-2 px-2.5 pb-2.5 pt-2 text-sm font-medium transition-colors -mb-px sm:px-3 ${
                active === id
                  ? "border-b-[2px] border-[#4F46E5] text-[#4F46E5]"
                  : "border-transparent text-[#6B7280]"
              }`}
              style={
                active === id ? { borderBottomColor: ACCENT_TAB } : undefined
              }
            >
              {intl.formatMessage({
                id:
                  id === "assessment"
                    ? "addRequest.onSiteAssessment"
                    : "requests.details.tab.products",
              })}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 p-3 sm:p-3">
        {active === "assessment" &&
          (scheduleAssessments.length > 0 ? (
            <ScheduleCard
              assessments={scheduleAssessments}
              statusKey={statusKey}
              isAssessmentCompleted={isAssessmentCompleted}
            />
          ) : (
            <p className="py-6 text-center text-[13px] text-gray-500">
              {intl.formatMessage({
                id: "requests.details.tab.assessmentEmpty",
              })}
            </p>
          ))}
        {active === "products" && (
          <RequestProductAndServiceTab requestId={requestId} />
        )}
      </div>
    </div>
  );
}
