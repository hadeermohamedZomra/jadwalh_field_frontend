import { useIntl } from "react-intl";
import {
  FilterMultiselect,
  FilterSearchInput,
  FilterDatePicker,
} from "@jadwalh-field/ui";
import type { FilterMultiselectOption } from "@jadwalh-field/ui";
import { SERVICE_REQUEST_STATUS_FILTER_OPTIONS } from "../../service-request-status";

export interface RequestsFilterToolbarProps {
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

const DEFAULT_STATUS_OPTIONS = SERVICE_REQUEST_STATUS_FILTER_OPTIONS;

export function RequestsFilterToolbar({
  totalCount,
  dateValue = "",
  statusValue = [],
  searchValue = "",
  onDateChange,
  onStatusChange,
  onSearchChange,
  statusOptions,
  className = "",
}: RequestsFilterToolbarProps) {
  const intl = useIntl();
  const resolvedStatusOptions = statusOptions ?? DEFAULT_STATUS_OPTIONS;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 ${className}`}
    >
      <h2 className="text-[18px] text-foreground">
        <span className="font-semibold">
          {intl.formatMessage({ id: "requests.allRequests" })}
        </span>{" "}
        <span className="text-[12px] font-normal text-muted">
          ({totalCount})
        </span>
      </h2>

      <div className="flex flex-wrap items-center gap-3">
        <FilterDatePicker
          value={dateValue}
          onChange={(value) => onDateChange?.(value)}
          placeholder={intl.formatMessage({ id: "requests.date" })}
        />
        <FilterMultiselect
          key={`status-${JSON.stringify(statusValue ?? [])}`}
          options={resolvedStatusOptions}
          value={statusValue ?? []}
          onChange={(value) => onStatusChange?.(value)}
          placeholder={intl.formatMessage({ id: "requests.status" })}
          className="w-[157px]"
          dropdownMinWidth="150px"
        />
        <FilterSearchInput
          value={searchValue}
          onChange={(value) => onSearchChange?.(value)}
          placeholder={intl.formatMessage({ id: "requests.search" })}
          className="w-[240px]"
        />
      </div>
    </div>
  );
}
