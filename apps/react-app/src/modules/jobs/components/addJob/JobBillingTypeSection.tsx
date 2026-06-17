import { useEffect, useMemo } from "react";
import { useIntl } from "react-intl";
import {
  Controller,
  useWatch,
  type UseFormGetValues,
  type UseFormSetValue,
} from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { RadioButtonComponent } from "@syncfusion/ej2-react-buttons";
import { FieldErrorMessage, SyncfusionSelect } from "@jadwalh-field/ui";
import type { Control, FieldErrors } from "react-hook-form";
import type { AddJobFormData, InvoiceFrequencyValue } from "./constants";
import { INVOICE_FREQUENCY_VALUES, readInvoiceFrequencySelectValue } from "./constants";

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
      "2": "jobs.form.invoiceFrequencyPerVisit",
      "3": "jobs.form.invoiceFrequencyNever",
      "4": "jobs.form.invoiceFrequencyOnCompletion",
    }[value],
  }),
) as ReadonlyArray<{
  value: InvoiceFrequencyValue;
  label: string;
}>;

export type { InvoiceFrequencyValue };

/** Fixed price hides per-visit invoicing (`frequency` value `"2"`). */
function getInvoiceFrequencyOptionsForBillingType(
  billingType: AddJobFormData["visit_billing_type"] | undefined,
): ReadonlyArray<{ value: InvoiceFrequencyValue; label: string }> {
  if (billingType === "2") {
    return INVOICE_FREQUENCY_OPTIONS.filter(
      (option) => option.value !== "2",
    );
  }
  return INVOICE_FREQUENCY_OPTIONS;
}

function resolveFrequencySelectValue(
  raw: unknown,
  options: ReadonlyArray<{ value: InvoiceFrequencyValue }>,
): InvoiceFrequencyValue | "" {
  const fromItem = readInvoiceFrequencySelectValue(raw);
  if (
    fromItem &&
    options.some((option) => option.value === fromItem)
  ) {
    return fromItem as InvoiceFrequencyValue;
  }

  const index = Number(raw);
  if (
    Number.isInteger(index) &&
    index >= 0 &&
    index < options.length
  ) {
    return options[index]!.value;
  }

  return "";
}

export interface JobBillingTypeSectionProps {
  containerWidth: string;
  control: Control<AddJobFormData>;
  errors: FieldErrors<AddJobFormData>;
  getValues: UseFormGetValues<AddJobFormData>;
  setValue: UseFormSetValue<AddJobFormData>;
}

/** Recurring jobs: standalone billing setup (visit-based vs fixed-price). */
export function JobBillingTypeSection({
  containerWidth,
  control,
  errors,
  getValues,
  setValue,
}: JobBillingTypeSectionProps) {
  const { formatMessage } = useIntl();
  const billingType = useWatch({ control, name: "visit_billing_type" });
  const invoiceFrequency = useWatch({ control, name: "frequency" });

  const invoiceFrequencyOptions = useMemo(
    () => getInvoiceFrequencyOptionsForBillingType(billingType),
    [billingType],
  );

  const invoiceFrequencyDataSource = useMemo(
    () =>
      invoiceFrequencyOptions.map((option) => ({
        value: option.value,
        text: formatMessage({ id: option.label }),
      })),
    [invoiceFrequencyOptions, formatMessage],
  );

  useEffect(() => {
    const allowed = invoiceFrequencyOptions.map((option) => option.value);
    const current = String(invoiceFrequency ?? "").trim();
    if (current && allowed.includes(current as InvoiceFrequencyValue)) {
      return;
    }
    setValue("frequency", allowed[0] ?? "3", {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [billingType, invoiceFrequency, invoiceFrequencyOptions, setValue]);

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
        name="frequency"
        control={control}
        rules={{
          validate: (value) => {
            if (getValues("visit_job_type") !== "2") return true;
            const selected = String(value ?? "").trim();
            if (!selected) {
              return formatMessage({
                id: "jobs.form.validation.invoiceFrequencyRequired",
              });
            }
            const allowed = getInvoiceFrequencyOptionsForBillingType(
              getValues("visit_billing_type"),
            ).map((option) => option.value);
            if (!allowed.includes(selected as InvoiceFrequencyValue)) {
              return formatMessage({
                id: "jobs.form.validation.invoiceFrequencyRequired",
              });
            }
            return true;
          },
        }}
        render={({ field }) => {
          const allowedValues = invoiceFrequencyOptions.map(
            (option) => option.value,
          );
          const displayValue = allowedValues.includes(
            String(field.value ?? "").trim() as InvoiceFrequencyValue,
          )
            ? String(field.value ?? "")
            : (allowedValues[0] ?? "3");

          const applyFrequencySelection = (rawValue: unknown) => {
            const nextValue = resolveFrequencySelectValue(
              rawValue,
              invoiceFrequencyOptions,
            );
            if (!nextValue || nextValue === String(field.value ?? "")) {
              return;
            }
            field.onChange(nextValue);
          };

          return (
          <div className="flex flex-col gap-4">
            <SyncfusionSelect
              id="job-invoice-frequency"
              key={`job-invoice-frequency-${billingType ?? "1"}`}
              value={displayValue}
              select={(e: {
                itemData?: { value?: unknown };
                value?: unknown;
              }) => {
                applyFrequencySelection(
                  e?.itemData?.value ?? e?.value,
                );
              }}
              change={(e: {
                itemData?: { value?: unknown };
                value?: unknown;
              }) => {
                applyFrequencySelection(
                  e?.itemData?.value ?? e?.value,
                );
              }}
              label={formatMessage({ id: "jobs.form.invoiceFrequency" })}
              placeholder={formatMessage({ id: "jobs.form.invoiceFrequency.placeholder" })}
              dataSource={invoiceFrequencyDataSource}
              fields={{ value: "value", text: "text" }}
              error={Boolean(errors.frequency)}
            />
          </div>
          );
        }}
      />
      <ErrorMessage
        errors={errors}
        name="frequency"
        render={({ message }) => (
          <FieldErrorMessage message={message} className="mt-0" />
        )}
      />
      </div>
    </div>
  );
}
