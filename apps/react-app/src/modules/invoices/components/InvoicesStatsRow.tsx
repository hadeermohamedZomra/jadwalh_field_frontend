import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { FiInfo } from "react-icons/fi";
import {
  OverviewStatusCard,
  SUMMARY_CARD,
  type OverviewStatusItem,
} from "@jadwalh-field/ui";
import { getProfileData } from "@/store/profile.slice";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

export interface InvoicesOverviewItem {
  labelKey: string;
  count: number;
  dotColor: string;
  onClick?: () => void;
}

export interface InvoicesStatsRowProps {
  overviewItems: InvoicesOverviewItem[];
  periodLabel: string;
  /** When set, replaces the static i18n average-invoice placeholder (uses profile currency). */
  averageInvoiceValue?: string;
  className?: string;
  minHeight?: number;
}

function mapOverviewItems(
  items: InvoicesOverviewItem[],
  formatMessage: (descriptor: { id: string }) => string,
): OverviewStatusItem[] {
  return items.map((item) => ({
    label: formatMessage({ id: item.labelKey }),
    count: item.count,
    dotColor: item.dotColor,
    onClick: item.onClick,
  }));
}

function InvoiceMetricCard({
  title,
  periodLabel,
  value,
  percentageChange,
  showInfo,
  showChevron,
  infoTooltip,
}: {
  title: string;
  periodLabel: string;
  value: string;
  percentageChange?: string;
  showInfo?: boolean;
  showChevron?: boolean;
  infoTooltip?: string;
}) {
  return (
    <div
      className="flex min-w-0 flex-1 flex-col overflow-hidden"
      style={{
        ...SUMMARY_CARD,
        minWidth: "288px",
        maxWidth: "288px",
        height: "198px",
        minHeight: "198px",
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
        {showChevron && (
          <svg
            width="20"
            height="20"
            viewBox="0 0 12 12"
            fill="none"
            className="shrink-0 rtl:rotate-180"
            aria-hidden
          >
            <path
              d="M4.5 3L8 6.5L4.5 10"
              stroke="#6b7280"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {showInfo && (
          <button
            type="button"
            className="shrink-0 cursor-help rounded-lg border-0 bg-transparent p-0.5 text-gray-400 hover:bg-gray-50 hover:text-gray-600"
            title={infoTooltip}
            aria-label={infoTooltip}
          >
            <FiInfo size={20} aria-hidden color="#0D2B46" />
          </button>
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

export function InvoicesStatsRow({
  overviewItems,
  periodLabel,
  averageInvoiceValue,
  className = "",
  minHeight = 0,
}: InvoicesStatsRowProps) {
  const intl = useIntl();
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";
  const defaultAverageInvoiceValue = formatAmountWithProfileCurrency(
    12,
    intl,
    currencyCode,
    0,
  );

  return (
    <div
      className={`relative flex flex-wrap gap-4 items-stretch ${className}`}
      role="region"
      aria-label={intl.formatMessage({ id: "invoices.statsSummary" })}
    >
      <OverviewStatusCard
        title={intl.formatMessage({ id: "invoices.stats.overviewTitle" })}
        items={mapOverviewItems(overviewItems, intl.formatMessage)}
        ariaLabel={intl.formatMessage({ id: "invoices.statsSummary" })}
        className="min-w-0"
        minHeight={minHeight}
      />
      <InvoiceMetricCard
        title={intl.formatMessage({ id: "invoices.stats.issued" })}
        periodLabel={periodLabel}
        value={intl.formatMessage({ id: "invoices.stats.issuedValue" })}
        percentageChange={intl.formatMessage({
          id: "invoices.stats.issuedDelta",
        })}
        showChevron
      />
      <InvoiceMetricCard
        title={intl.formatMessage({ id: "invoices.stats.averageInvoice" })}
        periodLabel={periodLabel}
        value={averageInvoiceValue ?? defaultAverageInvoiceValue}
        percentageChange={intl.formatMessage({
          id: "invoices.stats.averageInvoiceDelta",
        })}
      />
      <InvoiceMetricCard
        title={intl.formatMessage({ id: "invoices.stats.paymentTime" })}
        periodLabel={periodLabel}
        value={intl.formatMessage({ id: "invoices.stats.paymentTimeValue" })}
        percentageChange={intl.formatMessage({
          id: "invoices.stats.paymentTimeDelta",
        })}
        showInfo
        infoTooltip={intl.formatMessage({
          id: "invoices.stats.paymentTimeTooltip",
        })}
      />
    </div>
  );
}
