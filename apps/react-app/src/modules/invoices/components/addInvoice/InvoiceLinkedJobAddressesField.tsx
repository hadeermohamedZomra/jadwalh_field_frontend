import { useMemo } from "react";
import { useIntl } from "react-intl";
import type { Control } from "react-hook-form";
import { Controller } from "react-hook-form";
import type { SearchableSelectOption } from "@jadwalh-field/ui";
import type { AddInvoiceFormData } from "./constants";
import type { SelectedInvoiceJobLink } from "@/modules/invoices/types/invoice-selectable-job";
import { formatLinkedJobAddressDisplay } from "@/modules/invoices/utils/invoiceJobSelection";

export {
  collectLinkedJobAddressLines,
  formatLinkedJobAddressDisplay,
  resolveJobAddressLine,
} from "@/modules/invoices/utils/invoiceJobSelection";

export interface InvoiceLinkedJobAddressesFieldProps {
  jobs: SelectedInvoiceJobLink[];
  propertyOptions: SearchableSelectOption[];
  control: Control<AddInvoiceFormData>;
}

/** Read-only property lines derived from linked jobs (replaces property select). */
export function InvoiceLinkedJobAddressesField({
  jobs,
  propertyOptions,
  control,
}: InvoiceLinkedJobAddressesFieldProps) {
  const intl = useIntl();

  const addressDisplay = useMemo(
    () => formatLinkedJobAddressDisplay(jobs, propertyOptions),
    [jobs, propertyOptions],
  );

  if (jobs.length === 0) return null;

  return (
    <div className="flex w-full flex-col gap-1">
      <label
        htmlFor="invoice-linked-job-addresses"
        className="text-sm font-medium text-[#374151]"
      >
        {intl.formatMessage({ id: "invoices.form.propertyLabel" })}
      </label>
      <Controller
        name="address_id"
        control={control}
        rules={{
          required: intl.formatMessage({
            id: "invoices.form.validation.propertyRequired",
          }),
        }}
        render={({ field }) => (
          <input type="hidden" {...field} value={field.value ?? ""} />
        )}
      />
      <div
        id="invoice-linked-job-addresses"
        className="flex w-full flex-col gap-1 text-sm text-[#111827]"
        aria-readonly
      >
        {addressDisplay ? (
          <p className="leading-5">{addressDisplay}</p>
        ) : (
          <p className="text-[#6B7280]">
            {intl.formatMessage({ id: "invoices.form.linkedJobAddressesEmpty" })}
          </p>
        )}
      </div>
    </div>
  );
}
