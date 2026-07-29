import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import type { VoucherInvoiceItem } from "../types";

interface Props {
  invoice: VoucherInvoiceItem;
  isRTL: boolean;
}

export function ReceiptVoucherInvoiceCard({ invoice, isRTL }: Props) {
  const intl = useIntl();
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/invoices/${invoice.id}`);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="w-full cursor-pointer rounded-lg border-[0.5px] border-[#3C3C434A] bg-white p-4 text-start transition-colors hover:bg-[#F9FAFB]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-sm font-semibold text-[#111827]">
            {invoice.invoiceNumber}
          </span>
          {invoice.invoiceTitle && (
            <span className="text-xs text-[#6B7280] truncate">
              {invoice.invoiceTitle}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
        <div className="flex flex-col">
          <span className="text-xs text-[#6B7280]">
            {intl.formatMessage({ id: "receiptVouchers.detail.remainingBalance" })}
          </span>
          <span className="text-sm font-medium text-[#111827]">
            {invoice.amountDisplay ?? invoice.remainingBalance.toFixed(2)}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-[#6B7280]">
            {intl.formatMessage({ id: "receiptVouchers.detail.distributedAmount" })}
          </span>
          <span className="text-sm font-medium text-[#111827]">
            {invoice.distributedAmount.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-[#6B7280]">
        <span>
          {intl.formatMessage({ id: "receiptVouchers.detail.statusBefore" })}
        </span>
        <span className="font-medium text-[#111827]">{invoice.statusBefore}</span>
        <span className="text-[#9CA3AF]">{isRTL ? "→" : "→"}</span>
        <span>
          {intl.formatMessage({ id: "receiptVouchers.detail.statusAfter" })}
        </span>
        <span className="font-medium text-[#111827]">{invoice.statusAfter}</span>
      </div>
    </button>
  );
}
