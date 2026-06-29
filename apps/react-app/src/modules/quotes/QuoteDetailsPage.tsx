import { useIntl } from "react-intl";
import { useNavigate, useParams } from "react-router-dom";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { useViewQuoteById } from "@/services/quote-service";
import { QuoteCustomFieldsCard } from "./components/QuoteCustomFieldsCard";

export function QuoteDetailsPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const { quoteId } = useParams<{ quoteId: string }>();
  const numericId = quoteId != null && quoteId !== "" ? Number(quoteId) : NaN;
  const viewQuoteId =
    Number.isFinite(numericId) && numericId > 0 ? numericId : undefined;

  // const {
  //   data: quote,
  //   isLoading,
  //   isError,
  // } = useViewQuoteById(viewQuoteId);

  return <div className="flex flex-col gap-4 p-6">quote details page</div>;
}
