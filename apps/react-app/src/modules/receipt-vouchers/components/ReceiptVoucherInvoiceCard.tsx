import { useSelector } from "react-redux";
import { getProfileData } from "@/store/profile.slice";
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
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";
  const currency = !isRTL ? currencyCode.code : currencyCode.symbol;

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
           {intl.formatMessage({ id: "receiptVouchers.detail.invoiceNumberPrefix" })} #{invoice.invoiceNumber}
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
            {invoice.amountDisplay ?? invoice.remainingBalance.toFixed(2)} {currency}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-[#6B7280]">
            {intl.formatMessage({ id: "receiptVouchers.detail.distributedAmount" })}
          </span>
          <span className="text-sm font-medium text-[#111827]">
            {invoice.distributedAmount.toFixed(2)} {currency}
          </span>
        </div>
      </div>

      <div className="mt-3 text-xs text-[#6B7280]">
        {intl.formatMessage({ id: "receiptVouchers.detail.statusBefore" })}{" "}
        <span className="font-medium text-[#111827]">{invoice.statusBefore}</span>{" "}
        {intl.formatMessage({
          id: "receiptVouchers.detail.statusThenBecome",
        })}{" "}
        <span className="font-medium text-[#111827]">{invoice.statusAfter}</span>{" "}
      </div>
    </button>
  );
}
