import { useIntl } from "react-intl";
import { useNavigate, useParams } from "react-router-dom";
import { SyncfusionButton } from "@jadwalh-field/ui";

export function QuoteDetailsPage() {
  const intl = useIntl();
  const navigate = useNavigate();
  const { quoteId } = useParams<{ quoteId: string }>();

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[18px] font-semibold text-foreground">
          {intl.formatMessage(
            { id: "quotes.detail.pageTitle" },
            { id: quoteId ?? "—" },
          )}
        </h1>
        <SyncfusionButton variant="secondary" onClick={() => navigate("/quotes")}>
          {intl.formatMessage({ id: "quotes.backToList" })}
        </SyncfusionButton>
      </div>
      <p className="text-sm text-[#6B7280]">
        {intl.formatMessage({ id: "quotes.detail.placeholder" })}
      </p>
    </div>
  );
}
