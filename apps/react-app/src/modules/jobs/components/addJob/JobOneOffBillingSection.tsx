import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { SyncfusionCheckbox } from "@jadwalh-field/ui";
import type { Control } from "react-hook-form";
import type { AddJobFormData } from "./constants";

export interface JobOneOffBillingSectionProps {
  containerWidth: string;
  control: Control<AddJobFormData>;
}

/** One-off jobs: billing setup with invoice reminder checkbox. */
export function JobOneOffBillingSection({
  containerWidth,
  control,
}: JobOneOffBillingSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`${containerWidth} rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex items-center gap-4 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "jobs.form.billingSetup" })}
        </h2>
      </div>
      <div className="flex flex-col gap-3 p-6">
        <Controller
          name="remind_to_invoice_on_close"
          control={control}
          render={({ field }) => (
            <SyncfusionCheckbox
              id="job-remind-to-invoice-on-close"
              checked={field.value}
              change={(checked) => field.onChange(checked)}
              label={formatMessage({ id: "jobs.form.remindToInvoiceOnClose" })}
            />
          )}
        />
      </div>
    </div>
  );
}
