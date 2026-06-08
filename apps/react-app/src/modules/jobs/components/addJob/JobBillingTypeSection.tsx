import { useIntl } from "react-intl";
import { Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";
import { FieldErrorMessage } from "@jadwalh-field/ui";
import type { Control, FieldErrors } from "react-hook-form";
import type { AddJobFormData } from "./constants";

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

export interface JobBillingTypeSectionProps {
  control: Control<AddJobFormData>;
  errors: FieldErrors<AddJobFormData>;
}

/** Recurring jobs: billing setup (visit-based vs fixed-price). */
export function JobBillingTypeSection({
  control,
  errors,
}: JobBillingTypeSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div>
      <h3 className="mb-4 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
        {formatMessage({ id: "jobs.form.billingSetup" })}
      </h3>
      <div className="flex flex-col gap-3">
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
                      checked={field.value === option.value}
                      change={() => field.onChange(option.value)}
                    />
                  </div>
                  <div className="flex min-w-0 flex-col">
                    <span className="text-sm font-medium text-[#111827]">
                      {formatMessage({ id: option.labelKey })}
                    </span>
                    {/* <span className="mt-0.5 text-xs text-[#6B7280]">
                      {formatMessage({ id: option.descriptionKey })}
                    </span> */}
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
    </div>
  );
}
