import { useCallback, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import {
  type AddressSearchResult,
  useSearchAddresses,
} from "@/services/client-service";

interface ClientAddressSearchProps {
  clientId: string;
  propertyId: string;
  clientName: string;
  propertyText: string;
  onChange: (
    clientId: string,
    propertyId: string,
    clientName: string,
    propertyText: string,
  ) => void;
  onOpenAddClient: () => void;
  onOpenAddProperty: () => void;
  error?: boolean;
}

function getClientName(result: AddressSearchResult): string {
  if (!result.client) return "";
  const { first_name, last_name, company_name } = result.client;
  const parts = [first_name ?? "", last_name ?? ""].filter(Boolean).join(" ").trim();
  return parts || company_name || String(result.client.id);
}

function getAddressText(result: AddressSearchResult): string {
  return (
    result.title?.trim() ||
    [result.street, result.city, result.province].filter(Boolean).join(", ") ||
    result.short_address ||
    String(result.id)
  );
}

export function ClientAddressSearch({
  clientId,
  propertyId,
  clientName,
  propertyText,
  onChange,
  onOpenAddClient,
  onOpenAddProperty,
  error,
}: ClientAddressSearchProps) {
  const { formatMessage } = useIntl();
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const hasSelection = Boolean(clientId);
  const displayText = useMemo(() => {
    if (!clientId) return "";
    if (propertyId && propertyText) return `${clientName} — ${propertyText}`;
    if (clientName) return clientName;
    return clientId;
  }, [clientId, clientName, propertyId, propertyText]);

  const searchQuery = isOpen ? inputValue : "";
  const { data: results = [], isFetching } = useSearchAddresses(searchQuery);

  const handleFocus = () => {
    setIsOpen(true);
    setInputValue("");
  };

  const handleBlur = () => {
    setTimeout(() => {
      setIsOpen(false);
    }, 150);
  };

  const handleSelect = (result: AddressSearchResult) => {
    const cName = getClientName(result);
    const addrText = getAddressText(result);
    const cId = result.client?.id != null ? String(result.client.id) : "";
    onChange(cId, String(result.id), cName, addrText);
    setIsOpen(false);
    setInputValue("");
  };

  const handleClear = () => {
    onChange("", "", "", "");
    setInputValue("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleAddNew = () => {
    setIsOpen(false);
    if (clientId) {
      onOpenAddProperty();
    } else {
      onOpenAddClient();
    }
  };

  const inputPlaceholder = formatMessage({ id: "calendar.quickCreate.searchClientAddress" });

  return (
    <div className="relative">
      <div
        className={`flex h-[38px] items-center gap-2 rounded border bg-[#F3F4F6] px-3 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] ${
          error ? "border-red-500" : "border-[#D1D5DB]"
        } ${isOpen ? "border-[#4F46E5] ring-1 ring-[#4F46E5]" : ""}`}
      >
        {hasSelection && !isOpen ? (
          <>
            <span className="min-w-0 flex-1 truncate text-sm text-[#111827]">
              {displayText}
            </span>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selection"
              className="shrink-0 text-[#9CA3AF] hover:text-[#374151] transition-colors text-base leading-none"
            >
              ×
            </button>
          </>
        ) : (
          <input
            ref={inputRef}
            type="text"
            value={isOpen ? inputValue : ""}
            placeholder={inputPlaceholder}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onChange={(e) => setInputValue(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-[#111827] placeholder-[#9CA3AF] focus:outline-none"
          />
        )}
      </div>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-[#E5E7EB] bg-white shadow-lg">
          {isFetching && inputValue.length > 0 && (
            <div className="px-3 py-2 text-sm text-[#9CA3AF]">
              {formatMessage({ id: "loading" })}
            </div>
          )}

          {!isFetching && results.length > 0 && (
            <ul className="max-h-56 overflow-y-auto">
              {results.map((result) => {
                const cName = getClientName(result);
                const addrText = getAddressText(result);
                return (
                  <li key={result.id}>
                    <button
                      type="button"
                      onMouseDown={() => handleSelect(result)}
                      className="flex w-full flex-col items-start px-3 py-2 hover:bg-[#F3F4F6] transition-colors"
                    >
                      <span className="text-sm font-medium text-[#111827]">
                        {cName || addrText}
                      </span>
                      {cName && (
                        <span className="text-xs text-[#6B7280]">{addrText}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {!isFetching && inputValue.length > 0 && results.length === 0 && (
            <div className="px-3 py-2 text-sm text-[#6B7280]">
              {formatMessage({ id: "noResults" })}
            </div>
          )}

          {/* Sticky "Create" footer */}
          <div className="border-t border-[#F3F4F6]">
            <button
              type="button"
              onMouseDown={handleAddNew}
              className="flex w-full items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors"
            >
              <span className="text-base leading-none">+</span>
              {formatMessage({ id: "calendar.quickCreate.createClientOrAddress" })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
