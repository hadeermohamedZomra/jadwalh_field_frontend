import { useIntl } from "react-intl";
import {
  FilterMultiselect,
  FilterSelect,
  FilterSearchInput,
  FilterDatePicker,
} from "@jadwalh-field/ui";
import type { FilterMultiselectOption, FilterSelectOption } from "@jadwalh-field/ui";
export interface ClientsFilterToolbarProps {
  totalCount: number;
  dateValue?: string;
  /** Status filter: array of client_status_enum ids (empty = all) */
  statusValue?: string[];
  searchValue?: string;
  onDateChange?: (value: string) => void;
  onStatusChange?: (value: string[]) => void;
  /** Tag filter: single tag id (empty = all) */
  tagValue?: string;
  tagOptions?: FilterSelectOption[];
  onTagChange?: (value: string) => void;
  onSearchChange?: (value: string) => void;
  statusOptions?: FilterMultiselectOption[];
  className?: string;
}

export function ClientsFilterToolbar({
  totalCount,
  dateValue = "",
  statusValue = [],
  searchValue = "",
  onDateChange,
  onStatusChange,
  tagValue = "",
  tagOptions = [],
  onTagChange,
  onSearchChange,
  statusOptions,
  className = "",
}: ClientsFilterToolbarProps) {
  const intl = useIntl();

  const defaultStatusOptions: FilterMultiselectOption[] = [
    { value: "0", label: intl.formatMessage({ id: "clients.lead" }) },
    { value: "1", label: intl.formatMessage({ id: "clients.active" }) },
    { value: "2", label: intl.formatMessage({ id: "clients.blocked" }) },
    {
      value: "0,1",
      label: intl.formatMessage({ id: "clients.leadAndActive" }),
    },
  ];

  const resolvedStatusOptions = statusOptions ?? defaultStatusOptions;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 ${className}`}
    >
      <h2 className="text-[18px] text-foreground">
        <span className="font-semibold">
          {intl.formatMessage({ id: "clients.listTitle" })}
        </span>{" "}
        <span className="text-[12px] font-normal text-muted">
          ({totalCount})
        </span>
      </h2>

      <div className="flex flex-wrap items-center gap-3">
        <FilterDatePicker
          value={dateValue}
          onChange={(value) => onDateChange?.(value)}
          placeholder={intl.formatMessage({ id: "clients.date" })}
        />
        <FilterMultiselect
          key={`status-${JSON.stringify(statusValue ?? [])}`}
          options={resolvedStatusOptions}
          value={statusValue ?? []}
          onChange={(value) => onStatusChange?.(value)}
          placeholder={intl.formatMessage({ id: "clients.status" })}
          className="w-[157px]"
          dropdownMinWidth="200px"
        />
        <FilterSelect
          key={`tag-${tagValue ?? ""}`}
          options={
            tagOptions.length > 0
              ? tagOptions
              : [
                  {
                    value: "__no_tags__",
                    label: intl.formatMessage({
                      id: "clients.noTags",
                    }),
                    disabled: true,
                  },
                ]
          }
          value={tagValue ?? ""}
          onChange={(value) => onTagChange?.(value)}
          placeholder={intl.formatMessage({ id: "clients.tags" })}
          className="w-[120px]"
          dropdownMinWidth="158px"
        />
        <FilterSearchInput
          value={searchValue}
          onChange={(value) => onSearchChange?.(value)}
          placeholder={intl.formatMessage({ id: "clients.search" })}
          className="w-[240px]"
        />
      </div>
    </div>
  );
}
