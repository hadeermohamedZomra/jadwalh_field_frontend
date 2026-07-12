import { useIntl } from "react-intl";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  FieldErrorMessage,
  SearchableSelect,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import { StarRating } from "@/components/shared/StarRating";
import type { AddQuoteFormData } from "./constants";
import { QUOTE_NAME_MAX_LENGTH } from "./constants";

export interface QuoteDetailsSectionProps {
  containerWidth: string;
  control: Control<AddQuoteFormData>;
  errors: FieldErrors<AddQuoteFormData>;
  salespersonOptions: { value: string; text: string }[];
}

export function QuoteDetailsSection({
  containerWidth,
  control,
  errors,
  salespersonOptions,
}: QuoteDetailsSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`${containerWidth} rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex items-center rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "quotes.form.quoteDetails" })}
        </h2>
      </div>
      <div className="flex flex-col gap-5 px-4 py-4 md:px-6">
        <div>
          <Controller
            name="name"
            control={control}
            rules={{
              maxLength: {
                value: QUOTE_NAME_MAX_LENGTH,
                message: formatMessage({
                  id: "quotes.form.validation.nameMaxLength",
                }),
              },
              pattern: {
                value:
                  /^[\w\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF-]*$/,
                message: formatMessage({
                  id: "addRequest.validation.titleNoSpecialChars",
                }),
              },
            }}
            render={({ field }) => (
              <SyncfusionInput
                id="quote-name"
                label={formatMessage({ id: "quotes.form.name" })}
                placeholder={formatMessage({ id: "quotes.form.namePlaceholder" })}
                value={field.value ?? ""}
                maxLength={QUOTE_NAME_MAX_LENGTH}
                change={(e: { value?: string }) =>
                  field.onChange(e?.value ?? "")
                }
                error={!!errors.name}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="name"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>

        <div className="flex flex-col gap-5 md:flex-row md:flex-wrap md:items-start md:gap-4">
          <div className="w-full md:w-[200px] md:shrink-0">
            <Controller
              name="quote_number"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  id="quote-number"
                  label={formatMessage({ id: "quotes.form.quoteNumber" })}
                  placeholder="#"
                  value={field.value ?? ""}
                  change={(e: { value?: string }) =>
                    field.onChange(e?.value ?? "")
                  }
                  error={!!errors.quote_number}
                />
              )}
            />
            <div className="mt-1 min-h-5" aria-live="polite">
              <ErrorMessage
                errors={errors}
                name="quote_number"
                render={({ message }) => (
                  <FieldErrorMessage message={message} />
                )}
              />
            </div>
          </div>

          <div className="w-full min-w-0 md:flex-1 md:min-w-[200px]">
            <Controller
              name="user_id"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  id="quote-salesperson"
                  label={formatMessage({ id: "quotes.form.salesperson" })}
                  placeholder={formatMessage({
                    id: "quotes.form.selectSalesperson",
                  })}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  options={salespersonOptions}
                  searchPlaceholder={formatMessage({
                    id: "addRequest.searchPlaceholder",
                  })}
                  getSelectedText={(value) =>
                    salespersonOptions.find((o) => o.value === value)?.text
                  }
                />
              )}
            />
            <div className="mt-1 min-h-5" aria-live="polite">
              <ErrorMessage
                errors={errors}
                name="user_id"
                render={({ message }) => (
                  <FieldErrorMessage message={message} />
                )}
              />
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 md:w-auto md:shrink-0 md:pb-6">
            <span className="text-sm text-[#374151]">
              {formatMessage({ id: "quotes.form.rateOpportunity" })}
            </span>
            <Controller
              name="opportunity_rating"
              control={control}
              render={({ field }) => (
                <StarRating
                  id="quote-opportunity-rating"
                  value={field.value ?? 0}
                  onChange={field.onChange}
                  clearable
                />
              )}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
