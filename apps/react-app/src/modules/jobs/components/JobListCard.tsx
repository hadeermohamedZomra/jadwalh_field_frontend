import {  FiMapPin } from "react-icons/fi";
import { StatusBadge } from "@jadwalh-field/ui";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";
import { MdOutlineNumbers } from "react-icons/md";

export interface JobListCardProps {
  status: StatusBadgeStatus;
  statusLabel: string;
  /** Top-right price (e.g. "1,072.00 SAR") */
  // priceLabel: string;
  clientName: string;
  titleKey: number;
  titleValue: string;
  /** Company under client name; omit when absent */
  companyName?: string;
  /** Calendar: first visit / “Next 30 days” / date */
  // scheduleLabel: string;
  /** Pin: “1 address” */
  addressSummary: string;
  /** User icon column (assignee count / id) */
  jobNumber: string;
  onClick?: () => void;
  className?: string; 
  clientId?: number;
}

/**
 * Jobs list card — aligned with Figma: soft border, light shadow, bold name + grey company,
 * footer as three equal columns (calendar | pin | user).
 */
export function JobListCard({
  status,
  statusLabel,
  // priceLabel,
  clientName,
  clientId,
  titleKey,
  titleValue,
  companyName,
  // scheduleLabel,
  addressSummary,
  onClick,
  className = "",
  jobNumber,
}: JobListCardProps) {
  const showCompany = companyName != null && companyName.trim() !== "";

  return (
    <article
      role={onClick ? "button" : undefined}
      onClick={onClick}
      className={`
        group relative flex w-full min-h-[146px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white text-left
        shadow-[0_1px_3px_rgba(0,0,0,0.08)]
        p-4 gap-2
        ${onClick ? "cursor-pointer transition-shadow duration-150 hover:shadow-[0_4px_12px_rgba(15,23,42,0.1)]" : ""}
        ${className}
      `}
    >
      {/* Top: status + price (matches ListingItemCard header rhythm) */}
      <div className="flex shrink-0 items-center justify-between gap-2 min-w-0">
        <div className="shrink-0 min-w-0 max-w-[60%]">
          <StatusBadge
            status={status}
            label={statusLabel}
            className="min-h-[24px] min-w-[55px] justify-center max-w-full truncate text-[11px] font-medium leading-4"
          />
        </div>
        {/* <span
          className="shrink-0 truncate text-right text-base font-bold tabular-nums text-gray-900"
          style={{ letterSpacing: "-0.02em", lineHeight: "22px" }}
        >
          {priceLabel}
        </span> */}
      </div>

      {/* Client + company */}
      <div className="flex min-h-0 flex-1 flex-col gap-0.5 min-w-0">
        <h3
          className="truncate text-base font-semibold leading-5 text-gray-900 cursor-pointer hover:underline"
          style={{ letterSpacing: "-0.01em" }}
          onClick={() => {
            if (clientId) {
              window.open(`/clients/${clientId}`, "_self");
            }
          }}
        >
          {`${titleKey !== 0 ? titleValue + " " + clientName : clientName}`}
        </h3>
        {showCompany ? (
          <p className="truncate text-sm font-normal leading-5 text-gray-500">
            {companyName}
          </p>
        ) : null}
      </div>

      {/* Footer: three columns — calendar | address | assignee */}
      <div className="mt-auto flex justify-start gap-4 pt-3">
        {/* <div className="flex min-w-0 items-start gap-2">
          <FiCalendar
            className="shrink-0 mb-[2px] text-gray-400"
            size={12}
            strokeWidth={2}
            aria-hidden
          />
          <span className="min-w-0 truncate text-xs leading-[18px] text-gray-500">
            {scheduleLabel}
          </span>
        </div> */}
        <div className="flex min-w-0 items-start gap-2">
          <FiMapPin
            className="shrink-0 mb-[2px] text-gray-400"
            size={12}
            strokeWidth={2}
            aria-hidden
          />
          <span className="min-w-0 truncate text-center text-xs leading-[18px] text-gray-500">
            {addressSummary}
          </span>
        </div>
        {jobNumber && (
        <div className="flex min-w-0 items-start gap-2">
          <MdOutlineNumbers
            className="shrink-0 mb-[2px] text-gray-400"
            size={12}
            // strokeWidth={2}
            aria-hidden
          />
          <span
            className="min-w-0 truncate text-center text-xs leading-[18px] text-gray-500"
          >
              {jobNumber}
            </span>
          </div>
        )}
        
      </div>
    </article>
  );
}
