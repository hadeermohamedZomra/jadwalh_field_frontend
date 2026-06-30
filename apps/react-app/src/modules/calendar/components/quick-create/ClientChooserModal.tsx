import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { Modal, StatusBadge } from "@jadwalh-field/ui";
import { useGetClientsDetailedList } from "@/services/client-service";
import { clientBadgeStatus } from "@/modules/clients/utils/clientListMapper";
import type { ClientDetailedListItemApi } from "@/services/types";

export interface ClientChooserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectClient: (clientId: number, clientName: string) => void;
  onCreateNewClient: () => void;
}

function getClientDisplayName(client: ClientDetailedListItemApi): string {
  // title_key === 0 means "no title" — skip it
  const title = client.title_key ? (client.title_value?.trim() ?? "") : "";
  const personal = [client.first_name, client.last_name].filter(Boolean).join(" ").trim();
  const full = [title, personal].filter(Boolean).join(" ").trim();
  return full || client.company_name?.trim() || String(client.id);
}

interface ClientRowProps {
  client: ClientDetailedListItemApi;
  onSelect: (clientId: number, clientName: string) => void;
}

function ClientRow({ client, onSelect }: ClientRowProps) {
  const { formatMessage } = useIntl();
  const name = getClientDisplayName(client);
  const status = clientBadgeStatus(client.status_key, client.status_value);
  const addressCount = client.number_of_addresses ?? client.addresses?.length ?? 0;

  const email = client.email?.trim() || undefined;
  const phone =
    client.phone?.trim() ||
    (client.phone_national_number?.trim()
      ? `${client.phone_country_code ?? ""}${client.phone_national_number}`.trim()
      : undefined) ||
    undefined;

  const firstAddress = client.addresses?.[0];
  const singleAddressText = firstAddress
    ? (firstAddress.title?.trim() ||
        [firstAddress.street, firstAddress.city, firstAddress.province]
          .filter(Boolean)
          .join(", "))
    : undefined;

  const addressLine =
    addressCount > 1
      ? formatMessage({ id: "clients.addresses" }, { count: addressCount })
      : addressCount === 1
      ? singleAddressText   // show actual address name; omit row if text unavailable
      : undefined;

  return (
    <button
      type="button"
      onClick={() => onSelect(client.id, name)}
      className="flex w-full items-start justify-between gap-3 px-4 py-3 hover:bg-[#F9FAFB] transition-colors text-start border-b border-[#F3F4F6] last:border-b-0"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{name}</p>
        {addressLine && (
          <p className="mt-0.5 truncate text-xs text-label">{addressLine}</p>
        )}
        {email && <p className="mt-0.5 truncate text-xs text-label">{email}</p>}
        {phone && <p className="mt-0.5 truncate text-xs text-label">{phone}</p>}
      </div>
      <div className="shrink-0 pt-0.5">
        <StatusBadge
          status={status}
          label={client.status_value?.trim() || status}
        />
      </div>
    </button>
  );
}

export function ClientChooserModal({
  isOpen,
  onClose,
  onSelectClient,
  onCreateNewClient,
}: ClientChooserModalProps) {
  const { formatMessage } = useIntl();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Debounce the search so we don't fire a request on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Reset search when modal opens.
  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setDebouncedSearch("");
    }
  }, [isOpen]);

  // Only fires when debouncedSearch is non-empty (hook is disabled otherwise).
  const { data, isFetching } = useGetClientsDetailedList(debouncedSearch);
  const clients = data?.clients ?? [];
  const hasSearch = debouncedSearch.length > 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={formatMessage({ id: "calendar.quickCreate.chooseClient" })}
      maxWidth="480px"
    >
      <div className="flex flex-col gap-0">
        {/* Search input */}
        <div className="px-4 pb-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={formatMessage({ id: "calendar.quickCreate.searchClients" })}
            autoFocus
            className="h-9 w-full rounded border border-[#D1D5DB] bg-[#F3F4F6] px-3 text-sm text-foreground placeholder-[#9CA3AF] focus:border-[#4F46E5] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
          />
        </div>

        {/* Client list */}
        <div className="max-h-72 overflow-y-auto border-t border-[#F3F4F6]">
          {hasSearch && isFetching && clients.length === 0 && (
            <div className="px-4 py-3 text-sm text-label">
              {formatMessage({ id: "calendar.quickCreate.loadingClients" })}
            </div>
          )}

          {hasSearch && !isFetching && clients.length === 0 && (
            <div className="px-4 py-3 text-sm text-label">
              {formatMessage({ id: "calendar.quickCreate.noClientsFound" })}
            </div>
          )}

          {clients.map((client) => (
            <ClientRow
              key={client.id}
              client={client}
              onSelect={onSelectClient}
            />
          ))}
        </div>

        {/* Sticky "Create new client" */}
        <div className="border-t border-[#E5E7EB]">
          <button
            type="button"
            onClick={onCreateNewClient}
            className="flex w-full items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors"
          >
            <span className="text-base leading-none">+</span>
            {formatMessage({ id: "calendar.quickCreate.createNewClient" })}
          </button>
        </div>
      </div>
    </Modal>
  );
}
