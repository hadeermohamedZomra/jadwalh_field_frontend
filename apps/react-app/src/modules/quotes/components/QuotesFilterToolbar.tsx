import { useMemo } from "react";
import { useIntl } from "react-intl";
import {
  FilterSelect,
  FilterSearchInput,
  FilterDatePeriodSelect,
} from "@jadwalh-field/ui";
import type { FilterSelectOption } from "@jadwalh-field/ui";
import type { QuoteDatePeriodFilter } from "../quote-list-filters";
import {
  getQuoteDatePeriodFilterOptions,
  QuoteDatePeriodPreset,
} from "../quote-list-filters";

export interface QuotesFilterToolbarProps {
  totalCount: number;
  dateValue: QuoteDatePeriodFilter;
  statusValue?: string;
  searchValue?: string;
  salespersonValue?: string;
  salespersonOptions?: FilterSelectOption[];
  statusOptions?: FilterSelectOption[];
  onDateChange?: (value: QuoteDatePeriodFilter) => void;
  onStatusChange?: (value: string) => void;
  onSearchChange?: (value: string) => void;
  onSalespersonChange?: (value: string) => void;
  className?: string;
}

export function QuotesFilterToolbar({
  totalCount,
  dateValue,
  statusValue = "",
  searchValue = "",
  salespersonValue = "",
  salespersonOptions = [],
  statusOptions = [],
  onDateChange,
  onStatusChange,
  onSearchChange,
  onSalespersonChange,
  className = "",
}: QuotesFilterToolbarProps) {
  const intl = useIntl();
  const datePeriodOptions = useMemo(
    () => getQuoteDatePeriodFilterOptions(intl),
    [intl],
  );

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 ${className}`}
    >
      <h2 className="text-[18px] text-foreground">
        <span className="font-semibold">
          {intl.formatMessage({ id: "quotes.allQuotes" })}
        </span>{" "}
        <span className="text-[12px] font-normal text-muted">({totalCount})</span>
      </h2>

      <div className="flex flex-wrap items-center gap-3">
        <FilterSelect
          options={salespersonOptions}
          value={salespersonValue}
          onChange={(v) => onSalespersonChange?.(v)}
          placeholder={intl.formatMessage({ id: "quotes.filter.salesperson" })}
          className="min-w-[160px]"
          dropdownMinWidth="200px"
        />
        <FilterDatePeriodSelect
          options={datePeriodOptions}
          value={{
            period: dateValue.period,
            from: dateValue.from,
            to: dateValue.to,
          }}
          onChange={(v) =>
            onDateChange?.({
              period: v.period,
              from: v.from ?? "",
              to: v.to ?? "",
            })
          }
          placeholder={intl.formatMessage({ id: "quotes.filter.date" })}
          customPeriodValue={QuoteDatePeriodPreset.Custom}
          className="min-w-[140px]"
          dropdownMinWidth="220px"
        />
        <FilterSelect
          key={`status-${statusValue}`}
          options={statusOptions}
          value={statusValue}
          onChange={(v) => onStatusChange?.(v)}
          placeholder={intl.formatMessage({ id: "quotes.status" })}
          className="w-[220px]"
          dropdownMinWidth="260px"
        />
        <FilterSearchInput
          value={searchValue}
          onChange={(value) => onSearchChange?.(value)}
          placeholder={intl.formatMessage({ id: "quotes.search" })}
          className="w-[240px]"
        />
      </div>
    </div>
  );
}
