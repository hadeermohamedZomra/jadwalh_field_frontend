import { useMemo } from "react";
import { useIntl } from "react-intl";
import {
  FilterSearchInput,
  FilterSelect,
  FilterDatePeriodSelect,
  type FilterSelectOption,
  type DatePeriodFilterValue,
} from "@jadwalh-field/ui";
import { useGetAllClients } from "@/services/client-service";
import { DUMMY_CLIENT_OPTIONS } from "./dummy-data";
import {
  getInvoiceDatePeriodFilterOptions,
  type InvoiceDatePeriodFilter,
} from "@/modules/invoices/invoice-list-filters";

const USE_DUMMY_CLIENTS = true;

interface ReceiptVouchersFilterToolbarProps {
  totalCount: number;
  searchValue: string;
  clientValue: string;
  issueDateValue: InvoiceDatePeriodFilter;
  onSearchChange: (value: string) => void;
  onClientChange: (value: string) => void;
  onIssueDateChange: (value: InvoiceDatePeriodFilter) => void;
}

export function ReceiptVouchersFilterToolbar({
  totalCount,
  searchValue,
  clientValue,
  issueDateValue,
  onSearchChange,
  onClientChange,
  onIssueDateChange,
}: ReceiptVouchersFilterToolbarProps) {
  const intl = useIntl();

  const { data: clientsData } = useGetAllClients({ limit: 500 });

  const clientOptions = useMemo((): FilterSelectOption[] => {
    if (USE_DUMMY_CLIENTS && (!clientsData?.clients || clientsData.clients.length === 0)) {
      return DUMMY_CLIENT_OPTIONS.map((c) => ({
        value: String(c.id),
        label: [c.first_name, c.last_name].filter(Boolean).join(" ") || c.company_name || `#${c.id}`,
      }));
    }
    const clients = clientsData?.clients ?? [];
    return clients.map((c) => ({
      value: String(c.id),
      label: [c.first_name, c.last_name].filter(Boolean).join(" ") || c.company_name || `#${c.id}`,
    }));
  }, [clientsData]);

  const issueDateOptions = useMemo(
    () => getInvoiceDatePeriodFilterOptions(intl),
    [intl],
  );

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 text-sm text-muted shrink-0">
        <span className="font-medium text-foreground">
          {totalCount}
        </span>
        <span>
          {intl.formatMessage({ id: "receiptVouchers.total" })}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 flex-1">
        <FilterSearchInput
          value={searchValue}
          onChange={onSearchChange}
          placeholder={intl.formatMessage({ id: "receiptVouchers.searchPlaceholder" })}
          className="w-[200px]"
        />

        <FilterSelect
          options={clientOptions}
          value={clientValue}
          onChange={onClientChange}
          placeholder={intl.formatMessage({ id: "receiptVouchers.filter.client" })}
          clearable
          searchable
          searchInputPlaceholder={intl.formatMessage({ id: "receiptVouchers.filter.searchClient" })}
          className="w-[180px]"
        />

        <FilterDatePeriodSelect
          options={issueDateOptions}
          value={issueDateValue as DatePeriodFilterValue}
          onChange={(v) => onIssueDateChange(v as InvoiceDatePeriodFilter)}
          placeholder={intl.formatMessage({ id: "receiptVouchers.filter.issueDate" })}
          className="w-[180px]"
        />
      </div>
    </div>
  );
}
