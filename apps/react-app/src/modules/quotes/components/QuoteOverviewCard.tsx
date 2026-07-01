import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { StatusBadge, BlackTooltip, type StatusBadgeStatus } from "@jadwalh-field/ui";
import type { QuoteListItem } from "../types";

function OverviewRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 py-2">
      <span className="text-xs text-[#6B7280] shrink-0">{label}</span>
      <div className="text-sm text-[#111827] min-w-0 text-start sm:text-end sm:max-w-[62%]">
        {children}
      </div>
    </div>
  );
}

const EM_DASH = "—";

export function QuoteOverviewCard({
  quote,
}: {
  quote: QuoteListItem;
}) {
  const intl = useIntl();

  const statusLabel = quote.statusLabel?.trim() || "";

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#3C3C434A] bg-white shadow-sm">
      <div className="h-[46px] border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-2.5">
        <h3 className="text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "quotes.detail.overview" })}
        </h3>
      </div>
      <div className="px-4 py-2">
        <OverviewRow label={intl.formatMessage({ id: "requests.details.status" })}>
          <BlackTooltip text={statusLabel} className="block max-w-full min-w-0">
            <StatusBadge
              status={quote.status.toLowerCase() as StatusBadgeStatus}
              label={statusLabel}
              className="max-w-full min-w-0 overflow-hidden [&>span:last-child]:block [&>span:last-child]:min-w-0 [&>span:last-child]:truncate"
            />
          </BlackTooltip>
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "quotes.detail.quoteNumber" })}>
          {quote.quoteNumber || EM_DASH}
        </OverviewRow>
        {/* <OverviewRow label={intl.formatMessage({ id: "requests.details.tab.assessment" })}>
          {EM_DASH}
        </OverviewRow> */}
        <OverviewRow label={intl.formatMessage({ id: "requests.details.date" })}>
          {quote.createdDate?.trim() || quote.createdAt?.trim() || EM_DASH}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "jobs.detail.salesPerson" })}>
          {quote.salesPerson?.trim() ? quote.salesPerson : EM_DASH}
        </OverviewRow>
      </div>
    </div>
  );
}
