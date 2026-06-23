import { useMemo, useState, type ReactNode } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { HiOutlineEye } from "react-icons/hi2";
import type { InvoiceListItem } from "../types";
import { getProfileData } from "@/store/profile.slice";
import { getProfileCurrencyCode } from "@/utils/profile-currency";
import {
  DEFAULT_CLIENT_VIEW_VISIBILITY,
  type ClientViewVisibility,
} from "../clientHubVisibility";
import { InvoiceClientViewModal } from "./InvoiceClientViewModal";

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
  label: ReactNode;
  value: string;
  valueClassName?: string;
  labelClassName?: string;
}) {
  return (
    <div className="flex w-full items-baseline justify-between gap-8">
      <span className={`min-w-0 shrink ${labelClassName}`}>
        {label}
      </span>
      <span className={`shrink-0 text-end ${valueClassName}`}>{value}</span>
    </div>
  );
}

export function InvoiceProductServiceCard({
  invoice,
}: {
  invoice: InvoiceListItem;
}) {
  const intl = useIntl();
  const [clientViewOpen, setClientViewOpen] = useState(false);
  const profileData = useSelector(getProfileData);
  const currency = getProfileCurrencyCode(profileData?.currency ?? "", intl.locale);
  const currencySuffix = currency ? ` ${currency}` : "";

  const clientView: ClientViewVisibility = useMemo(
    () => invoice.clientHubVisibility ?? DEFAULT_CLIENT_VIEW_VISIBILITY,
    [invoice.clientHubVisibility],
  );

  const lineSum = useMemo(() => {
    const lines = invoice.lineItems ?? [];
    if (!lines.length) return null;
    const sum = lines.reduce(
      (acc, row) => acc + (Number(row.lineTotal) || 0),
      0,
    );
    return Number.isFinite(sum) ? sum : null;
  }, [invoice.lineItems]);

  const subtotal =
    invoice.subtotalAmount != null && Number.isFinite(invoice.subtotalAmount)
      ? invoice.subtotalAmount
      : (lineSum ?? invoice.totalAmount);

  const discount =
    invoice.discountAmount != null && Number.isFinite(invoice.discountAmount)
      ? invoice.discountAmount
      : null;

  const vat =
    invoice.vatAmount != null && Number.isFinite(invoice.vatAmount)
      ? invoice.vatAmount
      : null;

  const totalRowAmount =
    invoice.invoiceTotalRowAmount != null &&
    Number.isFinite(invoice.invoiceTotalRowAmount)
      ? invoice.invoiceTotalRowAmount
      : invoice.totalAmount;

  const invoiceBalance =
    invoice.invoiceBalanceAmount != null &&
    Number.isFinite(invoice.invoiceBalanceAmount)
      ? invoice.invoiceBalanceAmount
      : invoice.balanceAmount ?? invoice.totalAmount;

  const accountBalance =
    invoice.accountBalanceAmount != null &&
    Number.isFinite(invoice.accountBalanceAmount)
      ? invoice.accountBalanceAmount
      : 0;

  const lines = invoice.lineItems ?? [];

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


  return (
    <div className="w-full overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
      <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-3 border-b-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3 md:px-6">
        <h3 className="m-0 text-sm font-medium leading-7 text-[#111827]">
          {intl.formatMessage({ id: "invoices.detail.productService" })}
        </h3>
        <button
          type="button"
          onClick={() => setClientViewOpen(true)}
          className="m-0 flex cursor-pointer items-center gap-1 border-none bg-transparent p-0 text-sm font-medium text-[#4F46E5] underline decoration-[#4F46E5] underline-offset-[3px] hover:opacity-90"
        >
          <HiOutlineEye className="size-4 text-[#4F46E5]" />
          {intl.formatMessage({ id: "invoices.form.shownForClient" })}
        </button>
      </div>

      <div className="flex flex-col">
        {lines.length === 0 ? (
          <div className="px-4 py-12 text-center md:px-6">
            <p className="m-0 text-sm text-[#6B7280]">
              {intl.formatMessage({ id: "invoices.detail.noLineItems" })}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 p-3 bg-[#F9FAFB]">
            {lines.map((line, idx) => (
              <div
                key={`${line.title}-${idx}`}
                className="rounded-lg border border-[#E5E7EB] bg-white p-4"
              >
                <p className="m-0 text-sm font-medium leading-[20px] text-[#111827]">
                  {line.title}
                </p>
                {line.description?.trim() ? (
                  <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-xs leading-relaxed text-[#374151]">
                    {line.description.trim()}
                  </p>
                ) : null}
                {line.serviceDate?.trim() ? (
                  <p className="mt-2 text-xs text-[#374151]">
                    {intl.formatMessage(
                      { id: "invoices.detail.serviceDate" },
                      { date: line.serviceDate.trim() },
                    )}
                  </p>
                ) : null}
                <p
                  className="mt-3 text-base tabular-nums text-[#374151]"
                  dir="ltr"
                >
                  <span className="inline-flex flex-wrap items-baseline gap-x-1">
                    <span className="text-[16px] font-normal text-[#374151]">
                      {intl.formatNumber(line.quantity, {
                        maximumFractionDigits: 0,
                      })}
                    </span>
                    <span className="text-[16px] font-normal text-[#374151]" aria-hidden>
                      x
                    </span>
                    <span className="text-[16px] font-normal text-[#374151]">
                      {formatMoney(intl, line.unitPrice)}
                      {Number.isFinite(line.unitPrice) ? currencySuffix : ""}
                    </span>
                    <span className="text-[16px] font-normal text-[#374151]" aria-hidden>
                      =
                    </span>
                    <span className="text-[16px] font-semibold text-[#111827]">
                      {formatMoney(intl, line.lineTotal)}
                      {Number.isFinite(line.lineTotal) ? currencySuffix : ""}
                    </span>
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}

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
              value={
                totalRowAmount != null ? moneyCell(totalRowAmount) : EM_DASH
              }
            />
            {/* <div className="flex w-full items-baseline justify-between gap-8">
              <div className="flex min-w-0 flex-wrap items-baseline gap-2">
                <span className="text-[16px] font-medium text-[#2563EB] underline decoration-[#2563EB] underline-offset-2">
                  {intl.formatMessage({ id: "invoices.detail.confirmPayment" })}
                </span>
                {confirmPaymentDateLabel ? (
                  <span className="text-[16px] font-normal text-[#374151]">
                    {confirmPaymentDateLabel}
                  </span>
                ) : null}
              </div>
              <span className="shrink-0 text-end text-[16px] font-semibold tabular-nums tracking-tight text-[#111827]">
                {moneyCell(paymentConfirmAmount)}
              </span>
            </div> */}
            <SummaryRow
              label={intl.formatMessage({
                id: "invoices.detail.invoiceBalance",
              })}
              value={
                invoiceBalance != null ? moneyCell(invoiceBalance) : EM_DASH
              }
              labelClassName="text-[14px] font-medium text-[#374151]"
              valueClassName="text-[14px] font-medium tabular-nums tracking-tight text-[#111827]"
            />
            {/* <SummaryRow
              label={intl.formatMessage({
                id: "invoices.detail.accountBalance",
              })}
              labelClassName="text-[14px] font-medium text-[#374151]"
              value={moneyCell(accountBalance)}
              valueClassName="text-[14px] font-medium tabular-nums tracking-tight text-[#111827]"
            /> */}
          </div>
        </div>
      </div>

      <InvoiceClientViewModal
        variant="view"
        isOpen={clientViewOpen}
        onClose={() => setClientViewOpen(false)}
        visibility={clientView}
      />
    </div>
  );
}
