import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { ListPagePrimaryActionButton, SyncfusionButton } from "@jadwalh-field/ui";

/** Placeholder for the new-quote flow (templates + blank quote). */
export function AddQuoteForm() {
  const intl = useIntl();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[18px] font-semibold text-foreground">
          {intl.formatMessage({ id: "quotes.form.pageTitle" })}
        </h1>
        <SyncfusionButton variant="secondary" onClick={() => navigate("/quotes")}>
          {intl.formatMessage({ id: "quotes.backToList" })}
        </SyncfusionButton>
      </div>
      <p className="text-sm text-[#6B7280]">
        {intl.formatMessage({ id: "quotes.form.placeholder" })}
      </p>
      <ListPagePrimaryActionButton
        onClick={() => navigate("/quotes/templates")}
        label={intl.formatMessage({ id: "quotes.templates" })}
        showIcon={false}
      />
    </div>
  );
}
