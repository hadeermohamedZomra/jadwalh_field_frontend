import { useIntl } from "react-intl";
import {
  StatusBadge,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import type { InvoiceClientJobVisit } from "@/modules/invoices/types/invoice-selectable-job";
import {
  visitHasLineItems,
  visitRowStatusLabelKey,
} from "@/modules/invoices/utils/invoiceJobSelection";
import { visitBadgeStatus } from "@/modules/CommonTabs/visitsTab/visitListUtils";
import { formatCurrency } from "@/modules/requests/components/addRequest";

export interface RecurringJobVisitInlineRowProps {
  visit: InvoiceClientJobVisit;
  jobNumber: string;
  addressLine?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function formatVisitDateLabel(
  intl: ReturnType<typeof useIntl>,
  raw?: string | null,
): string {
  const value = raw?.trim();
  if (!value) return "—";
  const parsed = Date.parse(value.includes("T") ? value : `${value}T00:00:00`);
  if (!Number.isFinite(parsed)) return value;
  return intl.formatDate(new Date(parsed), {
    year: "numeric",
    month: "short",
    day: "numeric",
    numberingSystem: "latn",
  });
}

function formatJobNumberLabel(jobNumber: string): string {
  const num = jobNumber.trim().replace(/^#+/, "");
  return num.startsWith("#") ? num : `#${num}`;
}

/** Selectable visit sub-row below a recurring job in the jobs-to-invoice table. */
export function RecurringJobVisitInlineRow({
  visit,
  jobNumber,
  addressLine = "",
  checked,
  onCheckedChange,
}: RecurringJobVisitInlineRowProps) {
  const intl = useIntl();
  const hasLineItems = visitHasLineItems(visit);
  const statusLabel = intl.formatMessage({
    id: visitRowStatusLabelKey(visit),
  });
  const scheduledLabel = formatVisitDateLabel(intl, visit.start_date);
  const visitStatus = visitBadgeStatus(visit.status_key ?? undefined);
  const jobNumberLabel = formatJobNumberLabel(jobNumber);

  return (
    <tr
      className={
        hasLineItems
          ? "border-b border-[#F3F4F6] bg-[#FAFBFC] align-middle"
          : "border-b border-[#F3F4F6] bg-[#F3F4F6] align-middle"
      }
    >
      <td className="py-2.5 pe-2">
        <div className="ps-5">
          <SyncfusionCheckbox
            checked={checked}
            change={onCheckedChange}
            aria-label={statusLabel}
          />
        </div>
      </td>
      <td className="py-2.5 pe-3">
        {hasLineItems ? (
          <StatusBadge
            status={visitStatus}
            label={statusLabel}
            className="shrink-0"
          />
        ) : (
          <StatusBadge
            status="archived"
            label={statusLabel}
            className="shrink-0"
          />
        )}
      </td>
      <td className="max-w-[200px] py-2.5 pe-3 text-[#374151]">
        <div className="flex flex-col gap-0.5 ps-5">
          <span className="text-xs font-medium tabular-nums text-[#111827]">
            {jobNumberLabel}
          </span>
          <span className="text-xs text-[#6B7280]">
            {intl.formatMessage(
              { id: "invoices.selectJobs.visitScheduledLabel" },
              { date: scheduledLabel },
            )}
          </span>
        </div>
      </td>
      <td className="max-w-[160px] py-2.5 pe-3 text-[#374151]">
        <span className="ps-5 text-xs whitespace-normal break-words">
          {addressLine.trim() || "—"}
        </span>
      </td>
      <td className="py-2.5 pe-3 text-end tabular-nums text-[#111827]">—</td>
      <td className="py-2.5 text-end tabular-nums text-[#111827]">
        {visit.total != null ? formatCurrency(visit.total) : "—"}
      </td>
    </tr>
  );
}
