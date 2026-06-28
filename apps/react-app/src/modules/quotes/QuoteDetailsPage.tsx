import { useIntl } from "react-intl";
import { useNavigate, useParams } from "react-router-dom";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { useViewQuoteById } from "@/services/quote-service";
import { QuoteCustomFieldsCard } from "./components/QuoteCustomFieldsCard";

export function QuoteDetailsPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const { quoteId } = useParams<{ quoteId: string }>();
  const numericId =
    quoteId != null && quoteId !== "" ? Number(quoteId) : NaN;
  const viewQuoteId =
    Number.isFinite(numericId) && numericId > 0 ? numericId : undefined;

  const {
    data: quote,
    isLoading,
    isError,
  } = useViewQuoteById(viewQuoteId);

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[18px] font-semibold text-foreground">
          {intl.formatMessage(
            { id: "quotes.detail.pageTitle" },
            {
              id:
                quote?.quoteTitle?.trim() ||
                (Number.isFinite(numericId) ? `#${numericId}` : "—"),
            },
          )}
        </h1>
        <SyncfusionButton variant="secondary" onClick={() => navigate("/quotes")}>
          {intl.formatMessage({ id: "quotes.backToList" })}
        </SyncfusionButton>
      </div>

      {isLoading ? (
        <p className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "loading" })}
        </p>
      ) : isError || quote == null ? (
        <p className="text-sm text-[#6B7280]">
          {intl.formatMessage({ id: "quotes.detail.loadError" })}
        </p>
      ) : (
        <div className="mx-auto w-full max-w-[960px]">
          <QuoteCustomFieldsCard quote={quote} />
        </div>
      )}
    </div>
  );
}
