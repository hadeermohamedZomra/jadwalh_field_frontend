import { useIntl } from "react-intl";
import { FiInfo } from "react-icons/fi";
import { FieldErrorMessage, SyncfusionInput } from "@jadwalh-field/ui";
import type { FormConfirmationMessageConfig } from "./form-builder-confirmation";
import {
  hasConfirmationRedirect,
  isValidConfirmationRedirectUrl,
} from "./form-builder-confirmation";
import { FormBuilderQuestionPreview } from "./FormBuilderQuestionPreview";
import { FormQuestionType } from "./form-question-type-enum";

export interface FormBuilderConfirmationEditorProps {
  config: FormConfirmationMessageConfig;
  onChange: (patch: Partial<FormConfirmationMessageConfig>) => void;
  /** Wider padding for main canvas (default). */
  variant?: "canvas" | "panel";
}

export function FormBuilderConfirmationEditor({
  config,
  onChange,
  variant = "canvas",
}: FormBuilderConfirmationEditorProps) {
  const intl = useIntl();
  const redirectActive = hasConfirmationRedirect(config);
  const redirectTrimmed = config.redirectUrl.trim();
  const redirectUrlInvalid =
    redirectTrimmed.length > 0 && !isValidConfirmationRedirectUrl(config.redirectUrl);

  const messageTitleLabel = intl.formatMessage({
    id: "settings.requestsBookings.confirmation.messageTitleLabel",
  });
  const messageDescriptionLabel = intl.formatMessage({
    id: "settings.requestsBookings.confirmation.messageDescriptionLabel",
  });
  const redirectUrlLabel = intl.formatMessage({
    id: "settings.requestsBookings.confirmation.redirectUrlLabel",
  });

  const pad = variant === "canvas" ? "p-6" : "p-4";
  const gap = variant === "canvas" ? "gap-6" : "gap-5";

  return (
    <div
      className={`rounded-lg border border-[#E5E7EB] bg-white ${pad} flex flex-col ${gap} w-full min-w-0`}
    >
      <div>
        <h3 className="text-sm font-semibold text-[#1E3A5F] mb-1.5">
          {intl.formatMessage({
            id: "settings.requestsBookings.confirmation.settingsTitle",
          })}
        </h3>
        <p className="text-xs text-[#6B7280] leading-relaxed m-0">
          {intl.formatMessage({
            id: "settings.requestsBookings.confirmation.settingsIntro",
          })}
        </p>
      </div>

      <div
        className={`flex flex-col ${variant === "canvas" ? "gap-5" : "gap-4"} w-full min-w-0`}
      >
        <FormBuilderQuestionPreview
          embed
          displayMode="live"
          category="custom"
          type={FormQuestionType.ShortAnswer}
          questionTitle=""
          hideQuestionTitle
          fieldLabel={messageTitleLabel}
          textValue={config.messageTitle}
          onTextValueChange={(value) => onChange({ messageTitle: value })}
          disabled={redirectActive}
        />

        <div className="flex flex-col gap-1.5 w-full min-w-0">
          <label className="text-sm font-medium text-[#374151]">
            {messageDescriptionLabel}
          </label>
          <textarea
            className="min-h-[120px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm text-[#111827] outline-none focus:border-[#060606] disabled:cursor-not-allowed disabled:bg-[#F3F4F6] disabled:text-[#9CA3AF]"
            value={config.messageDescription}
            onChange={(e) => onChange({ messageDescription: e.target.value })}
            disabled={redirectActive}
            rows={5}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <h4 className="text-sm font-semibold text-[#1E3A5F] mb-1.5">
            {intl.formatMessage({
              id: "settings.requestsBookings.confirmation.redirectSectionTitle",
            })}
          </h4>
          <p className="text-xs text-[#6B7280] leading-relaxed m-0">
            {intl.formatMessage({
              id: "settings.requestsBookings.confirmation.redirectSectionHint",
            })}
          </p>
        </div>
        <div className="w-full min-w-0">
          <SyncfusionInput
            fullWidth
            type="url"
            label={redirectUrlLabel}
            value={config.redirectUrl}
            change={(e: { value?: string }) =>
              onChange({ redirectUrl: String(e.value ?? "") })
            }
            placeholder={intl.formatMessage({
              id: "settings.requestsBookings.confirmation.redirectUrlPlaceholder",
            })}
            error={redirectUrlInvalid}
          />
          {redirectUrlInvalid ? (
            <FieldErrorMessage
              className="mt-1"
              message={intl.formatMessage({
                id: "settings.requestsBookings.confirmation.redirectUrlInvalid",
              })}
            />
          ) : null}
        </div>
      </div>

      <div className="flex gap-2 text-xs text-[#6B7280] leading-relaxed">
        <FiInfo className="shrink-0 mt-0.5" size={14} aria-hidden />
        <p className="m-0">
          {intl.formatMessage({
            id: "settings.requestsBookings.confirmation.embeddedFormsNote",
          })}
        </p>
      </div>
    </div>
  );
}
