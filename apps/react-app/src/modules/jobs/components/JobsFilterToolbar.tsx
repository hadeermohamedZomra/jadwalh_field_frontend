import { useIntl } from "react-intl";
import {
  FilterMultiselect,
  FilterSearchInput,
  FilterDatePicker,
  FilterSelect,
} from "@jadwalh-field/ui";
import type { FilterMultiselectOption } from "@jadwalh-field/ui";
import type { FilterSelectOption } from "@jadwalh-field/ui";

export interface JobsFilterToolbarProps {
  totalCount: number;
  jobTypeValue?: string;
  jobTypeOptions: FilterSelectOption[];
  dateValue?: string;
  statusValue?: string[];
  searchValue?: string;
  onJobTypeChange?: (value: string) => void;
  onDateChange?: (value: string) => void;
  onStatusChange?: (value: string[]) => void;
  onSearchChange?: (value: string) => void;
  statusOptions?: FilterMultiselectOption[];
  className?: string;
}

export function JobsFilterToolbar({
  totalCount,
  jobTypeValue = "",
  jobTypeOptions,
  dateValue = "",
  statusValue = [],
  searchValue = "",
  onJobTypeChange,
  onDateChange,
  onStatusChange,
  onSearchChange,
  statusOptions,
  className = "",
}: JobsFilterToolbarProps) {
  const intl = useIntl();
  const resolvedStatusOptions = statusOptions ?? [];

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 ${className}`}
    >
      <h2 className="text-lg md:text-xl text-foreground leading-tight">
        <span className="font-bold">
          {intl.formatMessage({ id: "jobs.allJobs" })}
        </span>{" "}
        <span className="text-xs font-normal text-muted align-middle">
          ({totalCount})
        </span>
      </h2>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <FilterSelect
          options={jobTypeOptions}
          value={jobTypeValue}
          onChange={(v) => onJobTypeChange?.(v)}
          placeholder={intl.formatMessage({ id: "jobs.jobType" })}
          className="min-w-[120px]"
        />
        <FilterDatePicker
          value={dateValue}
          onChange={(value) => onDateChange?.(value)}
          placeholder={intl.formatMessage({ id: "jobs.date" })}
        />
        <FilterMultiselect
          key={`status-${JSON.stringify(statusValue ?? [])}`}
          options={resolvedStatusOptions}
          value={statusValue ?? []}
          onChange={(value) => onStatusChange?.(value)}
          placeholder={intl.formatMessage({ id: "jobs.status" })}
          className="w-[157px]"
          dropdownMinWidth="220px"
        />
        <FilterSearchInput
          value={searchValue}
          onChange={(value) => onSearchChange?.(value)}
          placeholder={intl.formatMessage({ id: "jobs.search" })}
          className="w-[240px]"
        />
      </div>
    </div>
  );
}
