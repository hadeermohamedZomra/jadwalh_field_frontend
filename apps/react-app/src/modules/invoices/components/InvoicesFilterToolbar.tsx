import { useIntl } from "react-intl";
import {
  FilterMultiselect,
  FilterSearchInput,
  FilterDatePicker,
} from "@jadwalh-field/ui";
import type { FilterMultiselectOption } from "@jadwalh-field/ui";

export interface InvoicesFilterToolbarProps {
  totalCount: number;
  dateValue?: string;
  statusValue?: string[];
  searchValue?: string;
  onDateChange?: (value: string) => void;
  onStatusChange?: (value: string[]) => void;
  onSearchChange?: (value: string) => void;
  statusOptions?: FilterMultiselectOption[];
  className?: string;
}

export function InvoicesFilterToolbar({
  totalCount,
  dateValue = "",
  statusValue = [],
  searchValue = "",
  onDateChange,
  onStatusChange,
  onSearchChange,
  statusOptions,
  className = "",
}: InvoicesFilterToolbarProps) {
  const intl = useIntl();
  const resolvedStatusOptions = statusOptions ?? [];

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
        <FilterDatePicker
          value={dateValue}
          onChange={(value) => onDateChange?.(value)}
          placeholder={intl.formatMessage({ id: "invoices.date" })}
        />
        <FilterMultiselect
          key={`status-${JSON.stringify(statusValue ?? [])}`}
          options={resolvedStatusOptions}
          value={statusValue ?? []}
          onChange={(value) => onStatusChange?.(value)}
          placeholder={intl.formatMessage({ id: "invoices.status" })}
          className="w-[157px]"
          dropdownMinWidth="150px"
          singleSelect={true}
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
