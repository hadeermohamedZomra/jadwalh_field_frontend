import { useIntl } from "react-intl";
import { HiOutlineEllipsisVertical, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi2";
import type { RefObject } from "react";
import type { ProductServiceItem } from "../types";

export interface ServiceItemCardProps {
  item: ProductServiceItem;
  formatCurrency: (value: number) => string;
  menuOpen: boolean;
  onMenuToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  menuRef?: RefObject<HTMLDivElement | null>;
}

export function ServiceItemCard({
  item,
  formatCurrency,
  menuOpen,
  onMenuToggle,
  onEdit,
  onDelete,
  menuRef,
}: ServiceItemCardProps) {
  const { formatMessage } = useIntl();

  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="text-[14px] leading-[20px] font-medium text-[var(--color-text-primary)]">
          {item.title}
        </div>
        <p className="mt-1 line-clamp-2 text-[12px] leading-[18px] font-normal text-[var(--color-text-secondary)]">
          {item.description}
        </p>
        <div className="mt-2 text-[16px] leading-[24px] font-normal text-[var(--color-text-primary)]">
          <span>
            {item.qty} x {formatCurrency(item.unitPrice)} ={" "}
          </span>
          <span className="font-semibold">
            {formatCurrency(item.qty * item.unitPrice)}
          </span>
        </div>
      </div>
      <div
        ref={menuRef}
        className="relative shrink-0"
      >
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:bg-[#E5E7EB]"
          aria-label={formatMessage({ id: "addRequest.addServiceProduct.close" })}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={onMenuToggle}
        >
          <HiOutlineEllipsisVertical className="h-5 w-5" />
        </button>
        {menuOpen && (
          <div
            className="absolute right-0 top-full z-50 mt-1 min-w-[140px] rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
            role="menu"
          >
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[var(--color-text-primary)] hover:bg-[#F3F4F6]"
              onClick={onEdit}
            >
              <HiOutlinePencil className="h-4 w-4 shrink-0" />
              {formatMessage({ id: "addRequest.addServiceProduct.edit" })}
            </button>
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[var(--color-text-primary)] hover:bg-[#F3F4F6]"
              onClick={onDelete}
            >
              <HiOutlineTrash className="h-4 w-4 shrink-0" />
              {formatMessage({ id: "addRequest.addServiceProduct.delete" })}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
