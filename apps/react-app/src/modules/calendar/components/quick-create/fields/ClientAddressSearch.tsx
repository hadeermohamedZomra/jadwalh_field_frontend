import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { useAnchoredDropdownPosition } from "@jadwalh-field/ui";
import {
  type AddressSearchResult,
  useSearchAddresses,
} from "@/services/client-service";

const DROPDOWN_Z_INDEX = 9100;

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
  /** Always opens the chooser popup (create or select client). */
  onOpenChooser: () => void;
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
  onOpenChooser,
  error,
}: ClientAddressSearchProps) {
  const { formatMessage } = useIntl();
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Show the display chip whenever a client is selected, even if the address isn't chosen yet.
  const hasSelection = Boolean(clientId);

  const displayText = useMemo(() => {
    if (!clientId) return "";
    if (propertyId && propertyText) return `${clientName} — ${propertyText}`;
    if (clientName) return clientName;
    return clientId;
  }, [clientId, clientName, propertyId, propertyText]);

  const searchQuery = isOpen ? inputValue : "";
  const { data: results = [], isFetching } = useSearchAddresses(searchQuery);

  const dropdownRect = useAnchoredDropdownPosition({
    enabled: isOpen,
    anchorRef,
    deps: [results.length, inputValue, isFetching],
  });

  // Close on outside pointer interaction. Blur-based closing breaks once the
  // list is portaled out of the input, because touching the list to scroll it
  // would blur the input and dismiss the dropdown.
  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (anchorRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      setIsOpen(false);
      setInputValue("");
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [isOpen]);

  const handleFocus = () => {
    setIsOpen(true);
    setInputValue("");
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

  const handleCreateAction = () => {
    setIsOpen(false);
    onOpenChooser();
  };

  const inputPlaceholder = formatMessage({ id: "calendar.quickCreate.searchClientAddress" });

  return (
    <div className="relative" ref={anchorRef}>
      <div
        className={`flex h-[38px] items-center gap-2 rounded border bg-[#F3F4F6] px-3 shadow-sm ${
          error ? "border-red-500" : "border-[#D1D5DB]"
        } ${isOpen ? "border-[#4F46E5] ring-1 ring-[#4F46E5]" : ""}`}
      >
        {hasSelection && !isOpen ? (
          <>
            <span className="min-w-0 flex-1 truncate text-sm text-foreground">
              {displayText}
            </span>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selection"
              className="shrink-0 text-[#9CA3AF] hover:text-label transition-colors text-base leading-none"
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
            onChange={(e) => setInputValue(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder-[#9CA3AF] focus:outline-none"
          />
        )}
      </div>

      {isOpen &&
        dropdownRect &&
        createPortal(
          <div
            ref={dropdownRef}
            className="flex flex-col overflow-hidden rounded-md border border-[#E5E7EB] bg-white shadow-lg"
            style={{
              position: "fixed",
              left: dropdownRect.left,
              top: dropdownRect.top,
              width: dropdownRect.width,
              maxHeight: dropdownRect.maxHeight,
              zIndex: DROPDOWN_Z_INDEX,
            }}
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              {isFetching && inputValue.length > 0 && (
                <div className="px-3 py-2 text-sm text-label">
                  {formatMessage({ id: "loading" })}
                </div>
              )}

              {!isFetching && results.length > 0 && (
                <ul>
                  {results.map((result) => {
                    const cName = getClientName(result);
                    const addrText = getAddressText(result);
                    return (
                      <li key={result.id}>
                        <button
                          type="button"
                          onMouseDown={() => handleSelect(result)}
                          className="flex w-full flex-col items-start px-3 py-2.5 hover:bg-[#F3F4F6] transition-colors border-b border-[#F9FAFB] last:border-b-0"
                        >
                          <span className="text-sm font-medium text-foreground">
                            {cName || addrText}
                          </span>
                          {cName && (
                            <span className="mt-0.5 text-xs text-label">{addrText}</span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {!isFetching && inputValue.length > 0 && results.length === 0 && (
                <div className="px-3 py-2 text-sm text-label">
                  {formatMessage({ id: "noResults" })}
                </div>
              )}
            </div>

            {/* Sticky "Create Client or Address" — always visible */}
            <div className="shrink-0 border-t border-[#F3F4F6]">
              <button
                type="button"
                onMouseDown={handleCreateAction}
                className="flex w-full items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors"
              >
                <span className="text-base leading-none">+</span>
                {formatMessage({ id: "calendar.quickCreate.createClientOrAddress" })}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
