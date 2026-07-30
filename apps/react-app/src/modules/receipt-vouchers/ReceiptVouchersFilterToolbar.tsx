import { useMemo } from "react";
import { useIntl } from "react-intl";
import {
  FilterSearchInput,
  FilterSelect,
  FilterDatePicker,
  type FilterSelectOption,
} from "@jadwalh-field/ui";
import { useGetAllClients } from "@/services/client-service";
import { DUMMY_CLIENT_OPTIONS } from "./dummy-data";

const USE_DUMMY_CLIENTS = true;

interface ReceiptVouchersFilterToolbarProps {
  searchValue: string;
  clientValue: string;
  issueDateValue: string;
  onSearchChange: (value: string) => void;
  onClientChange: (value: string) => void;
  onIssueDateChange: (value: string) => void;
}

export function ReceiptVouchersFilterToolbar({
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

  return (
    <div className="flex flex-wrap items-center gap-3">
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

        <FilterDatePicker
          value={issueDateValue}
          onChange={(value) => onIssueDateChange(value)}
          placeholder={intl.formatMessage({ id: "receiptVouchers.filter.issueDate" })}
        />
      </div>
    </div>
  );
}
