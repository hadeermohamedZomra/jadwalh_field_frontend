import { useIntl } from "react-intl";
import { FiInfo } from "react-icons/fi";
import { OverviewStatusCard, SUMMARY_CARD } from "@jadwalh-field/ui";

export interface JobsOverviewItem {
  labelKey: string;
  count: number;
  dotColor: string;
  onClick?: () => void;
}

export interface JobsStatsRowProps {
  overviewItems: JobsOverviewItem[];
  recentVisitsValue: string;
  recentVisitsChange?: string;
  scheduledVisitsValue: string;
  scheduledVisitsChange?: string;
  periodLabel: string;
  recentVisitsTooltip?: string;
  className?: string;
}

function mapOverviewItems(
  items: JobsOverviewItem[],
  formatMessage: (descriptor: { id: string }) => string,
): OverviewStatusItem[] {
  return items.map((item) => ({
    label: formatMessage({ id: item.labelKey }),
    count: item.count,
    dotColor: item.dotColor,
    onClick: item.onClick,
  }));
}

function JobsMetricCard({
  title,
  periodLabel,
  value,
  percentageChange,
  showInfo,
  infoTooltip,
}: {
  title: string;
  periodLabel: string;
  value: string;
  percentageChange?: string;
  showInfo?: boolean;
  infoTooltip?: string;
}) {
  return (
    <div
      className="flex flex-col shrink-0 overflow-hidden w-full min-w-0"
      style={{
        ...SUMMARY_CARD,
        width: "100%",
        minWidth: 0,
        maxWidth: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
      role="region"
    >
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <h3
            className="m-0"
            style={{
              ...SUMMARY_CARD.title,
              lineHeight: "20px",
              marginBottom: 4,
            }}
          >
            {title}
          </h3>
          <p
            className="m-0 font-normal text-gray-500"
            style={{ fontSize: 13, lineHeight: "18px" }}
          >
            {periodLabel}
          </p>
        </div>
        {showInfo && (
          <button
            type="button"
            className="shrink-0 p-0.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-50 border-0 bg-transparent cursor-help"
            title={infoTooltip}
            aria-label={infoTooltip}
          >
            <FiInfo size={18} aria-hidden />
          </button>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <span
          className="tabular-nums"
          style={{
            fontFamily: "inherit",
            fontWeight: 700,
            fontSize: 24,
            lineHeight: "32px",
            color: "#111827",
            letterSpacing: "-0.02em",
          }}
        >
          {value}
        </span>
        {percentageChange != null && percentageChange !== "" && (
          <span
            style={{
              fontFamily: "inherit",
              fontWeight: 500,
              fontSize: 14,
              lineHeight: "20px",
              color: percentageChange.trim().startsWith("-")
                ? "#dc2626"
                : "#15803D",
            }}
          >
            {percentageChange}
          </span>
        )}
      </div>
    </div>
  );
}

export function JobsStatsRow({
  overviewItems,
  recentVisitsValue,
  recentVisitsChange,
  scheduledVisitsValue,
  scheduledVisitsChange,
  periodLabel,
  recentVisitsTooltip,
  className = "",
}: JobsStatsRowProps) {
  const intl = useIntl();

  return (
    <div
      className={`relative grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch w-full ${className}`}
      role="region"
      aria-label={intl.formatMessage({ id: "jobs.statsSummary" })}
    >
      <OverviewStatusCard
        fullWidth
        title={intl.formatMessage({ id: "jobs.overview" })}
        items={mapOverviewItems(overviewItems, intl.formatMessage)}
        ariaLabel={intl.formatMessage({ id: "jobs.statsSummary" })}
        className="min-w-0"
      />
      <JobsMetricCard
        title={intl.formatMessage({ id: "jobs.recentVisits" })}
        periodLabel={periodLabel}
        value={recentVisitsValue}
        percentageChange={recentVisitsChange}
        showInfo
        infoTooltip={
          recentVisitsTooltip ??
          intl.formatMessage({ id: "jobs.recentVisitsTooltip" })
        }
      />
      <JobsMetricCard
        title={intl.formatMessage({ id: "jobs.visitsScheduled" })}
        periodLabel={periodLabel}
        value={scheduledVisitsValue}
        percentageChange={scheduledVisitsChange}
      />
    </div>
  );
}
