import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { HiOutlineBanknotes, HiOutlineEye } from "react-icons/hi2";
import { FiMoreVertical, FiPlus } from "react-icons/fi";
import {
  DropdownMenu,
  SyncfusionButton,
  SyncfusionCheckbox,
} from "@jadwalh-field/ui";
import { getProfileData } from "@/store/profile.slice";
import { getProfileCurrencyCode } from "@/utils/profile-currency";
import type { QuoteProductServiceItem } from "../components/addQuote/types";
import type { PaymentSchedule } from "../types";
import {
  DEFAULT_QUOTE_CLIENT_VIEW_VISIBILITY,
  type QuoteClientViewVisibility,
} from "../quoteClientViewVisibility";
import { QuoteClientViewModal } from "./QuoteClientViewModal";

const EM_DASH = "—";

function formatMoney(
  intl: ReturnType<typeof useIntl>,
  amount: number | null | undefined,
): string {
  if (amount == null || !Number.isFinite(amount)) return EM_DASH;
  return intl.formatNumber(amount, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function SummaryRow({
  label,
  value,
  labelClassName = "text-[16px] font-normal text-[#374151]",
  valueClassName = "text-[16px] font-semibold tabular-nums tracking-tight text-[#111827]",
}: {
  label: string;
  value: string;
  valueClassName?: string;
  labelClassName?: string;
}) {
  return (
    <div className="flex w-full items-baseline justify-between gap-8">
      <span className={`min-w-0 shrink ${labelClassName}`}>{label}</span>
      <span className={`shrink-0 text-end ${valueClassName}`}>{value}</span>
    </div>
  );
}

function DisplayLine({
  item,
  canUpdate,
  currencySuffix,
  intl,
  onEdit,
  onDelete,
}: {
  item: QuoteProductServiceItem;
  canUpdate: boolean;
  currencySuffix: string;
  intl: ReturnType<typeof useIntl>;
  onEdit?: (itemId: string) => void;
  onDelete?: (itemId: string) => void;
}) {
  const lineTotal = item.qty * item.unitPrice;
  const hasPricing = Number.isFinite(item.unitPrice) && item.unitPrice > 0;
  const isOptional = item.is_optional;
  const isTextOnly = item.is_text;
  const isSelected = item.is_selected === true;

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {isOptional ? (
              <SyncfusionCheckbox checked={isSelected} disabled={true} />
            ) : null}
            <p
              className={`m-0 text-sm font-medium leading-[20px] text-[#111827]${
                isTextOnly ? " whitespace-pre-wrap" : ""
              }`}
            >
              {item.title || item.name || EM_DASH}
            </p>
          </div>
          {item.description?.trim() ? (
            <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-xs leading-relaxed text-[#374151]">
              {item.description.trim()}
            </p>
          ) : null}
          {(isOptional || isTextOnly) && (
            <p className="mt-1 text-xs text-[#6B7280]">
              {intl.formatMessage({
                id: isTextOnly
                  ? "quotes.form.textOnlyLine"
                  : "quotes.form.optionalLine",
              })}
            </p>
          )}
        </div>

        {canUpdate && (onEdit || onDelete) && (
          <DropdownMenu
            width={160}
            isRTL={intl.locale === "ar"}
            trigger={
              <button
                type="button"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300"
                aria-label={intl.formatMessage({
                  id: "invoices.list.moreActions",
                })}
              >
                <FiMoreVertical size={16} aria-hidden />
              </button>
            }
          >
            {(close) => (
              <>
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onEdit(item.id);
                      close();
                    }}
                    className="flex w-full cursor-pointer items-center justify-start gap-2 border-none bg-transparent px-3 py-1.5 text-sm text-[#374151] hover:bg-gray-50"
                  >
                    {intl.formatMessage({ id: "quotes.list.edit" })}
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(item.id);
                      close();
                    }}
                    className="flex w-full cursor-pointer items-center justify-start gap-2 border-none bg-transparent px-3 py-1.5 text-sm text-[#374151] hover:bg-gray-50"
                  >
                    {intl.formatMessage({ id: "quotes.detail.delete" })}
                  </button>
                )}
              </>
            )}
          </DropdownMenu>
        )}
      </div>

      {!isTextOnly && hasPricing ? (
        <p className="mt-3 text-base tabular-nums text-[#374151]" dir="ltr">
          <span className="inline-flex flex-wrap items-baseline gap-x-1">
            <span className="text-[16px] font-normal text-[#374151]">
              {intl.formatNumber(item.qty, { maximumFractionDigits: 0 })}
            </span>
            <span
              className="text-[16px] font-normal text-[#374151]"
              aria-hidden
            >
              x
            </span>
            <span className="text-[16px] font-normal text-[#374151]">
              {formatMoney(intl, item.unitPrice)}
              {Number.isFinite(item.unitPrice) ? currencySuffix : ""}
            </span>
            <span
              className="text-[16px] font-normal text-[#374151]"
              aria-hidden
            >
              =
            </span>
            <span className="text-[16px] font-semibold text-[#111827]">
              {formatMoney(intl, lineTotal)}
              {Number.isFinite(lineTotal) ? currencySuffix : ""}
            </span>
          </span>
        </p>
      ) : null}
    </div>
  );
}

