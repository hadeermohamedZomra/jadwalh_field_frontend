import { useRef, useState } from "react";
import { useIntl } from "react-intl";
import { HiXMark } from "react-icons/hi2";
import { useGetProductServices } from "@/services/product-service";
import type { QuickCreateLineItem } from "../types";

interface LineItemsFieldProps {
  lineItems: QuickCreateLineItem[];
  onAdd: (item: QuickCreateLineItem) => void;
  onRemove: (id: string) => void;
}

function truncate(text: string, maxLen = 70): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).trimEnd() + "…";
}

function formatItemPrice(unitPrice?: number, currency?: string): string | null {
  if (unitPrice == null || unitPrice === 0) return null;
  if (currency) {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(unitPrice);
    } catch {
      return unitPrice.toFixed(2);
    }
  }
  return unitPrice.toFixed(2);
}

export function LineItemsField({ lineItems, onAdd, onRemove }: LineItemsFieldProps) {
  const { formatMessage } = useIntl();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: catalog = [] } = useGetProductServices(
    search ? { search } : undefined,
    { useCatalogEndpoint: true },
  );

  const addedIds = new Set(lineItems.map((li) => li.catalogId));
  const filtered = catalog.filter(
    (item) =>
      !addedIds.has(String(item.id)) &&
      (!search || item.name.toLowerCase().includes(search.toLowerCase())),
  );

  const grouped = {
    service: filtered.filter((i) => i.item_type === "service"),
    product: filtered.filter((i) => i.item_type === "product"),
  };

  const handleOpen = () => {
    setIsOpen(true);
    setSearch("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSelect = (item: (typeof catalog)[number]) => {
    onAdd({
      id: `qc-${item.id}-${Date.now()}`,
      catalogId: String(item.id),
      title: item.name,
      description: item.description ?? undefined,
      unitPrice: item.unit_price ?? undefined,
      type: item.item_type === "product" ? "product" : "service",
    });
    setIsOpen(false);
    setSearch("");
  };

  const handleBlur = () => {
    setTimeout(() => setIsOpen(false), 150);
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Selected item cards */}
      {lineItems.map((li) => {
        const price = formatItemPrice(li.unitPrice, li.currency);
        return (
          <div
            key={li.id}
            className="flex items-start gap-2 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2"
          >
            <div className="min-w-0 flex-1">
              {/* Title + price on the same row */}
              <div className="flex items-baseline justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-medium text-foreground">
                  {li.title}
                </p>
                {price && (
                  <span className="shrink-0 text-xs font-semibold text-label">
                    {price}
                  </span>
                )}
              </div>
              {/* Description below */}
              {li.description && (
                <p className="mt-0.5 truncate text-xs text-[#6B7280]">
                  {truncate(li.description)}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onRemove(li.id)}
              aria-label={formatMessage({ id: "calendar.quickCreate.removeLineItem" })}
              className="mt-0.5 shrink-0 rounded p-1 text-[#6B7280] hover:bg-gray-200 hover:text-foreground transition-colors"
            >
              <HiXMark className="h-4 w-4" />
            </button>
          </div>
        );
      })}

      {/* Search input / dropdown */}
      {isOpen ? (
        <div className="relative">
          <input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onBlur={handleBlur}
            placeholder={formatMessage({ id: "calendar.quickCreate.searchLineItem" })}
            className="w-full rounded border border-[#4F46E5] bg-white px-3 py-2 text-sm text-foreground placeholder-[#9CA3AF] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
          />

          {(grouped.service.length > 0 || grouped.product.length > 0) && (
            <div className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-[#E5E7EB] bg-white shadow-lg">
              {(["service", "product"] as const).map((type) => {
                const items = grouped[type];
                if (items.length === 0) return null;
                const labelKey =
                  type === "service"
                    ? "calendar.quickCreate.services"
                    : "calendar.quickCreate.products";
                return (
                  <div key={type}>
                    <div
                      className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B7280]${
                        type === "product" ? " border-t border-[#F3F4F6]" : ""
                      }`}
                    >
                      {formatMessage({ id: labelKey })}
                    </div>
                    {items.map((item) => {
                      const price = formatItemPrice(item.unit_price ?? undefined);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseDown={() => handleSelect(item)}
                          className="flex w-full flex-col items-start px-3 py-2 hover:bg-[#F3F4F6] transition-colors"
                        >
                          {/* Name + price on same row */}
                          <div className="flex w-full items-baseline justify-between gap-2">
                            <span className="min-w-0 truncate text-sm font-medium text-foreground">
                              {item.name}
                            </span>
                            {price && (
                              <span className="shrink-0 text-xs font-semibold text-label">
                                {price}
                              </span>
                            )}
                          </div>
                          {/* Description below */}
                          {item.description && (
                            <span className="mt-0.5 w-full truncate text-xs text-[#6B7280]">
                              {truncate(item.description)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {search && grouped.service.length === 0 && grouped.product.length === 0 && (
            <div className="absolute z-50 mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-3 text-sm text-[#6B7280] shadow-lg">
              {formatMessage({ id: "calendar.quickCreate.noItemsFound" })}
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={handleOpen}
          className="flex items-center gap-1 rounded px-2 py-1 text-sm font-medium text-label hover:bg-gray-100 transition-colors"
        >
          <span className="text-base leading-none">+</span>
          {formatMessage({ id: "calendar.quickCreate.addLineItem" })}
        </button>
      )}
    </div>
  );
}
