import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";
import { FieldErrorMessage, SyncfusionSelect } from "@jadwalh-field/ui";
import type { Control, FieldErrors } from "react-hook-form";
import type { AddJobFormData, InvoiceFrequencyValue } from "./constants";
import { INVOICE_FREQUENCY_VALUES } from "./constants";

const BILLING_TYPE_OPTIONS = [
  {
    value: "1" as const,
    labelKey: "jobs.form.billingTypeVisitBased",
    descriptionKey: "jobs.form.billingTypeVisitBasedDescription",
  },
  {
    value: "2" as const,
    labelKey: "jobs.form.billingTypeFixedPrice",
    descriptionKey: "jobs.form.billingTypeFixedPriceDescription",
  },
];

export const INVOICE_FREQUENCY_OPTIONS = INVOICE_FREQUENCY_VALUES.map(
  (value) => ({
    value,
    label: {
      PERIODIC: "jobs.form.invoiceFrequencyPeriodic",
      PER_VISIT: "jobs.form.invoiceFrequencyPerVisit",
      NEVER: "jobs.form.invoiceFrequencyNever",
      ON_COMPLETION: "jobs.form.invoiceFrequencyOnCompletion",
    }[value],
  }),
) as ReadonlyArray<{
  value: InvoiceFrequencyValue;
  label: string;
}>;

export type { InvoiceFrequencyValue };

export interface JobBillingTypeSectionProps {
  containerWidth: string;
  control: Control<AddJobFormData>;
  errors: FieldErrors<AddJobFormData>;
}

/** Recurring jobs: standalone billing setup (visit-based vs fixed-price). */
export function JobBillingTypeSection({
  containerWidth,
  control,
  errors,
}: JobBillingTypeSectionProps) {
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
        <p className="text-sm font-medium text-[#374151]">
          {formatMessage({ id: "jobs.form.billingType" })}
        </p>
        <Controller
          name="visit_billing_type"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-4">
              {BILLING_TYPE_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-start gap-3"
                >
                  <div className="add-member-radio mt-0.5">
                    <RadioButtonComponent
                      name="visit_billing_type"
                      value={option.value}
                      checked={String(field.value ?? "") === option.value}
                      change={() => field.onChange(option.value)}
                    />
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium text-[#111827]">
                      {formatMessage({ id: option.labelKey })}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          )}
        />
        <ErrorMessage
          errors={errors}
          name="visit_billing_type"
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-0" />
          )}
        />
      </div>
      <div className="flex flex-col gap-3 p-6 pt-0">

      <Controller
        name="invoice_frequency"
        control={control}
        render={({ field }) => (
          <div className="flex flex-col gap-4">
            <SyncfusionSelect
              value={String(field.value ?? "")}
              change={(e: { value?: string }) =>
                field.onChange((e as { value?: string })?.value ?? "")
              }
              label={formatMessage({ id: "jobs.form.invoiceFrequency" })}
              placeholder={formatMessage({ id: "jobs.form.invoiceFrequency.placeholder" })}
              dataSource={INVOICE_FREQUENCY_OPTIONS.map((option) => ({
                value: option.value,
                text: formatMessage({ id: option.label }),
              }))}
              fields={{ value: "value", text: "text" }}
            />
          </div>
        )}
      />
      <ErrorMessage
        errors={errors}
        name="invoice_frequency"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-0" />
        )}
      />
      </div>
    </div>
  );
}
