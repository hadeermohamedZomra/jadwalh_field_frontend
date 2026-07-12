import { useIntl } from "react-intl";
import { FiInfo } from "react-icons/fi";
import {
  OverviewStatusCard,
  SUMMARY_CARD,
  type OverviewStatusItem,
} from "@jadwalh-field/ui";
import type { QuotesListMetrics } from "../types";
import { useSelector } from "react-redux";
import { getProfileData } from "../../../store/profile.slice";
import { getProfileCurrencyCode } from "@/utils/profile-currency";


export interface QuotesOverviewItem {
  labelKey: string;
  count: number;
  dotColor: string;
  onClick?: () => void;
}

export interface QuotesStatsRowProps {
  overviewItems: QuotesOverviewItem[];
  periodLabel: string;
  metrics?: QuotesListMetrics;
  className?: string;
}

function mapOverviewItems(
  items: QuotesOverviewItem[],
  formatMessage: (descriptor: { id: string }) => string,
): OverviewStatusItem[] {
  return items.map((item) => ({
    label: formatMessage({ id: item.labelKey }),
    count: item.count,
    dotColor: item.dotColor,
    onClick: item.onClick,
  }));
}

function QuoteMetricCard({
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
      className="flex min-w-0 flex-1 flex-col overflow-hidden"
      style={{
        ...SUMMARY_CARD,
        minWidth: "288px",
        maxWidth: "288px",
        height: "172px",
        minHeight: "172px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
      role="region"
    >
      <div className="flex min-w-0 items-start justify-between gap-2">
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
          <p className="m-0 font-normal text-sm text-[#6B7280]">{periodLabel}</p>
        </div>
        {showInfo && (
          // <button
          //   type="button"
          //   className="shrink-0 cursor-help rounded-lg border-0 bg-transparent p-0.5 text-gray-400 hover:bg-gray-50 hover:text-gray-600"
          //   // title={infoTooltip}
          //   // aria-label={infoTooltip}
          // >
            <FiInfo size={20} color="#0D2B46" />
          // </button>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <span className="tabular-nums text-xl font-bold text-[#111827]">
          {value}
        </span>
        {percentageChange != null && percentageChange !== "" && (
          <span
            className={`text-sm font-medium ${percentageChange.trim().startsWith("-") ? "text-[#dc2626]" : "text-[#15803D]"}`}
          >
            {percentageChange}
          </span>
        )}
      </div>
    </div>
  );
}

export function QuotesStatsRow({
  overviewItems,
  periodLabel,
  metrics,
  className = "",
}: QuotesStatsRowProps) {
  const intl = useIntl();
  const profileData = useSelector(getProfileData);
  
  const currencyCode = getProfileCurrencyCode(
    profileData?.currency ?? "",
    intl.locale,
  );


  const conversionRate =
    metrics?.conversion_rate ??
    intl.formatMessage({ id: "quotes.stats.conversionRateValue" });
  const conversionDelta =
    metrics?.conversion_rate_delta ??
    intl.formatMessage({ id: "quotes.stats.conversionRateDelta" });
  const sentDelta =
    metrics?.sent_delta ?? intl.formatMessage({ id: "quotes.stats.sentDelta" });
  const convertedDelta =
    metrics?.converted_delta ??
    intl.formatMessage({ id: "quotes.stats.convertedDelta" });

  return (
    <div
      className={`relative flex flex-wrap gap-4 items-stretch ${className}`}
      role="region"
      aria-label={intl.formatMessage({ id: "quotes.statsSummary" })}
    >
      <OverviewStatusCard
        title={intl.formatMessage({ id: "quotes.stats.overviewTitle" })}
        items={mapOverviewItems(overviewItems, intl.formatMessage)}
        ariaLabel={intl.formatMessage({ id: "quotes.statsSummary" })}
        className="min-w-0"
      />
      <QuoteMetricCard
        title={intl.formatMessage({ id: "quotes.stats.conversionRate" })}
        periodLabel={periodLabel}
        value={conversionRate}
        percentageChange={conversionDelta}
        showInfo
        // infoTooltip={intl.formatMessage({
        //   id: "quotes.stats.conversionRateTooltip",
        // })}
      />
      <QuoteMetricCard
        title={intl.formatMessage({ id: "quotes.stats.sent" })}
        periodLabel={periodLabel}
        value={`12 ${currencyCode}`}
        percentageChange={sentDelta}
      />
      <QuoteMetricCard
        title={intl.formatMessage({ id: "quotes.stats.converted" })}
        periodLabel={periodLabel}
        value={`12 ${currencyCode}`}
        percentageChange={convertedDelta}
      />
    </div>
  );
}
