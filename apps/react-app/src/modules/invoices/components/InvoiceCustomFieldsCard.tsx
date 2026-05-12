import { useIntl } from "react-intl";
import { ViewCustomFields } from "@/modules/customFields/ViewCustomFields";
import type { InvoiceListItem } from "../types";

export function InvoiceCustomFieldsCard({ invoice }: { invoice: InvoiceListItem }) {
  const intl = useIntl();
  const fields = invoice.customFields ?? [];

  if (fields.length > 0) {
    return (
      <ViewCustomFields
        fields={fields}
        sectionTitleId="invoices.form.customFields.sectionTitle"
      />
    );
  }

  return (
    <div className="w-full rounded-lg border-[0.5px] border-[#3C3C434A] bg-[#F9FAFB]">
      <div className="min-h-[48px] rounded-t-lg border-b border-[#3C3C434A] px-4 py-3">
        <h3 className="m-0 text-sm font-semibold text-[#111827]">
          {intl.formatMessage({ id: "invoices.form.customFields.sectionTitle" })}
        </h3>
      </div>
      <p className="m-0 px-4 py-6 text-center text-sm text-[#6B7280]">
        {intl.formatMessage({ id: "invoices.detail.noCustomFields" })}
      </p>
    </div>
  );
}