export interface QuoteProductServiceDisplayCardProps {
  serviceItems: QuoteProductServiceItem[];
  totalAmount?: number | null;
  subtotalAmount?: number | null;
  discountAmount?: number | null;
  vatAmount?: number | null;
  balanceAmount?: number | null;
  depositAmount?: number | null;
  paymentSchedule?: PaymentSchedule | null;
  clientView?: QuoteClientViewVisibility | null;
  onEdit?: (itemId: string) => void;
  onDelete?: (itemId: string) => void;
  onAdd?: () => void;
  onAddTextOnly?: () => void;
  canUpdate?: boolean;
  quoteId?: number;
}

export function QuoteProductServiceDisplayCard({
  serviceItems,
  totalAmount,
  subtotalAmount,
  discountAmount,
  vatAmount,
  paymentSchedule,
  clientView,
  onEdit,
  onDelete,
  onAdd,
  onAddTextOnly,
  canUpdate = false,
}: QuoteProductServiceDisplayCardProps) {
  const intl = useIntl();
  const [clientViewOpen, setClientViewOpen] = useState(false);
  const resolvedClientView = clientView ?? DEFAULT_QUOTE_CLIENT_VIEW_VISIBILITY;
  const profileData = useSelector(getProfileData);
  const currency = getProfileCurrencyCode(
    profileData?.currency ?? "",
    intl.locale,
  );
  const currencySuffix = currency ? ` ${currency}` : "";

  const subtotal = useMemo(() => {
    if (subtotalAmount != null && Number.isFinite(subtotalAmount)) {
      return subtotalAmount;
    }
    if (serviceItems.length === 0) return null;
    const sum = serviceItems.reduce((acc, item) => {
      const lineTotal = item.qty * item.unitPrice;
      return acc + (Number.isFinite(lineTotal) ? lineTotal : 0);
    }, 0);
    return Number.isFinite(sum) ? sum : null;
  }, [serviceItems, subtotalAmount]);

  const discount =
    discountAmount != null && Number.isFinite(discountAmount)
      ? discountAmount
      : null;

  const vat =
    vatAmount != null && Number.isFinite(vatAmount) ? vatAmount : null;

  const total =
    totalAmount != null && Number.isFinite(totalAmount)
      ? totalAmount
      : subtotal;

  const moneyCell = (n: number | null | undefined) => {
    if (n == null || !Number.isFinite(n)) return EM_DASH;
    return `${formatMoney(intl, n)}${currencySuffix}`;
  };

  const discountCell =
    discount != null && discount !== 0
      ? moneyCell(discount)
      : discount === 0
        ? moneyCell(0)
        : EM_DASH;

  const vatCell =
    vat != null && vat !== 0
      ? moneyCell(vat)
      : vat === 0
        ? moneyCell(0)
        : EM_DASH;

  const hasPaymentInfo = paymentSchedule?.payment_schedule_mode !== "1";
  const hasItems = serviceItems.length > 0;

  return (
    <div className="w-full overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
      <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-3 border-b-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3 md:px-6">
        <h3 className="m-0 text-sm font-medium leading-7 text-[#111827]">
          {intl.formatMessage({ id: "quotes.form.productService" })}
        </h3>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setClientViewOpen(true)}
            className="m-0 flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 text-sm font-medium text-[#4F46E5] underline decoration-[#4F46E5] underline-offset-[3px] hover:opacity-90"
          >
            <HiOutlineEye className="size-4 text-[#4F46E5]" />
            {intl.formatMessage({ id: "quotes.form.clientView" })}
          </button>
          {canUpdate && (
            <>
              {onAdd && (
                <SyncfusionButton
                  type="button"
                  variant="outline"
                  onClick={onAdd}
                  className="!min-h-8"
                >
                  <span className="flex items-center gap-1.5">
                    <FiPlus size={16} aria-hidden />
                    {intl.formatMessage({ id: "quotes.form.add" })}
                  </span>
                </SyncfusionButton>
              )}
              {onAddTextOnly && (
                <SyncfusionButton
                  type="button"
                  variant="outline"
                  onClick={onAddTextOnly}
                  className="!min-h-8"
                >
                  <span className="flex items-center gap-1.5">
                    <FiPlus size={16} aria-hidden />
                    {intl.formatMessage({ id: "quotes.form.addTextOnly" })}
                  </span>
                </SyncfusionButton>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col">
        {!hasItems ? (
          <div className="px-4 py-12 text-center md:px-6">
            <p className="m-0 text-sm text-[#6B7280]">
              {intl.formatMessage({ id: "quotes.detail.noServiceItems" })}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 bg-[#F9FAFB] p-3">
            {serviceItems.map((item) => (
              <DisplayLine
                key={item.id}
                item={item}
                canUpdate={canUpdate}
                currencySuffix={currencySuffix}
                intl={intl}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}

        {hasItems && (
          <div className="border-t-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] p-6">
            <div className="flex w-full flex-col gap-3">
              <SummaryRow
                label={intl.formatMessage({ id: "invoices.detail.subtotal" })}
                value={subtotal != null ? moneyCell(subtotal) : EM_DASH}
              />
              <SummaryRow
                label={intl.formatMessage({ id: "invoices.detail.discount" })}
                value={discountCell}
              />
              <SummaryRow
                label={intl.formatMessage({ id: "invoices.detail.tax" })}
                value={vatCell}
              />
              <div className="my-1 border-t border-[#E5E7EB]" />
              <SummaryRow
                label={intl.formatMessage({ id: "invoices.detail.total" })}
                value={total != null ? moneyCell(total) : EM_DASH}
              />
              {(paymentSchedule?.payment_schedule_mode === "1" || paymentSchedule?.is_deposit_required) && (
                <>
                  <SummaryRow
                    label={`${intl.formatMessage({
                      id: "quotes.detail.requiredDeposit",
                    })} ${paymentSchedule.payment_schedule_value_type === "1" ? (`(${paymentSchedule.payment_schedule_value}%)`):"" }`}
                    value={moneyCell(paymentSchedule?.monetary_value)}
                  />
                </>
              )}

            </div>
          </div>
        )}

        {hasPaymentInfo &&
          paymentSchedule &&
          paymentSchedule.payment_schedule_rows?.length > 0 && (
            <div className="border-t-[0.5px] border-[#3C3C434A] bg-white p-6">
              <div className="mb-4 flex items-center gap-2">
                <HiOutlineBanknotes className="h-5 w-5 text-[#4F46E5]" />
                <p className="text-sm font-medium text-[#111827]">
                  {intl.formatMessage({ id: "quotes.detail.paymentSummary" })}
                </p>
              </div>

              <div className="w-full overflow-hidden rounded-lg border border-[#E5E7EB]">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-[#F3F4F6]">
                      {paymentSchedule.payment_schedule_value_type === "1" && (
                        <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                          {intl.formatMessage({
                            id: "quotes.detail.paymentScheduleColPercent",
                          })}
                        </th>
                      )} 
                      <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                        {intl.formatMessage({
                          id: "quotes.detail.paymentScheduleColDescription",
                        })}
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                        {intl.formatMessage({
                          id: "quotes.detail.paymentScheduleColTotal",
                        })}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {
                        index: 1,
                        value: paymentSchedule.payment_schedule_value,
                        monetary_value: paymentSchedule.monetary_value,
                        description:
                          paymentSchedule.payment_schedule_description,
                        isDeposit: paymentSchedule.is_deposit_required,
                      },
                      ...(paymentSchedule?.payment_schedule_rows?.map(
                        (row, i) => ({
                          index: i + 2,
                          value: row.value,
                          monetary_value: row.monetary_value,
                          description: row.description,
                          isDeposit: false,
                        }),
                      ) ?? []),
                    ]?.map((row) => (
                      <tr key={row.index} className="border-t border-[#E5E7EB]">
                        {paymentSchedule.payment_schedule_value_type === "1" && (
                          <td className="px-4 py-3 text-sm tabular-nums text-[#374151]">
                            {row.value}%
                          </td>
                        )} 
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm text-[#374151]">
                              {row.description ??
                                intl.formatMessage(
                                  { id: "quotes.detail.paymentItem" },
                                  { number: row.index },
                                )}
                            </span>
                            {row.isDeposit && (
                              <span className="inline-flex text-xs font-medium text-[#4F46E5]">
                                {intl.formatMessage({
                                  id: "quotes.form.depositSchedule.requiredQuoteDeposit",
                                })}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right text-sm font-semibold tabular-nums text-[#111827]">
                          {formatMoney(intl, row.monetary_value)}
                          {currencySuffix}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
      </div>

      <QuoteClientViewModal
        variant="view"
        isOpen={clientViewOpen}
        onClose={() => setClientViewOpen(false)}
        visibility={resolvedClientView}
      />
    </div>
  );
}
