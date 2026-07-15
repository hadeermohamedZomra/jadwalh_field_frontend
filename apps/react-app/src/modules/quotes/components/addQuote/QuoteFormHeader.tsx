import { forwardRef, type ReactNode } from "react";
import { useIntl } from "react-intl";
import {
  HiChevronDown,
  HiMiniArrowLeft,
  HiMiniArrowRight,
  HiOutlineEnvelope,
  HiOutlineWrenchScrewdriver,
} from "react-icons/hi2";
import { MdOutlineMarkEmailRead } from "react-icons/md";
import { DropdownMenu, SyncfusionButton } from "@jadwalh-field/ui";
import type { QuoteSaveMenuAction } from "./types";

export interface QuoteFormHeaderProps {
  isRTL: boolean;
  containerWidth: string;
  subtitle?: string;
  isEdit?: boolean;
  onBack: () => void;
  onSave: (action: QuoteSaveMenuAction) => void;
  isSaving?: boolean;
}

export const QuoteFormHeader = forwardRef<HTMLDivElement, QuoteFormHeaderProps>(
  function QuoteFormHeader(
    { isRTL, containerWidth, subtitle, isEdit = false, onBack, onSave, isSaving },
    ref,
  ) {
    const { formatMessage } = useIntl();

    const menuItems: {
      action: QuoteSaveMenuAction;
      labelId: string;
      icon: ReactNode;
    }[] = [
      {
        action: "send_email",
        labelId: "quotes.form.saveAndSendEmail",
        icon: <HiOutlineEnvelope className="h-5 w-5 shrink-0 text-[#111827]" />,
      },
      {
        action: "convert_to_job",
        labelId: "quotes.form.saveAndConvertToJob",
        icon: (
          <HiOutlineWrenchScrewdriver className="h-5 w-5 shrink-0 text-[#111827]" />
        ),
      },
      {
        action: "mark_awaiting",
        labelId: "quotes.form.saveAndMarkAwaiting",
        icon: (
          <MdOutlineMarkEmailRead className="h-5 w-5 shrink-0 text-[#111827]" />
        ),
      },
    ];

    return (
      <div
        ref={ref}
        className="sticky top-0 z-30 mb-4 flex w-full shrink-0 min-h-[64px] items-center justify-center border-b border-[#E5E7EB] bg-[#EEEEEE] md:px-6 pt-0"
      >
        <div
          className={`flex flex-wrap items-center justify-between gap-3 ${containerWidth} min-w-0 py-4 md:py-0`}
        >
          <button
            type="button"
            className="flex min-w-0 shrink-0 flex-col gap-0.5 border-none bg-transparent text-start text-inherit"
            aria-label={formatMessage({ id: "addRequest.back" })}
            onClick={onBack}
          >
            <span className="flex items-center gap-2">
              {isRTL ? (
                <HiMiniArrowRight className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]" />
              ) : (
                <HiMiniArrowLeft className="h-5 w-5 shrink-0 cursor-pointer text-[#111827]" />
              )}
              <span className="truncate text-[18px] font-semibold leading-[28px] text-[#111827]">
                {formatMessage({
                  id: isEdit
                    ? "quotes.form.pageTitleEdit"
                    : "quotes.form.pageTitleNew",
                })}
              </span>
            </span>
            {subtitle?.trim() ? (
              <span className="ps-7 text-sm text-[#6B7280]">{subtitle}</span>
            ) : null}
          </button>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <div className="inline-flex items-stretch overflow-hidden rounded-lg shadow-sm">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => onSave("save")}
                className="flex min-h-[38px] min-w-[132px] items-center justify-center border border-[#060606] bg-[#060606] px-3 text-sm capitalize text-white shadow-sm transition-colors hover:bg-[#1a1a1a] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving
                  ? formatMessage({ id: "addRequest.saving" })
                  : formatMessage({ id: "quotes.form.saveQuotation" })}
              </button>
              <DropdownMenu
                isRTL={isRTL}
                width={260}
                align="right"
                wrapperClassName="flex"
                trigger={
                  <button
                    type="button"
                    disabled={isSaving}
                    aria-label={formatMessage({ id: "quotes.form.saveAndMenu" })}
                    className="flex min-h-[38px] min-w-[38px] items-center justify-center border border-l border-l-white/25 border-[#060606] bg-[#060606] px-2.5 text-white shadow-sm transition-colors hover:bg-[#1a1a1a] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <HiChevronDown className="h-4 w-4" aria-hidden />
                  </button>
                }
              >
                {(close) => (
                  <div className="py-1">
                    <p className="m-0 px-4 py-2 text-xs font-normal text-[#9CA3AF]">
                      {formatMessage({ id: "quotes.form.saveAnd" })}
                    </p>
                    {menuItems.map((item) => (
                      <button
                        key={item.action}
                        type="button"
                        className="flex w-full items-center gap-3 bg-transparent px-4 py-2.5 text-start text-sm text-[#374151] hover:bg-[#F9FAFB]"
                        onClick={() => {
                          close();
                          onSave(item.action);
                        }}
                      >
                        {item.icon}
                        {formatMessage({ id: item.labelId })}
                      </button>
                    ))}
                  </div>
                )}
              </DropdownMenu>
            </div>

            <SyncfusionButton
              variant="outline"
              onClick={onBack}
              disabled={isSaving}
              className="w-[75px]"
            >
              {formatMessage({ id: "settings.cancel" })}
            </SyncfusionButton>
          </div>
        </div>
      </div>
    );
  },
);

QuoteFormHeader.displayName = "QuoteFormHeader";
