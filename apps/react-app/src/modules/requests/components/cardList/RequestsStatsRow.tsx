import { useIntl } from "react-intl";
import {
  StatusMetricCard,
  OverviewStatusCard,
  type OverviewStatusItem,
} from "@jadwalh-field/ui";

/** Item for overview card when using i18n label keys (app resolves to label when rendering). */
export interface RequestsOverviewItem {
  labelKey: string;
  count: number;
  dotColor: string;
  onClick?: () => void;
}

export interface RequestsStatsRowProps {
  overviewItems?: RequestsOverviewItem[];
  pendingCount?: number;
  inProgressCount?: number;
  totalCount?: number;
  pendingChange?: string;
  inProgressChange?: string;
  totalChange?: string;
  onPendingClick?: () => void;
  onInProgressClick?: () => void;
  onTotalClick?: () => void;
  className?: string;
}

function mapToOverviewStatusItems(
  items: RequestsOverviewItem[],
  formatMessage: (descriptor: { id: string }) => string
): OverviewStatusItem[] {
  return items.map((item) => ({
    label: formatMessage({ id: item.labelKey }),
    count: item.count,
    dotColor: item.dotColor,
    onClick: item.onClick,
  }));
}

export function RequestsStatsRow({
  overviewItems,
  pendingCount = 0,
  inProgressCount = 0,
  totalCount = 0,
  pendingChange,
  inProgressChange,
  totalChange,
  onPendingClick,
  onInProgressClick,
  onTotalClick,
  className = "",
}: RequestsStatsRowProps) {
  const intl = useIntl();

  return (
    <div
      className={`relative flex flex-wrap gap-4 items-stretch ${className}`}
      role="region"
      aria-label={intl.formatMessage({ id: "requests.statsSummary" })}
    >
      {overviewItems != null && overviewItems.length > 0 && (
        <OverviewStatusCard
          title={intl.formatMessage({ id: "requests.overview" })}
          items={mapToOverviewStatusItems(overviewItems, intl.formatMessage)}
          ariaLabel={intl.formatMessage({ id: "requests.statsSummary" })}
        />
      )}
      <StatusMetricCard
        title={intl.formatMessage({ id: "requests.pending" })}
        value={pendingCount}
        percentageChange={pendingChange}
        showArrow
        onClick={onPendingClick}
      />
      <StatusMetricCard
        title={intl.formatMessage({ id: "requests.inProgress" })}
        value={inProgressCount}
        percentageChange={inProgressChange}
        showArrow
        onClick={onInProgressClick}
      />
      <StatusMetricCard
        title={intl.formatMessage({ id: "requests.totalRequests" })}
        value={totalCount}
        percentageChange={totalChange}
        onClick={onTotalClick}
      />
    </div>
  );
}
