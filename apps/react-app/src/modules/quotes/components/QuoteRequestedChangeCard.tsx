import { useIntl } from "react-intl";
import { QUOTE_RECORD_STATUS_KEY } from "../quote-status";
import type { QuoteListItem } from "../types";

export function QuoteRequestedChangeCard({ quote }: { quote: QuoteListItem }) {
  const intl = useIntl();

  if (quote.statusKey !== QUOTE_RECORD_STATUS_KEY.ChangesRequested) {
    return null;
  }

  const requestDate = quote.requestChangeAt?.trim();
  const requestDetails = quote.requestDetails?.trim();

  if (!requestDate && !requestDetails) {
    return null;
  }

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#3C3C434A] bg-white shadow-sm">
      <div className="flex min-h-[46px] items-center justify-between gap-3 border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-2.5">
        <h3 className="m-0 text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "quotes.detail.requestedChange" })}
        </h3>
        {requestDate ? (
          <span className="shrink-0 text-xs text-[#6B7280]">{requestDate}</span>
        ) : null}
      </div>
      {requestDetails ? (
        <div className="px-4 py-3">
          <p className="m-0 text-sm leading-relaxed text-[#374151] whitespace-pre-wrap break-words">
            {requestDetails}
          </p>
        </div>
      ) : null}
    </div>
  );
}
