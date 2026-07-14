import { useIntl } from "react-intl";
import { HiOutlineEllipsisHorizontal, HiOutlinePaperClip, HiXMark } from "react-icons/hi2";
import { DropdownMenu, FieldErrorMessage } from "@jadwalh-field/ui";
import type { ProductAttachment, ProductServiceItem } from "../types";
import { hasCompleteRequestLineProductImage } from "../productService/AddServiceProductModal/utils";
import { productLineTotal } from "./moneyRounding";

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|svg)$/i;

function isPrimaryImageAttachment(a: ProductAttachment | undefined): boolean {
  if (!a?.url) return false;
  if (a.file?.type?.startsWith("image/")) return true;
  if (/^(blob:|data:image\/|https?:)/i.test(a.url)) return true;
  return (
    IMAGE_EXT.test(a.name || "") ||
    (/^https?:/i.test(a.url) && IMAGE_EXT.test(a.url))
  );
}

export interface ServiceItemCardProps {
  item: ProductServiceItem;
  /** Resolved title for the card (e.g. catalog name when item.title is empty). */
  headline?: string;
  formatCurrency: (value: number) => string;
  /** API validation summary for this line (e.g. `products.{index}.*`). */
  validationMessage?: string;
  /** Parent form is saving (e.g. multipart upload in progress). */
  isSubmitting?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  /** When false, hides the line image preview (e.g. invoice form). */
  showImage?: boolean;
  /** When false, hides the ⋯ edit/delete menu (e.g. invoice form). */
  showActionsMenu?: boolean;
  /** When false, hides the attachment count row (e.g. invoice form). */
  showAttachments?: boolean;
  /** Optional service date line (e.g. invoice form job lines). */
  serviceDateLabel?: string;
  /** Clears the line service date (invoice form). */
  onClearServiceDate?: () => void;
  /** When true, hides qty × price = total (text-only lines). */
  hidePricing?: boolean;
}

export function ServiceItemCard({
  item,
  headline,
  formatCurrency,
  validationMessage,
  isSubmitting = false,
  onEdit,
  onDelete,
  showImage = true,
  showActionsMenu = true,
  showAttachments = true,
  serviceDateLabel,
  onClearServiceDate,
  hidePricing = false,
}: ServiceItemCardProps) {
  const { formatMessage, locale } = useIntl();
  const isRtl = locale.startsWith("ar");
  const displayableAttachments = (item.attachments ?? []).filter(
    hasCompleteRequestLineProductImage,
  );
  const attachmentCount = displayableAttachments.length;
  const titleLine = headline?.trim() || item.title?.trim() || "";
  const hasValidation = Boolean(validationMessage?.trim());
  const primary = displayableAttachments[0];
  const primaryAtt =
    primary && typeof primary !== "string" ? primary : undefined;
  const isUploading =
    !!primaryAtt &&
    primaryAtt.uploadStatus === "uploading" &&
    (primaryAtt.uploadProgress ?? 0) < 100;
  const uploadProgress = primaryAtt?.uploadProgress ?? 0;
  const showImageRow =
    showImage && !!primaryAtt?.url && isPrimaryImageAttachment(primaryAtt);
  const menuLocked = isSubmitting || isUploading;

  const lineTotal = productLineTotal(item.qty, item.unitPrice);

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className={`flex items-start justify-between gap-4 rounded-lg border bg-[#F9FAFB] px-4 py-3 ${
        hasValidation ? "border-red-400" : "border-[#E5E7EB]"
      }`}
    >
      <div className="min-w-0 flex-1 text-start">
        <div
          dir="auto"
          className={`min-w-0 break-words text-[14px] leading-[20px] font-medium text-[var(--color-text-primary)]${
            hidePricing ? " whitespace-pre-wrap" : ""
          }`}
        >
          {titleLine ||
            formatMessage({ id: "addRequest.addServiceProduct.unnamedLine" })}
        </div>
        {item.description?.trim() ? (
          <p
            dir="auto"
            className="mt-1 line-clamp-2 text-[12px] leading-[18px] font-normal text-[#374151]"
          >
            {item.description}
          </p>
        ) : null}
        {serviceDateLabel?.trim() ? (
          <div className="mt-1 flex items-center gap-1">
            <p className="text-[12px] leading-[18px] font-normal text-[#374151]">
              {serviceDateLabel}
            </p>
            {onClearServiceDate ? (
              <button
                type="button"
                aria-label={formatMessage({ id: "remove" })}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#374151]"
                onClick={onClearServiceDate}
              >
                <HiXMark className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        ) : null}
        {!hidePricing && (
          <div
            className="mt-2 text-[16px] leading-[24px] font-normal text-[#374151]"
            dir="ltr"
          >
            <span className="inline-flex flex-wrap items-baseline gap-x-1 tabular-nums">
              <span>{item.qty}</span>
              <span aria-hidden>×</span>
              <span>{formatCurrency(item.unitPrice)}</span>
              <span aria-hidden>=</span>
              <span className="font-semibold text-[#374151]">
                {formatCurrency(lineTotal)}
              </span>
            </span>
          </div>
        )}
        {showAttachments && attachmentCount > 0 && (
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
        {showImageRow && (
          <div className="mt-2 flex min-w-0 items-center gap-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded border border-[#E5E7EB] bg-[#F9FAFB]">
              <img
                src={primaryAtt!.url}
                alt={primaryAtt!.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              {isUploading && (
                <div className="flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]">
                    <div
                      className="h-full rounded-full bg-[#060606] transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-end text-sm text-[#6B7280]">
                    {uploadProgress}%
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
        {hasValidation && (
          <FieldErrorMessage message={validationMessage!} className="mt-2" />
        )}
      </div>
      {showActionsMenu ? (
        <div className="relative shrink-0">
          <DropdownMenu
            width={140}
            trigger={
              <button
                type="button"
                disabled={menuLocked}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:bg-[#E5E7EB] bg-transparent border-none cursor-pointer disabled:pointer-events-none disabled:opacity-50"
                aria-label={formatMessage({
                  id: "addRequest.addServiceProduct.moreActions",
                })}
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
      ) : null}
    </div>
  );
}
