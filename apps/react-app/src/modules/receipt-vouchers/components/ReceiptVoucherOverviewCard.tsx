import { getProfileData } from "@/store/profile.slice";
import { formatIsoDateWithRegionalPattern } from "@/utils/date";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";

interface Props {
  voucherNumber: string;
  amount: string;
  issuedDate: string | null;
}

export function ReceiptVoucherOverviewCard({
  voucherNumber,
  amount,
  issuedDate,
}: Props) {
  const intl = useIntl();
  const isRTL = intl.locale.startsWith("ar");
  const locale = isRTL ? "ar" : "en";
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";
  const currency = !isRTL ? currencyCode.code : currencyCode.symbol;
  const dateFormat = profileData?.regional_settings?.date_format;

  const rows: { label: string; value: string }[] = [
    {
      label: intl.formatMessage({ id: "receiptVouchers.detail.voucherNumber" }),
      value: voucherNumber,
    },
    {
      label: intl.formatMessage({ id: "receiptVouchers.detail.voucherAmount" }),
      value: `${amount} ${currency}`,
    },
    {
      label: intl.formatMessage({ id: "receiptVouchers.detail.issuedDate" }),
      value: issuedDate
        ? formatIsoDateWithRegionalPattern(issuedDate, dateFormat, locale)
        : "\u2014",
    },
  ];

  return (
    <div className="w-full rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
      <div className="flex items-center justify-between rounded-t-lg border-b-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] px-4 py-2 min-h-[48px]">
        <h3 className="text-sm font-semibold text-foreground">
          {intl.formatMessage({ id: "receiptVouchers.detail.overview" })}
        </h3>
      </div>
      <div className="flex flex-col p-4">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between py-2 border-b-[0.5px] border-[#F3F4F6] last:border-b-0"
          >
            <span className="text-xs text-[#6B7280]">{row.label}</span>
            <span className="text-sm font-medium text-[#111827]">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
