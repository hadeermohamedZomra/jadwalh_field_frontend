import type { IntlShape } from "react-intl";
import {
  HiOutlineCalendarDays,
  HiOutlineCheckCircle,
  HiOutlineEllipsisHorizontal,
  HiOutlinePencilSquare,
  HiOutlineTrash,
  HiOutlineUser,
} from "react-icons/hi2";
import {
  DropdownMenu,
  StatusBadge,
  type StatusBadgeStatus,
} from "@jadwalh-field/ui";
import type { VisitRecord } from "./types";
import {
  deriveVisitStatus,
  formatCompletedOnLine,
  formatVisitSchedulePrimaryLine,
} from "./visitListUtils";

export interface VisitListCardProps {
  visit: VisitRecord;
  intl: IntlShape;
  locale: "en" | "ar";
  dateFormat?: string;
  timeFormat?: string;
  onOpen: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onMarkComplete?: () => void;
  onMarkIncomplete?: () => void;
}

export function VisitListCard({
  visit,
  intl,
  locale,
  dateFormat,
  timeFormat,
  onOpen,
  onEdit,
  onDelete,
  onMarkComplete,
  onMarkIncomplete,
}: VisitListCardProps) {
  const status = deriveVisitStatus(visit);
  const isCompleted = status === "completed";

  const unscheduledLabel = intl.formatMessage({
    id: "jobs.visits.unscheduled",
  });
  const scheduleLaterLabel = intl.formatMessage({
    id: "jobs.visits.scheduleLaterLabel",
  });
  const primaryLine = formatVisitSchedulePrimaryLine(visit, {
    locale,
    dateFormat,
    timeFormat,
    unscheduledLabel,
    scheduleLaterLabel,
  });

  const statusLabel = intl.formatMessage({
    id: `jobs.visits.status.${status}`,
  });
  const completedOnText = isCompleted
    ? formatCompletedOnLine(visit, { locale, dateFormat, timeFormat })
    : "";

  const first = visit.assigned_team_member_ids[0];
  const extra = Math.max(0, visit.assigned_team_member_ids.length - 1);

  return (
    <article
      className="rounded-xl border border-[#E5E7EB] bg-white p-3 cursor-pointer min-h-[70px]! md:h-[70px]! min-w-[300px]! hover:bg-gray-50 transition-colors"
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-[20px] text-[#111827]">
                {primaryLine}
              </p>
            </div>

            <StatusBadge
              status={status as StatusBadgeStatus}
              label={statusLabel}
              className="shrink-0 h-[18px]! min-h-[18px]!"
              fontSize={10}
              lineHeight="14px"
            />
          </div>

          {isCompleted && completedOnText ? (
            <p className="flex items-start gap-1.5 text-sm text-[#6B7280]">
              <HiOutlineCalendarDays
                className="h-4 w-4 shrink-0 text-[#0D2B46]"
                aria-hidden
              />
              <span>
                {intl.formatMessage(
                  { id: "jobs.visits.completeOnLine" },
                  { datetime: completedOnText },
                )}
              </span>
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#6B7280]">
            {first ? (
              <span className="flex min-w-0 items-center gap-1.5">
                <HiOutlineUser
                  className="h-4 w-4 shrink-0 text-[#0D2B46]"
                  aria-hidden
                />
                <span className="truncate text-xs font-medium text-[#6B7280] leading-[18px]">
                  {first.name}
                </span>
                {extra > 0 ? (
                  <span className="shrink-0 text-xs font-normal text-[#9CA3AF]">
                    {" "}
                    +{extra}
                  </span>
                ) : null}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[#9CA3AF]">
                <HiOutlineUser
                  className="h-4 w-4 shrink-0 text-[#0D2B46]"
                  aria-hidden
                />
                <span className="truncate text-xs font-medium text-[#6B7280]">
                  {intl.formatMessage({ id: "jobs.visits.unassigned" })}
                </span>
              </span>
            )}
          </div>
        </div>

        <div
          className="flex shrink-0 flex-unwrap items-start gap-2"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {!isCompleted ? (
            <button
              type="button"
              title={intl.formatMessage({ id: "jobs.visits.markComplete" })}
              onClick={(e) => {
                e.stopPropagation();
                onMarkComplete?.();
              }}
              className="h-5 w-5 hover:bg-gray-200 rounded-lg cursor-pointer inline-flex items-center cursor-pointer justify-center rounded-full border border-transparent text-[#6B7280] transition-colors"
            >
              <HiOutlineCheckCircle
                className=" h-4 w-4 text-[#0D2B46] cursor-pointer"
                aria-hidden
              />
            </button>
          ) : null}

          <DropdownMenu
            isRTL={locale === "ar"}
            width={200}
            trigger={
              <button
                type="button"
                className="h-5 w-5 hover:bg-gray-200 rounded-lg cursor-pointer inline-flex items-center cursor-pointer justify-center rounded-full border border-transparent text-[#6B7280] transition-colors"
              >
                <HiOutlineEllipsisHorizontal className="h-4 w-4 text-[#0D2B46]" />
              </button>
            }
          >
            {(close) =>
              isCompleted ? (
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm text-[#374151] hover:bg-gray-50"
                  onClick={() => {
                    close();
                    onMarkIncomplete?.();
                  }}
                >
                  <HiOutlineCheckCircle className="h-4 w-4 shrink-0 text-[#6B7280]" />
                  {intl.formatMessage({ id: "jobs.visits.markIncomplete" })}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm text-[#374151] hover:bg-gray-50"
                    onClick={() => {
                      close();
                      onEdit?.();
                    }}
                  >
                    <HiOutlinePencilSquare className="h-4 w-4 shrink-0" />
                    {intl.formatMessage({ id: "jobs.visits.editVisit" })}
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm text-[#DC2626] hover:bg-red-50"
                    onClick={() => {
                      close();
                      onDelete?.();
                    }}
                  >
                    <HiOutlineTrash className="h-4 w-4 shrink-0" />
                    {intl.formatMessage({ id: "jobs.visits.deleteVisit" })}
                  </button>
                </>
              )
            }
          </DropdownMenu>
        </div>
      </div>
    </article>
  );
}
