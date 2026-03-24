import { useIntl } from "react-intl";
import { HiOutlineEllipsisHorizontal, HiOutlinePaperClip } from "react-icons/hi2";
import { DropdownMenu, FieldErrorMessage } from "@jadwalh-field/ui";
import type { ProductServiceItem } from "../types";

export interface ServiceItemCardProps {
  item: ProductServiceItem;
  /** Resolved title for the card (e.g. catalog name when item.title is empty). */
  headline?: string;
  formatCurrency: (value: number) => string;
  /** API validation summary for this line (e.g. `products.{index}.*`). */
  validationMessage?: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function ServiceItemCard({
  item,
  headline,
  formatCurrency,
  validationMessage,
  onEdit,
  onDelete,
}: ServiceItemCardProps) {
  const { formatMessage } = useIntl();
  const attachmentCount = item.attachments?.length ?? 0;
  const titleLine = headline?.trim() || item.title?.trim() || "";
  const hasValidation = Boolean(validationMessage?.trim());

  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-lg border bg-[#F9FAFB] px-4 py-3 ${
        hasValidation ? "border-red-400" : "border-[#E5E7EB]"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="text-[14px] leading-[20px] font-medium text-[var(--color-text-primary)]">
          {titleLine ||
            formatMessage({ id: "addRequest.addServiceProduct.unnamedLine" })}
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
        {attachmentCount > 0 && (
          <div className="mt-2 flex items-center gap-1.5 text-[12px] text-[var(--color-text-secondary)]">
            <HiOutlinePaperClip className="h-3.5 w-3.5 shrink-0" />
            <span>
              {formatMessage(
                { id: "addRequest.addServiceProduct.attachmentsCount" },
                { count: attachmentCount },
              )}
            </span>
          </div>
        )}
        {hasValidation && (
          <FieldErrorMessage message={validationMessage!} className="mt-2" />
        )}
      </div>
      <div className="relative shrink-0">
        <DropdownMenu
          width={140}
          trigger={
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:bg-[#E5E7EB] bg-transparent border-none cursor-pointer"
              aria-label={formatMessage({ id: "addRequest.addServiceProduct.close" })}
            >
              <HiOutlineEllipsisHorizontal className="h-5 w-5" />
            </button>
          }
        >
          {(close) => (
            <>
              <button
                type="button"
                className="w-full text-start px-3 py-1.5 text-sm text-[#374151] hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                onClick={() => {
                  onEdit();
                  close();
                }}
              >
                {formatMessage({ id: "addRequest.addServiceProduct.edit" })}
              </button>
              <button
                type="button"
                className="w-full text-start px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 bg-transparent border-none cursor-pointer"
                onClick={() => {
                  onDelete();
                  close();
                }}
              >
                {formatMessage({ id: "addRequest.addServiceProduct.delete" })}
              </button>
            </>
          )}
        </DropdownMenu>
      </div>
    </div>
  );
}
