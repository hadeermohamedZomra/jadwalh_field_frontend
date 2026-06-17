import { useIntl } from "react-intl";
import {
  StatusBadge,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import type { InvoiceClientJobVisit } from "@/modules/invoices/types/invoice-selectable-job";
import {
  readVisitInvoiceSubtotal,
  visitHasLineItems,
  visitRowStatusLabelKey,
} from "@/modules/invoices/utils/invoiceJobSelection";
import { formatCurrency } from "@/modules/requests/components/addRequest";

export interface RecurringJobVisitInlineRowProps {
  visit: InvoiceClientJobVisit;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function formatVisitTableDate(
  intl: ReturnType<typeof useIntl>,
  raw?: string | null,
): string {
  const value = raw?.trim();
  if (!value) return "—";
  const parsed = Date.parse(value.includes("T") ? value : `${value}T00:00:00`);
  if (!Number.isFinite(parsed)) return value;
  return intl.formatDate(new Date(parsed), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    numberingSystem: "latn",
  });
}

function resolveVisitRowTitle(
  intl: ReturnType<typeof useIntl>,
  visit: InvoiceClientJobVisit,
): string {
  const name = visit.title?.trim();
  if (name) return name;

  const date = formatVisitTableDate(intl, visit.start_date);
  if (date !== "—") {
    return intl.formatMessage(
      { id: "invoices.selectJobs.visitRowTitle" },
      { date },
    );
  }

  return intl.formatMessage({ id: "invoices.selectJobs.visitRowTitleFallback" });
}

/** Selectable visit sub-row below a recurring job in the jobs-to-invoice table. */
export function RecurringJobVisitInlineRow({
  visit,
  checked,
  onCheckedChange,
}: RecurringJobVisitInlineRowProps) {
  const intl = useIntl();
  const hasLineItems = visitHasLineItems(visit);
  const visitTitle = resolveVisitRowTitle(intl, visit);
  const invoiceStatusLabel = intl.formatMessage({
    id: visitRowStatusLabelKey(visit),
  });
  const scheduledLabel = formatVisitTableDate(intl, visit.start_date);
  const completedLabel = formatVisitTableDate(intl, visit.completed_at);
  const visitSubtotal = readVisitInvoiceSubtotal(visit);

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
            preventFocusOnPointerDown
            aria-label={visitTitle}
          />
        </div>
      </td>
      <td className="max-w-[200px] py-2.5 pe-3 ps-5 text-xs font-medium text-[#111827]">
        {visitTitle}
      </td>
      <td className="py-2.5 pe-3 ps-5">
        {hasLineItems ? (
          <StatusBadge
            status="converted"
            label={invoiceStatusLabel}
            className="shrink-0"
          />
        ) : (
          <StatusBadge
            status="archived"
            label={invoiceStatusLabel}
            className="shrink-0"
          />
        )}
      </td>
      <td className="max-w-[160px] py-2.5 pe-3 ps-5 text-xs text-[#374151]">
        {intl.formatMessage(
          { id: "invoices.selectJobs.visitScheduledLabel" },
          { date: scheduledLabel },
        )}
      </td>
      <td className="py-2.5 pe-3 ps-5 text-xs text-[#374151]">
        {intl.formatMessage(
          { id: "invoices.selectJobs.visitCompletedLabel" },
          { date: completedLabel },
        )}
      </td>
      <td className="py-2.5 text-end tabular-nums font-medium text-[#111827]">
        {formatCurrency(visitSubtotal)}
      </td>
    </tr>
  );
}
