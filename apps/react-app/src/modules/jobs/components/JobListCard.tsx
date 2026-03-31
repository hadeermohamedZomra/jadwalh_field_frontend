import { FiCalendar, FiMapPin, FiUser } from "react-icons/fi";
import { StatusBadge } from "@jadwalh-field/ui";
import type { StatusBadgeStatus } from "@jadwalh-field/ui";

export interface JobListCardProps {
  status: StatusBadgeStatus;
  statusLabel: string;
  /** Top-right (e.g. "1,072.00 SAR") */
  priceLabel: string;
  clientName: string;
  subtitle?: string;
  scheduleLabel: string;
  addressSummary: string;
  assigneeSummary: string;
  onClick?: () => void;
  className?: string;
}

export function JobListCard({
  status,
  statusLabel,
  priceLabel,
  clientName,
  subtitle,
  scheduleLabel,
  addressSummary,
  assigneeSummary,
  onClick,
  className = "",
}: JobListCardProps) {
  return (
    <article
      role={onClick ? "button" : undefined}
      onClick={onClick}
      className={`
        relative bg-white rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08)]
        border border-gray-100/80
        w-full min-h-[160px]
        p-5 flex flex-col gap-4 text-left overflow-hidden
        ${onClick ? "cursor-pointer hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-shadow" : ""}
        ${className}
      `}
    >
      <div className="flex items-start justify-between gap-3 shrink-0 min-w-0">
        <div className="shrink-0 min-w-0 max-w-[55%]">
          <StatusBadge status={status} label={statusLabel} />
        </div>
        <span
          className="shrink-0 font-bold text-black tabular-nums text-end max-w-[45%] truncate"
          style={{ fontSize: 16, lineHeight: "22px", letterSpacing: "-0.02em" }}
        >
          {priceLabel}
        </span>
      </div>

      <div className="flex flex-col gap-1 min-w-0 flex-1 -mt-0.5">
        <h3
          className="truncate font-semibold text-gray-900"
          style={{ fontSize: 16, lineHeight: "22px" }}
        >
          {clientName}
        </h3>
        {subtitle != null && subtitle.trim() !== "" && (
          <p
            className="truncate text-gray-500"
            style={{ fontSize: 14, lineHeight: "20px" }}
          >
            {subtitle}
          </p>
        )}
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 mt-auto pt-3 border-t border-gray-100 text-gray-500"
        style={{ fontSize: 12, lineHeight: "18px" }}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 flex-1 sm:flex-none">
          <FiCalendar className="shrink-0 text-gray-400" size={14} aria-hidden />
          <span className="truncate">{scheduleLabel}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 min-w-0 flex-1 sm:flex-none">
          <FiMapPin className="shrink-0 text-gray-400" size={14} aria-hidden />
          <span className="truncate">{addressSummary}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 min-w-0 justify-end sm:justify-start flex-1 sm:flex-none">
          <FiUser className="shrink-0 text-gray-400" size={14} aria-hidden />
          <span className="tabular-nums text-gray-700 font-medium">
            {assigneeSummary}
          </span>
        </span>
      </div>
    </article>
  );
}
