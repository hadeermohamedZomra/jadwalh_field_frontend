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

/** Selectable visit sub-row below a recurring job in the jobs-to-invoice table. */
export function RecurringJobVisitInlineRow({
  visit,
  checked,
  onCheckedChange,
}: RecurringJobVisitInlineRowProps) {
  const intl = useIntl();
  const hasLineItems = visitHasLineItems(visit);
  const statusLabel = intl.formatMessage({
    id: visitRowStatusLabelKey(visit),
  });
  const scheduledLabel = formatVisitDateLabel(intl, visit.start_date);
  const completedLabel = formatVisitDateLabel(intl, visit.completed_at);
  const visitStatus = visitBadgeStatus(visit.status_key ?? undefined);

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
        {hasLineItems ? (
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs text-[#6B7280]">
              {intl.formatMessage(
                { id: "invoices.selectJobs.visitScheduledLabel" },
                { date: scheduledLabel },
              )}
            </span>
            {visit.completed_at?.trim() ? (
              <span className="text-xs text-[#6B7280]">
                {intl.formatMessage(
                  { id: "invoices.selectJobs.visitCompletedLabel" },
                  { date: completedLabel },
                )}
              </span>
            ) : null}
          </div>
        ) : (
          <span className="text-xs text-[#6B7280]">
            {intl.formatMessage(
              { id: "invoices.selectJobs.visitScheduledLabel" },
              { date: scheduledLabel },
            )}
          </span>
        )}
      </td>
      <td className="max-w-[160px] py-2.5 pe-3 text-[#374151]">
        {hasLineItems ? (
          "—"
        ) : visit.completed_at?.trim() ? (
          <span className="text-xs text-[#6B7280]">
            {intl.formatMessage(
              { id: "invoices.selectJobs.visitCompletedLabel" },
              { date: completedLabel },
            )}
          </span>
        ) : (
          "—"
        )}
      </td>
      <td className="py-2.5 pe-3 text-end tabular-nums text-[#111827]">—</td>
      <td className="py-2.5 text-end tabular-nums text-[#111827]">
        {visit.total != null ? formatCurrency(visit.total) : "—"}
      </td>
    </tr>
  );
}
