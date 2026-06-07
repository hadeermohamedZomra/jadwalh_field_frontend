import { useIntl } from "react-intl";
import { StatusBadge, SyncfusionCheckbox } from "@jadwalh-field/ui";
import type { InvoiceSelectableJobPendingVisit } from "@/modules/invoices/types/invoice-selectable-job";
import { formatCurrency } from "@/modules/requests/components/addRequest";

export interface RecurringJobVisitInlineRowProps {
  visit: InvoiceSelectableJobPendingVisit;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/** Selectable visit sub-row below a recurring job in the jobs-to-invoice table. */
export function RecurringJobVisitInlineRow({
  visit,
  checked,
  onCheckedChange,
}: RecurringJobVisitInlineRowProps) {
  const intl = useIntl();
  const visitLabel = visit.date
    ? intl.formatMessage(
        { id: "invoices.selectJobs.visitRowTitle" },
        { date: visit.date },
      )
    : intl.formatMessage({ id: "invoices.selectJobs.visitRowTitleFallback" });

  return (
    <tr className="border-b border-[#F3F4F6] bg-[#FAFBFC] align-middle">
      <td className="py-2.5 pe-2">
        <div className="ps-5">
          <SyncfusionCheckbox
            checked={checked}
            change={onCheckedChange}
            aria-label={visitLabel}
          />
        </div>
      </td>
      <td className="py-2.5 pe-3">
        {visit.statusLabel ? (
          <StatusBadge
            status={visit.status ?? "upcoming"}
            label={visit.statusLabel}
            className="shrink-0"
          />
        ) : (
          "—"
        )}
      </td>
      <td className="max-w-[200px] py-2.5 pe-3 text-[#374151]">{visitLabel}</td>
      <td className="max-w-[160px] py-2.5 pe-3 text-[#9CA3AF]">—</td>
      <td className="py-2.5 pe-3 text-end tabular-nums text-[#111827]">
        {visit.subtotal != null ? formatCurrency(visit.subtotal, intl) : "—"}
      </td>
      <td className="py-2.5 text-end tabular-nums text-[#111827]">
        {visit.subtotal != null ? formatCurrency(visit.subtotal, intl) : "—"}
      </td>
    </tr>
  );
}
