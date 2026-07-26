import { useIntl } from "react-intl";
import { BlackTooltip } from "./BlackTooltip";

export type StatusBadgeStatus =
  | "lead"
  | "client"
  | "archived"
  | "inactive" // status_key 0
  | "active" // status_key 1
  | "pending" // status_key 2
  | "blocked" // status_key 3
  /** service_request_status_enum */
  | "assessment_complete"
  | "converted"
  | "new"
  | "overdue"
  | "today"
  | "unscheduled"
  | "upcoming"
  | "awaiting_response"
  | "changes_requested"
  | "approved"
  | "draft"
  | "canceled";

export interface StatusBadgeProps {
  /** The status of the badge. */
  status: StatusBadgeStatus;
  /** Whether to show only the circle without the label. */
  showCircleOnly?: boolean;
  /** Optional override for displayed label */
  label?: string;
  className?: string;
  fontSize?: number;
  lineHeight?: string;
}

/** Design order: 1 warm, 2 indigo, 3 neutral (archived), 4 success. */
const BADGE_BACKGROUNDS = ["#FFEDD5", "#EFEEFF", "#E5E7EB", "#DCFCE7"] as const;
const BADGE_FOREGROUNDS = ["#C2410C", "#4F46E5", "#6B7280", "#15803D"] as const;

const THIRD_BADGE = {
  backgroundColor: BADGE_BACKGROUNDS[2],
  color: BADGE_FOREGROUNDS[2],
} as const;

/** BG + foreground (text + dot share the same color). */
const statusConfig: Record<
  StatusBadgeStatus,
  { backgroundColor: string; color: string }
> = {
  lead: {
    backgroundColor: BADGE_BACKGROUNDS[1],
    color: BADGE_FOREGROUNDS[1],
  },
  client: {
    backgroundColor: BADGE_BACKGROUNDS[3],
    color: BADGE_FOREGROUNDS[3],
  },
  archived: THIRD_BADGE,
  inactive: THIRD_BADGE,
  draft: {
    backgroundColor: BADGE_BACKGROUNDS[0],
    color: BADGE_FOREGROUNDS[0],
  },
  active: {
    backgroundColor: BADGE_BACKGROUNDS[3],
    color: BADGE_FOREGROUNDS[3],
  },
  pending: {
    backgroundColor: BADGE_BACKGROUNDS[0],
    color: BADGE_FOREGROUNDS[0],
  },
  /** Distinct from archived (gray): blocked reads as a warning / restricted state. */
  blocked: {
    backgroundColor: "rgb(229, 231, 235)",
    color: "rgb(107, 114, 128)",
  },
  assessment_complete: {
    backgroundColor: "#D1FAE5",
    color: "#059669",
  },
  converted: {
    backgroundColor: "#DCFCE7",
    color: "#15803D",
  },
  new: {
    backgroundColor: "#EFEEFF",
    color: "#4F46E5",
  },
  overdue: {
    backgroundColor: "#FEE2E2",
    color: "#DC2626",
  },
  today: {
    backgroundColor: "#FEF3C7",
    color: "#D97706",
  },
  awaiting_response: {
    backgroundColor: "#FEF3C7",
    color: "#D97706",
  },
  changes_requested: {
    backgroundColor: "#FEE2E2",
    color: "#DC2626",
  },
  approved: {
    backgroundColor: "#DCFCE7",
    color: "#15803D",
  },
  unscheduled: {
    backgroundColor: "#F3F4F6",
    color: "#6B7280",
  },
  canceled: {
    backgroundColor: "#FEE2E2",
    color: "#DC2626",
  },
  upcoming: {
    backgroundColor: "#EEF2FF",
    color: "#4338CA",
  },
};

const defaultLabels: Record<StatusBadgeStatus, string> = {
  lead: "Lead",
  client: "Client",
  archived: "Archived",
  inactive: "Inactive",
  active: "Active",
  pending: "Pending",
  blocked: "Blocked",
  assessment_complete: "Assessment Complete",
  converted: "Converted",
  new: "New",
  overdue: "Overdue",
  today: "Today",
  unscheduled: "Unscheduled",
  upcoming: "Upcoming",
  awaiting_response: "Awaiting Response",
  changes_requested: "Changes Requested",
  approved: "Approved",
  draft: "Draft",
  canceled: "Canceled",
};

const FALLBACK_STATUS: StatusBadgeStatus = "new";

/** Fixed height for all variants (design spec). */
const BADGE_HEIGHT_PX = 24;
const BADGE_MIN_WIDTH_PX = 52;

function resolveBadgeStatus(status: unknown): StatusBadgeStatus {
  if (typeof status === "string" && status in statusConfig) {
    return status as StatusBadgeStatus;
  }
  return FALLBACK_STATUS;
}

/**
 * Small pill badge with colored dot and status label.
 * Dot and label use the same foreground color; background is a soft tint per status.
 */
export function StatusBadge({
  status,
  label,
  className = "",
  fontSize,
  lineHeight,
  showCircleOnly = false,
}: StatusBadgeProps) {
  const safeStatus = resolveBadgeStatus(status);
  const config = statusConfig[safeStatus];
  const text = label ?? defaultLabels[safeStatus];
  const intl = useIntl();
  const isRTL = intl.locale === "ar";

  if (showCircleOnly) {
    return (
      <BlackTooltip text={text} className="shrink-0">
        <span
          className="rounded-full shrink-0"
          style={{
            width: 8,
            height: 8,
            backgroundColor: config.color,
          }}
          aria-label={text}
        />
      </BlackTooltip>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${className}`}
      style={{
        boxSizing: "border-box",
        height: BADGE_HEIGHT_PX,
        minHeight: BADGE_HEIGHT_PX,
        minWidth: BADGE_MIN_WIDTH_PX,
        padding: "0 6px",
        borderRadius: "6px",
        backgroundColor: config.backgroundColor,
        color: config.color,
      }}
      role="status"
    >
      <span
        className="rounded-full shrink-0"
        style={{
          width: 8,
          height: 8,
          backgroundColor: config.color,
        }}
        aria-hidden
      />
      <span
        style={{
          color: config.color,
          fontSize: fontSize ?? 12,
          lineHeight: lineHeight ?? "16px",
          position: "relative",
          top: isRTL ? "0" : "1px",
        }}
      >
        {text.charAt(0).toUpperCase() + text.slice(1)}
      </span>
    </span>
  );
}
