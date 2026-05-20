import { useMemo } from "react";
import { useIntl } from "react-intl";
import {
  FilterMultiselect,
  FilterSearchInput,
  FilterDatePeriodSelect,
} from "@jadwalh-field/ui";
import type { FilterMultiselectOption } from "@jadwalh-field/ui";
import type { InvoiceDatePeriodFilter } from "../invoice-list-filters";
import {
  getInvoiceDatePeriodFilterOptions,
  getInvoiceListStatusFilterOptions,
  InvoiceDatePeriodPreset,
} from "../invoice-list-filters";

export interface InvoicesFilterToolbarProps {
  totalCount: number;
  dueDateValue: InvoiceDatePeriodFilter;
  issuedDateValue: InvoiceDatePeriodFilter;
  statusValue?: string[];
  searchValue?: string;
  onDueDateChange?: (value: InvoiceDatePeriodFilter) => void;
  onIssuedDateChange?: (value: InvoiceDatePeriodFilter) => void;
  onStatusChange?: (value: string[]) => void;
  onSearchChange?: (value: string) => void;
  statusOptions?: FilterMultiselectOption[];
  className?: string;
}

export function InvoicesFilterToolbar({
  totalCount,
  dueDateValue,
  issuedDateValue,
  statusValue = [],
  searchValue = "",
  onDueDateChange,
  onIssuedDateChange,
  onStatusChange,
  onSearchChange,
  statusOptions,
  className = "",
}: InvoicesFilterToolbarProps) {
  const intl = useIntl();
  const datePeriodOptions = useMemo(
    () => getInvoiceDatePeriodFilterOptions(intl),
    [intl],
  );
  const resolvedStatusOptions =
    statusOptions ?? getInvoiceListStatusFilterOptions(intl);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 ${className}`}
    >
      <h2 className="text-[18px] text-foreground">
        <span className="font-semibold">
          {intl.formatMessage({ id: "invoices.allInvoices" })}
        </span>{" "}
        <span className="text-[12px] font-normal text-muted">
          ({totalCount})
        </span>
      </h2>

      <div className="flex flex-wrap items-center gap-3">
        <FilterDatePeriodSelect
          options={datePeriodOptions}
          value={{
            period: dueDateValue.period,
            from: dueDateValue.from,
            to: dueDateValue.to,
          }}
          onChange={(v) =>
            onDueDateChange?.({
              period: v.period,
              from: v.from ?? "",
              to: v.to ?? "",
            })
          }
          placeholder={intl.formatMessage({ id: "invoices.filter.dueDate" })}
          customPeriodValue={InvoiceDatePeriodPreset.Custom}
          className="min-w-[140px]"
          dropdownMinWidth="180px"
        />
        <FilterDatePeriodSelect
          options={datePeriodOptions}
          value={{
            period: issuedDateValue.period,
            from: issuedDateValue.from,
            to: issuedDateValue.to,
          }}
          onChange={(v) =>
            onIssuedDateChange?.({
              period: v.period,
              from: v.from ?? "",
              to: v.to ?? "",
            })
          }
          placeholder={intl.formatMessage({ id: "invoices.filter.issuedDate" })}
          customPeriodValue={InvoiceDatePeriodPreset.Custom}
          className="min-w-[140px]"
          dropdownMinWidth="220px"
        />
        <FilterMultiselect
          key={`status-${JSON.stringify(statusValue ?? [])}`}
          options={resolvedStatusOptions}
          value={statusValue ?? []}
          onChange={(value) => onStatusChange?.(value)}
          placeholder={intl.formatMessage({ id: "invoices.status" })}
          className="w-[200px]"
          dropdownMinWidth="220px"
        />
        <FilterSearchInput
          value={searchValue}
          onChange={(value) => onSearchChange?.(value)}
          placeholder={intl.formatMessage({ id: "invoices.search" })}
          className="w-[240px]"
        />
      </div>
    </div>
  );
}
