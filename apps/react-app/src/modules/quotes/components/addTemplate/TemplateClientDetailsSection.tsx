import { useIntl } from "react-intl";
import { Controller, type Control } from "react-hook-form";
import {
  CLIENT_MESSAGE_MAX_LENGTH,
} from "@/modules/quotes/components/addQuote/constants";
import { QUOTE_TEMPLATE_CONTRACT_MAX_LENGTH } from "@/modules/quotes/quote-template-types";
import type { AddTemplateFormData } from "./constants";

const textareaClassName =
  "min-h-[120px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-3 text-sm text-[var(--color-text-primary)] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] outline-none placeholder:text-[#9CA3AF] focus:border-[#060606] focus:ring-0";

export interface TemplateClientDetailsSectionProps {
  containerWidth: string;
  control: Control<AddTemplateFormData>;
}

export function TemplateClientDetailsSection({
  containerWidth,
  control,
}: TemplateClientDetailsSectionProps) {
  const { formatMessage } = useIntl();

  return (
    <div
      className={`${containerWidth} rounded-lg border-[0.5px] border-[#3C3C434A] bg-white`}
    >
      <div className="flex items-center rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 md:px-6">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {formatMessage({ id: "quotes.form.clientDetails" })}
        </h2>
      </div>
      <div className="flex flex-col gap-5 px-4 py-4 md:px-6">
        <div>
          <label
            htmlFor="template-client-message"
            className="mb-1 block text-sm font-medium text-[#374151]"
          >
            {formatMessage({ id: "quotes.form.clientMessage" })}
          </label>
          <Controller
            name="client_message"
            control={control}
            render={({ field }) => (
              <textarea
                id="template-client-message"
                {...field}
                value={field.value ?? ""}
                onChange={(e) =>
                  field.onChange(
                    e.target.value.slice(0, CLIENT_MESSAGE_MAX_LENGTH),
                  )
                }
                maxLength={CLIENT_MESSAGE_MAX_LENGTH}
                rows={5}
                className={textareaClassName}
              />
            )}
          />
        </div>

        <div>
          <label
            htmlFor="template-contract-disclaimer"
            className="mb-1 block text-sm font-medium text-[#374151]"
          >
            {formatMessage({ id: "quotes.form.contractDisclaimer" })}
          </label>
          <Controller
            name="contract_disclaimer"
            control={control}
            rules={{
              maxLength: {
                value: QUOTE_TEMPLATE_CONTRACT_MAX_LENGTH,
                message: formatMessage({
                  id: "quotes.templates.validation.contractMaxLength",
                }),
              },
            }}
            render={({ field }) => (
              <textarea
                id="template-contract-disclaimer"
                {...field}
                value={field.value ?? ""}
                onChange={(e) =>
                  field.onChange(
                    e.target.value.slice(0, QUOTE_TEMPLATE_CONTRACT_MAX_LENGTH),
                  )
                }
                maxLength={QUOTE_TEMPLATE_CONTRACT_MAX_LENGTH}
                rows={5}
                className={textareaClassName}
              />
            )}
          />
          {/* <p className="mt-2 text-xs leading-relaxed text-[#6B7280]">
            <FormattedMessage
              id="quotes.templates.contractSettingsHint"
              values={{
                settings: (chunks) => (
                  <Link
                    to="/settings/work-settings"
                    className="font-medium text-[#2563EB] hover:underline"
                  >
                    {chunks}
                  </Link>
                ),
              }}
            />
          </p> */}
        </div>
      </div>
    </div>
  );
}
