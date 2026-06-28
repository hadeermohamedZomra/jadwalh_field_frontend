import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { HiXMark } from "react-icons/hi2";
import { useGetProductServices } from "@/services/product-service";
import type { ProductServiceItemMapped } from "@/modules/settings/components/productsServices/mappers";
import { getProfileData } from "@/store/profile.slice";
import { formatCurrencyWithProfile } from "@/utils/profile-currency";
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

function formatItemPrice(unitPrice?: number, currencyCode = ""): string | null {
  if (unitPrice == null || unitPrice === 0) return null;
  return formatCurrencyWithProfile(unitPrice, currencyCode);
}

type CatalogItemType = "product" | "service";

const LINE_ITEM_GROUP_ORDER: CatalogItemType[] = ["product", "service"];
const DROPDOWN_Z_INDEX = 9100;
const DROPDOWN_GAP = 4;
const DROPDOWN_MAX_HEIGHT = 240;

interface FloatingDropdownRect {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
}

function resolveCatalogItemType(item: ProductServiceItemMapped): CatalogItemType {
  if (item.item_type === "product" || item.item_type === "service") {
    return item.item_type;
  }

  const valueLabel = item.item_type_value?.toLowerCase().trim();
  if (valueLabel === "product" || valueLabel === "service") {
    return valueLabel;
  }

  return "service";
}

function groupCatalogItems(items: ProductServiceItemMapped[]) {
  return {
    product: items.filter((item) => resolveCatalogItemType(item) === "product"),
    service: items.filter((item) => resolveCatalogItemType(item) === "service"),
  };
}

export function LineItemsField({ lineItems, onAdd, onRemove }: LineItemsFieldProps) {
  const { formatMessage } = useIntl();
  const currencyCode = useSelector((state) => getProfileData(state).currency ?? "");
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [dropdownRect, setDropdownRect] = useState<FloatingDropdownRect | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownPortalRef = useRef<HTMLDivElement>(null);

  const { data: catalog = [] } = useGetProductServices(
    search ? { search } : undefined,
  );

  const addedIds = new Set(lineItems.map((li) => li.catalogId));
  const filtered = catalog.filter(
    (item) =>
      !addedIds.has(String(item.id)) &&
      (!search || item.name.toLowerCase().includes(search.toLowerCase())),
  );

  const grouped = useMemo(() => groupCatalogItems(filtered), [filtered]);
  const hasDropdownResults = grouped.product.length > 0 || grouped.service.length > 0;
  const showNoResults = Boolean(search) && !hasDropdownResults;
  const showFloatingDropdown = isOpen && (hasDropdownResults || showNoResults);

  const updateDropdownPosition = useCallback(() => {
    if (!showFloatingDropdown || !anchorRef.current) {
      setDropdownRect(null);
      return;
    }

    const rect = anchorRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - DROPDOWN_GAP - 8;
    const maxHeight = Math.min(
      DROPDOWN_MAX_HEIGHT,
      Math.max(120, spaceBelow),
    );

    setDropdownRect({
      left: rect.left,
      top: rect.bottom + DROPDOWN_GAP,
      width: rect.width,
      maxHeight,
    });
  }, [showFloatingDropdown]);

  useLayoutEffect(() => {
    updateDropdownPosition();
  }, [
    updateDropdownPosition,
    showFloatingDropdown,
    search,
    grouped.product.length,
    grouped.service.length,
  ]);

  useEffect(() => {
    if (!showFloatingDropdown) return;

    const onReposition = () => updateDropdownPosition();
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);

    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [showFloatingDropdown, updateDropdownPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const onDocumentMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (anchorRef.current?.contains(target)) return;
      if (dropdownPortalRef.current?.contains(target)) return;
      setIsOpen(false);
      setSearch("");
    };

    document.addEventListener("mousedown", onDocumentMouseDown);
    return () => document.removeEventListener("mousedown", onDocumentMouseDown);
  }, [isOpen]);

  const handleOpen = () => {
    setIsOpen(true);
    setSearch("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSelect = (item: ProductServiceItemMapped) => {
    onAdd({
      id: `qc-${item.id}-${Date.now()}`,
      catalogId: String(item.id),
      title: item.name,
      description: item.description ?? undefined,
      unitPrice: item.unit_price ?? undefined,
      type: resolveCatalogItemType(item),
    });
    setIsOpen(false);
    setSearch("");
  };

  const renderDropdownContent = () => {
    if (showNoResults) {
      return (
        <div className="px-3 py-3 text-sm text-[#6B7280]">
          {formatMessage({ id: "calendar.quickCreate.noItemsFound" })}
        </div>
      );
    }

    return LINE_ITEM_GROUP_ORDER.filter((type) => grouped[type].length > 0).map(
      (type, groupIndex) => {
        const items = grouped[type];
        const labelKey =
          type === "service"
            ? "calendar.quickCreate.services"
            : "calendar.quickCreate.products";
        return (
          <div key={type}>
            <div
              className={`sticky top-0 z-10 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#6B7280]${
                groupIndex > 0 ? " border-t border-[#F3F4F6]" : ""
              }`}
            >
              {formatMessage({ id: labelKey })}
            </div>
            {items.map((item) => {
              const price = formatItemPrice(item.unit_price ?? undefined, currencyCode);
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={() => handleSelect(item)}
                  className="flex w-full flex-col items-start px-3 py-2 hover:bg-[#F3F4F6] transition-colors"
                >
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
      },
    );
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Selected item cards */}
      {lineItems.map((li) => {
        const price = formatItemPrice(li.unitPrice, currencyCode);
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
        <div ref={anchorRef} className="relative">
          <input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={formatMessage({ id: "calendar.quickCreate.searchLineItem" })}
            className="w-full rounded border border-[#4F46E5] bg-white px-3 py-2 text-sm text-foreground placeholder-[#9CA3AF] focus:outline-none focus:ring-1 focus:ring-[#4F46E5]"
          />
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

      {showFloatingDropdown &&
        dropdownRect &&
        createPortal(
          <div
            ref={dropdownPortalRef}
            className="overflow-y-auto rounded-md border border-[#E5E7EB] bg-white shadow-lg"
            style={{
              position: "fixed",
              left: dropdownRect.left,
              top: dropdownRect.top,
              width: dropdownRect.width,
              maxHeight: dropdownRect.maxHeight,
              zIndex: DROPDOWN_Z_INDEX,
            }}
          >
            {renderDropdownContent()}
          </div>,
          document.body,
        )}
    </div>
  );
}
