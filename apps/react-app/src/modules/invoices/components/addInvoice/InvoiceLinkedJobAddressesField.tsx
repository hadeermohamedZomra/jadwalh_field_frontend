import { useMemo } from "react";
import { useIntl } from "react-intl";
import type { Control } from "react-hook-form";
import { Controller } from "react-hook-form";
import type { SearchableSelectOption } from "@jadwalh-field/ui";
import type { AddInvoiceFormData } from "./constants";
import type { SelectedInvoiceJobLink } from "@/modules/invoices/types/invoice-selectable-job";

export interface InvoiceLinkedJobAddressesFieldProps {
  jobs: SelectedInvoiceJobLink[];
  propertyOptions: SearchableSelectOption[];
  control: Control<AddInvoiceFormData>;
}

function resolveJobAddressLine(
  job: SelectedInvoiceJobLink,
  propertyOptions: SearchableSelectOption[],
): string {
  const line = job.addressLine?.trim();
  if (line) return line;
  if (job.addressId != null) {
    const option = propertyOptions.find(
      (o) => o.value === String(job.addressId),
    );
    return option?.text?.trim() || option?.description?.trim() || "";
  }
  return "";
}

/** Read-only property lines derived from linked jobs (replaces property select). */
export function InvoiceLinkedJobAddressesField({
  jobs,
  propertyOptions,
  control,
}: InvoiceLinkedJobAddressesFieldProps) {
  const intl = useIntl();

  const addresses = useMemo(() => {
    const seen = new Set<string>();
    return jobs
      .map((job) => {
        const address = resolveJobAddressLine(job, propertyOptions);
        const dedupeKey =
          address ||
          (job.addressId != null ? `id:${job.addressId}` : `job:${job.id}`);
        if (!address || seen.has(dedupeKey)) return null;
        seen.add(dedupeKey);
        return {
          key: `${job.id}-${job.visitId ?? "job"}`,
          address,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row != null);
  }, [jobs, propertyOptions]);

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
        {addresses.length > 0 ? (
          addresses.map((row) => (
            <p key={row.key} className="leading-5">
              {row.address}
            </p>
          ))
        ) : (
          <p className="text-[#6B7280]">
            {intl.formatMessage({ id: "invoices.form.linkedJobAddressesEmpty" })}
          </p>
        )}
      </div>
    </div>
  );
}
