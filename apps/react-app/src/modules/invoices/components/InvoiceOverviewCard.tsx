import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { StatusBadge } from "@jadwalh-field/ui";
import type { InvoiceListItem } from "../types";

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

export function InvoiceOverviewCard({ invoice }: { invoice: InvoiceListItem }) {
  const intl = useIntl();

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#3C3C434A] bg-white shadow-sm">
      <div className="h-[46px] border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-2.5">
        <h3 className="text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "invoices.detail.overviewTitle" })}
        </h3>
      </div>
      <div className="px-4 py-2">
        <OverviewRow label={intl.formatMessage({ id: "requests.details.status" })}>
          <StatusBadge status={invoice.status} label={invoice.statusLabel} />
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "invoices.detail.invoiceId" })}>
          {invoice.invoiceNumberDisplay || EM_DASH}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "invoices.detail.issued" })}>
          {invoice.createdAt?.trim() ? invoice.createdAt : EM_DASH}
        </OverviewRow>
        <OverviewRow
          label={intl.formatMessage({ id: "invoices.detail.viewedClientHub" })}
        >
          {invoice.viewedClientHubAt?.trim()
            ? invoice.viewedClientHubAt
            : EM_DASH}
        </OverviewRow>
        <OverviewRow
          label={intl.formatMessage({ id: "invoices.detail.paymentTerms" })}
        >
          {invoice.paymentTerms?.trim() ? invoice.paymentTerms : EM_DASH}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "invoices.detail.dueDate" })}>
          {invoice.dueDate?.trim() ? invoice.dueDate : EM_DASH}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "invoices.detail.paidDate" })}>
          {invoice.paidAt?.trim() ? invoice.paidAt : EM_DASH}
        </OverviewRow>
        <OverviewRow
          label={intl.formatMessage({ id: "jobs.detail.salesPerson" })}
        >
          {invoice.salesPerson?.trim() ? invoice.salesPerson : EM_DASH}
        </OverviewRow>
      </div>
    </div>
  );
}
