import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import type { InvoiceListItem } from "../types";
import { DEFAULT_CLIENT_VIEW_VISIBILITY } from "../clientHubVisibility";
import { InvoiceClientViewModal } from "./InvoiceClientViewModal";
import { HiOutlineEye } from "react-icons/hi";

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

/** Summary label (left) + bold value (right), matching invoice reference. */
function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex w-full items-baseline justify-between gap-8">
      <span className="min-w-0 shrink text-[16px] font-normal leading-snug text-[#374151]">
        {label}
      </span>
      <span className="shrink-0 text-end text-[16px] font-semibold tabular-nums tracking-tight text-[#111827]">
        {value}
      </span>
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

  const clientHubVisibility = useMemo(
    () => invoice.clientHubVisibility ?? DEFAULT_CLIENT_VIEW_VISIBILITY,
    [invoice.clientHubVisibility],
  );

  const currencySuffix = ` ${intl.formatMessage({ id: "jobs.currencySar" })}`;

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

  const totalRowAmount = invoice.totalAmount;

  const deposits = invoice.depositsAmount;

  const invoiceBalance =
    invoice.invoiceBalanceAmount != null &&
    Number.isFinite(invoice.invoiceBalanceAmount)
      ? invoice.invoiceBalanceAmount
      : invoice.balanceAmount ?? invoice.totalAmount;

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
    <>
      <div className="w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
        {/* Section header */}
        <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 py-3.5 sm:px-5">
          <h3 className="m-0 text-[15px] font-semibold leading-tight tracking-tight text-[#0F172A]">
            {intl.formatMessage({ id: "invoices.detail.products" })}
          </h3>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setClientViewOpen(true)}
              className="m-0 cursor-pointer border-none bg-transparent p-0 flex items-center gap-2 text-sm font-medium text-[#4F46E5] underline decoration-[#4F46E5] underline-offset-[3px] hover:opacity-90"
            >
              <HiOutlineEye className="h-4 w-4 shrink-0" />
              {intl.formatMessage({ id: "invoices.detail.clientView" })}
            </button>
          </div>
        </div>

        {/* Line items: light panel + individual white bordered cards (reference layout) */}
        <div className="bg-[#F3F4F6] p-3">
          {lines.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-white px-4 py-12 text-center">
              <p className="m-0 text-sm text-[#6B7280]">
                {intl.formatMessage({ id: "invoices.detail.noLineItems" })}
              </p>
            </div>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {lines.map((line, idx) => (
                <li key={`${line.title}-${idx}`}>
                  <div className="rounded-lg border border-[#E5E7EB] bg-white p-3">
                    <p className="m-0 text-sm font-semibold leading-snug text-[#111827]">
                      {line.title}
                    </p>
                    {line.description?.trim() ? (
                      <p className="mt-2 max-w-none whitespace-pre-wrap text-xs leading-relaxed text-[#374151]">
                        {line.description.trim()}
                      </p>
                    ) : null}
                    {line.serviceDate?.trim() ? (
                      <p className="mt-2 text-xs text-[#6B7280]">
                        {intl.formatMessage(
                          { id: "invoices.detail.serviceDate" },
                          { date: line.serviceDate.trim() },
                        )}
                      </p>
                    ) : null}
                    <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-1 text-xs tabular-nums text-[#4B5563]">
                      <span className="font-normal text-[16px] text-[#374151]">
                        {intl.formatNumber(line.quantity, {
                          maximumFractionDigits: 0,
                        })}
                      </span>
                      <span className="font-normal text-[16px] text-[#374151]">
                        ×
                      </span>
                      <span className="font-normal text-[16px] text-[#374151]">
                        {formatMoney(intl, line.unitPrice)}
                        {Number.isFinite(line.unitPrice) ? currencySuffix : ""}
                      </span>
                      <span className="font-normal text-[16px] text-[#374151]">
                        =
                      </span>
                      <span className="text-[16px] font-semibold leading-none text-[#111827]">
                        {formatMoney(intl, line.lineTotal)}
                        {Number.isFinite(line.lineTotal) ? currencySuffix : ""}
                      </span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Financial summary — white block, divider above, breathable spacing */}
        <div className="border-t border-[#E5E7EB] bg-white p-6">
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
            <SummaryRow
              label={intl.formatMessage({ id: "invoices.detail.deposits" })}
              value={
                deposits != null && Number.isFinite(deposits)
                  ? moneyCell(deposits)
                  : EM_DASH
              }
            />
            <div className="rounded-md bg-[#F3F4F6] px-4 py-3">
              <SummaryRow
                label={intl.formatMessage({
                  id: "invoices.detail.invoiceBalance",
                })}
                value={
                  invoiceBalance != null ? moneyCell(invoiceBalance) : EM_DASH
                }
              />
            </div>
          </div>
        </div>
      </div>

      <InvoiceClientViewModal
        variant="view"
        isOpen={clientViewOpen}
        onClose={() => setClientViewOpen(false)}
        visibility={clientHubVisibility}
      />
    </>
  );
}
