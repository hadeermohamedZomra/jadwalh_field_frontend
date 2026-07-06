import { useIntl } from "react-intl";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  FieldErrorMessage,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import type { AddTemplateFormData } from "./constants";
import {
  TEMPLATE_NAME_MAX_LENGTH,
  TEMPLATE_QUOTE_TITLE_MAX_LENGTH,
} from "./constants";

export interface TemplateDetailsSectionProps {
  containerWidth: string;
  control: Control<AddTemplateFormData>;
  errors: FieldErrors<AddTemplateFormData>;
}

export function TemplateDetailsSection({
  containerWidth,
  control,
  errors,
}: TemplateDetailsSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`${containerWidth} rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex items-center rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "quotes.templates.templateDetails" })}
        </h2>
      </div>
      <div className="flex flex-col gap-5 px-4 py-4 md:flex-row md:px-6">
        <div className="w-full md:flex-1">
          <Controller
            name="name"
            control={control}
            rules={{
              maxLength: {
                value: TEMPLATE_NAME_MAX_LENGTH,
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
                id="template-name"
                label={formatMessage({ id: "quotes.templates.templateName" })}
                placeholder={formatMessage({
                  id: "quotes.templates.templateNamePlaceholder",
                })}
                value={field.value ?? ""}
                maxLength={TEMPLATE_NAME_MAX_LENGTH}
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

        <div className="w-full md:flex-1">
          <Controller
            name="quote_title"
            control={control}
            rules={{
              maxLength: {
                value: TEMPLATE_QUOTE_TITLE_MAX_LENGTH,
                message: formatMessage({
                  id: "quotes.form.validation.nameMaxLength",
                }),
              },
            }}
            render={({ field }) => (
              <SyncfusionInput
                id="template-quote-title"
                label={formatMessage({ id: "quotes.templates.quoteTitle" })}
                placeholder={formatMessage({
                  id: "quotes.templates.quoteTitlePlaceholder",
                })}
                value={field.value ?? ""}
                maxLength={TEMPLATE_QUOTE_TITLE_MAX_LENGTH}
                change={(e: { value?: string }) =>
                  field.onChange(e?.value ?? "")
                }
                error={!!errors.quote_title}
              />
            )}
          />
          <ErrorMessage
            errors={errors}
            name="quote_title"
            render={({ message }) => (
              <FieldErrorMessage message={message} className="mt-1" />
            )}
          />
        </div>
      </div>
    </div>
  );
}
