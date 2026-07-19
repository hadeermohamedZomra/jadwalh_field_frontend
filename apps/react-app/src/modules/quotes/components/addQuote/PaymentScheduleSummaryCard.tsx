import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { HiOutlinePencil } from "react-icons/hi2";
import { getEnumsData } from "@/store/enums.slice";
import { getProfileData } from "@/store/profile.slice";
import { resolveProfileCurrencyDisplay } from "@/utils/profile-currency";
import {
  computeRowMonetaryTotal,
  getAllScheduleRowsForDisplay,
  resolveRowDescription,
} from "@/modules/quotes/deposit-payment-schedule/calculations";
import type { DepositPaymentConfig } from "@/modules/quotes/deposit-payment-schedule/types";

export interface PaymentScheduleSummaryCardProps {
  config: DepositPaymentConfig;
  jobTotal: number;
  onEdit: () => void;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function PaymentScheduleSummaryCard({
  config,
  jobTotal,
  onEdit,
}: PaymentScheduleSummaryCardProps) {
  const { formatMessage, formatNumber, locale } = useIntl();
  const profileData = useSelector(getProfileData);
  const enumsState = useSelector(getEnumsData);
  const enums = enumsState?.enums as Record<string, unknown> | undefined;
  const currency = resolveProfileCurrencyDisplay(profileData?.currency, locale);

  const formatMoney = (amount: number) =>
    `${formatNumber(round2(amount), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${currency}`;

  const rows = getAllScheduleRowsForDisplay(config);

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="m-0 text-sm font-semibold text-[#111827]">
          {formatMessage({ id: "quotes.form.depositSchedule.paymentSchedule" })}
        </h4>
        <button
          type="button"
          className="flex size-8 items-center justify-center border-none bg-transparent p-0 text-[#6B7280] hover:text-[#111827]"
          onClick={onEdit}
          aria-label={formatMessage({ id: "quotes.form.depositSchedule.title" })}
        >
          <HiOutlinePencil className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
        <span className="text-xs font-medium uppercase tracking-wide text-[#9CA3AF]">
          {formatMessage({ id: "quotes.form.depositSchedule.description" })}
        </span>
        <span className="text-end text-xs font-medium uppercase tracking-wide text-[#9CA3AF]">
          {formatMessage({ id: "quotes.form.depositSchedule.total" })}
        </span>

        {rows.map((row, index) => {
          const label = resolveRowDescription(
            row.description,
            formatMessage(
              { id: "quotes.detail.paymentItem" },
              { number: index + 1 },
            ),
          );
          const amount = computeRowMonetaryTotal(
            row.value,
            config.valueType,
            jobTotal,
            enums,
          );
          return (
            <div key={`schedule-summary-${index}`} className="contents">
              <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-[#111827]">
                <span>{label}</span>
                {index === 0 && config.isDepositRequired ? (
                  <span className="rounded-full bg-[#DBEAFE] px-2 py-0.5 text-xs font-medium text-[#1D4ED8]">
                    {formatMessage({
                      id: "quotes.form.depositSchedule.requiredQuoteDeposit",
                    })}
                  </span>
                ) : null}
              </div>
              <span className="text-end text-sm tabular-nums text-[#111827]">
                {formatMoney(amount)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
