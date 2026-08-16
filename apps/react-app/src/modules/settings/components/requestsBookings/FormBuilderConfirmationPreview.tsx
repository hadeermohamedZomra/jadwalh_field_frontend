import { useIntl } from "react-intl";
import type { FormConfirmationMessageConfig } from "./form-builder-confirmation";
import { hasConfirmationRedirect } from "./form-builder-confirmation";
import { FormBuilderConfirmationIllustration } from "./FormBuilderConfirmationIllustration";

export interface FormBuilderConfirmationPreviewProps {
  config: FormConfirmationMessageConfig;
  /** Builder canvas: show selection chrome when true. */
  selected?: boolean;
  onSelect?: () => void;
  /** When false, omit the uppercased canvas section label (parent provides it). */
  showSectionLabel?: boolean;
}

export function FormBuilderConfirmationPreview({
  config,
  selected = false,
  onSelect,
  showSectionLabel = true,
}: FormBuilderConfirmationPreviewProps) {
  const intl = useIntl();
  const useRedirect = hasConfirmationRedirect(config);

  const title = config.messageTitle.trim() !== ""
    ? config.messageTitle.trim()
    : intl.formatMessage({
        id: "settings.requestsBookings.confirmation.popupTitle",
      });
  const description = config.messageDescription.trim() !== ""
    ? config.messageDescription.trim()
    : intl.formatMessage({
        id: "settings.requestsBookings.confirmation.popupDescription",
      });

  const card = (
    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm flex flex-col items-center justify-center">
      <div className="bg-[#F3F4F6] w-full flex items-center justify-center">
        <FormBuilderConfirmationIllustration />
      </div>
      {!useRedirect ? (
        <div className="px-6 pb-8 pt-5 text-center">
          <p className="text-base font-semibold text-[#1E3A5F] break-words">
            {title}
          </p>
          <p className="mt-2 text-sm text-[#6B7280] break-words whitespace-pre-line">
            {description}
          </p>
        </div>
      ) : (
        <p className="px-6 pb-6 pt-4 text-center text-xs text-[#6B7280]">
          {intl.formatMessage({
            id: "settings.requestsBookings.confirmation.redirectPreviewHint",
          })}
        </p>
      )}
    </div>
  );

  if (!onSelect) {
    return card;
  }

  return (
    <div className={showSectionLabel ? "mt-6" : undefined}>
      {showSectionLabel ? (
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[#9CA3AF]">
          {intl.formatMessage({
            id: "settings.requestsBookings.confirmation.canvasLabel",
          })}
        </p>
      ) : null}
      <button
        type="button"
        onClick={onSelect}
        className={`w-full cursor-pointer rounded-xl border-2 bg-transparent p-0 text-start transition-colors ${
          selected
            ? "border-[#4F46E5] ring-2 ring-[#4F46E5]/20"
            : "border-transparent hover:border-[#E5E7EB]"
        }`}
      >
        {card}
      </button>
    </div>
  );
}
