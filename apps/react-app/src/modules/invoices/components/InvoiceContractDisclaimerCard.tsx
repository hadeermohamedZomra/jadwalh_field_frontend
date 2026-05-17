import { useIntl } from "react-intl";
import type { InvoiceListItem } from "../types";

const EM_DASH = "—";

function displayText(value: string | undefined): string {
  const t = value?.trim();
  return t ? t : EM_DASH;
}

export function InvoiceContractDisclaimerCard({
  invoice,
}: {
  invoice: InvoiceListItem;
}) {
  const intl = useIntl();

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#3C3C434A] bg-white shadow-sm">
      <div className="border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-2.5">
        <h3 className="text-sm font-semibold text-[#111827]">
          {intl.formatMessage({ id: "invoices.detail.contractDisclaimer" })}
        </h3>
      </div>
      <div className="space-y-4 px-4 py-4">
        <div>
          <p className="mb-1 text-xs font-medium text-[#6B7280]">
            {intl.formatMessage({ id: "invoices.detail.clientMessage" })}
          </p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#374151]">
            {displayText(invoice.clientMessage)}
          </p>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-[#6B7280]">
            {intl.formatMessage({ id: "invoices.detail.contractDisclaimer" })}
          </p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#374151]">
            {displayText(invoice.contractDisclaimerText)}
          </p>
        </div>
      </div>
    </div>
  );
}
