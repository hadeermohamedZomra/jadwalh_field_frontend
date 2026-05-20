import { useIntl } from "react-intl";
import type { InvoiceListItem } from "../types";
import { hasInvoiceContractDisclaimerContent } from "../invoice-contract-disclaimer";

export function InvoiceContractDisclaimerCard({
  invoice,
}: {
  invoice: InvoiceListItem;
}) {
  const intl = useIntl();

  const clientMessage = invoice.clientMessage?.trim() ?? "";
  const disclaimer = invoice.contractDisclaimerText?.trim() ?? "";

  if (!hasInvoiceContractDisclaimerContent(invoice)) {
    return null;
  }

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#3C3C434A] bg-white shadow-sm">
      <div className="border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-2.5">
        <h3 className="text-sm font-semibold text-[#111827]">
          {intl.formatMessage({ id: "invoices.detail.contractDisclaimer" })}
        </h3>
      </div>
      <div className="space-y-4 px-4 py-4">
        {clientMessage ? (
          <div>
            <p className="mb-1 text-xs font-medium text-[#6B7280]">
              {intl.formatMessage({ id: "invoices.detail.clientMessage" })}
            </p>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#374151]">
              {clientMessage}
            </p>
          </div>
        ) : null}
        {disclaimer ? (
          <div>
            {clientMessage ? (
              <p className="mb-1 text-xs font-medium text-[#6B7280]">
                {intl.formatMessage({ id: "invoices.detail.contractDisclaimer" })}
              </p>
            ) : null}
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#374151]">
              {disclaimer}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
