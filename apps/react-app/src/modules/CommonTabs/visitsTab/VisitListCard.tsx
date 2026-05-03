import type { IntlShape } from "react-intl";
import {
  HiOutlineCheckCircle,
  HiOutlineEllipsisHorizontal,
  HiOutlinePencilSquare,
  HiOutlineTrash,
  HiOutlineUser,
} from "react-icons/hi2";
import { LiaUserSlashSolid } from "react-icons/lia";
import {
  BlackTooltip,
  DropdownMenu,
  StatusBadge,
  type StatusBadgeStatus,
} from "@jadwalh-field/ui";
import type { VisitRow } from "./types";
import { clientBadgeStatus } from "@/modules/clients/utils/clientListMapper";

export interface VisitListCardProps {
  visit: VisitRow;
  intl: IntlShape;
  locale: "en" | "ar";
  onOpen: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onMarkComplete?: () => void;
  onMarkIncomplete?: () => void;
  hideActions?: boolean;
}

export function VisitListCard({
  visit,
  intl,
  locale,
  onOpen,
  onEdit,
  onDelete,
  onMarkComplete,
  onMarkIncomplete,
  hideActions = false,
}: VisitListCardProps) {
  const isCompleted = visit.status_key === 5;
  const markCompleteLabel = intl.formatMessage({
    id: "jobs.visits.markComplete",
  });

  const first = visit.users?.[0];
  const extra = Math.max(0, visit.users?.length - 1);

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
              <p className="text-sm font-medium leading-[20px] text-[#111827]">
                {visit.start_date
                  ? `${visit.start_date} ${visit.start_time ? `, ${visit.start_time}` : ""}`
                  : intl.formatMessage({
                      id: "jobs.visits.unscheduled",
                    })}
              </p>
            </div>

            <StatusBadge
              status={
                clientBadgeStatus(
                  visit.status_key,
                  visit.status_value,
                ) as StatusBadgeStatus
              }
              label={visit.status_value}
              className="shrink-0 h-[18px]! min-h-[18px]!"
              fontSize={10}
              lineHeight="14px"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#6B7280]">
            {first ? (
              <span className="flex min-w-0 items-center gap-1.5">
                <HiOutlineUser
                  className="h-4 w-4 shrink-0 text-[#0D2B46]"
                  aria-hidden
                />
                <span className="truncate text-xs font-medium text-[#6B7280] leading-[18px]">
                  {first.first_name} {first.last_name}
                </span>
                {extra > 0 ? (
                  <span className="shrink-0 text-xs font-normal text-[#9CA3AF] border border-[#6B7280] rounded-[4px] px-0.5 pt-[3px] leading-[11px] relative top-[-2px]">
                    {" "}
                    +{extra}
                  </span>
                ) : null}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[#9CA3AF]">
                <LiaUserSlashSolid
                  className="h-4 w-4 shrink-0 text-[red]"
                  aria-hidden
                />
                <span className="truncate text-xs font-medium text-[#6B7280]">
                  {intl.formatMessage({ id: "jobs.visits.unassigned" })}
                </span>
              </span>
            )}
          </div>
        </div>
        {!hideActions && (
          <div
            className="flex shrink-0 flex-unwrap items-start gap-2"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {!isCompleted ? (
              <BlackTooltip text={markCompleteLabel} className="shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMarkComplete?.();
                  }}
                  aria-label={markCompleteLabel}
                  className="h-5 w-5 hover:bg-gray-200 rounded-lg cursor-pointer inline-flex items-center cursor-pointer justify-center rounded-full border border-transparent text-[#6B7280] transition-colors"
                >
                  <HiOutlineCheckCircle
                    className=" h-5 w-5 text-[#0D2B46] cursor-pointer"
                    aria-hidden
                  />
                </button>
              </BlackTooltip>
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
              {(close) => (
                <>
                  {isCompleted && (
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
                  )}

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
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm text-[#374151] hover:bg-red-50"
                    onClick={() => {
                      close();
                      onDelete?.();
                    }}
                  >
                    <HiOutlineTrash className="h-4 w-4 shrink-0" />
                    {intl.formatMessage({ id: "jobs.visits.deleteVisit" })}
                  </button>
                </>
              )}
            </DropdownMenu>
          </div>
        )}
      </div>
    </article>
  );
}
