import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { FormBuilderQuestionPreview } from "./FormBuilderQuestionPreview";
import type { FormBuilderCanvasSection } from "./FormBuilderCanvas";
import type { FormConfirmationMessageConfig } from "./form-builder-confirmation";
import { FormBuilderConfirmationPreview } from "./FormBuilderConfirmationPreview";

export interface FormBuilderPublicPreviewProps {
  formTitle: string;
  sections: FormBuilderCanvasSection[];
  formPagesEnabled: boolean;
  viewMode: "desktop" | "mobile";
  confirmationMessage: FormConfirmationMessageConfig;
}

function sectionsWithQuestions(all: FormBuilderCanvasSection[]) {
  return all.filter((s) => s.questions.length > 0);
}

export function FormBuilderPublicPreview({
  formTitle,
  sections,
  formPagesEnabled,
  viewMode,
  confirmationMessage,
}: FormBuilderPublicPreviewProps) {
  const intl = useIntl();
  const [stepIndex, setStepIndex] = useState(0);

  const populatedSections = useMemo(
    () => sectionsWithQuestions(sections),
    [sections],
  );

  const totalSteps = populatedSections.length;
  const safeStep = formPagesEnabled
    ? Math.min(stepIndex, Math.max(0, totalSteps - 1))
    : 0;

  const visibleSections = formPagesEnabled
    ? populatedSections.slice(safeStep, safeStep + 1)
    : populatedSections;

  const showStepNav = formPagesEnabled && totalSteps > 1;
  const isLastStep = safeStep >= totalSteps - 1;
  const isFirstStep = safeStep <= 0;

  return (
    <div
      className={`mx-auto w-full min-w-0 self-start overflow-hidden bg-white rounded-lg border border-[#E5E7EB] shadow-sm ${
        viewMode === "mobile" ? "max-w-[375px]" : "max-w-[720px]"
      }`}
    >
      <div className="px-6 pt-8 pb-4 text-center border-b border-[#E5E7EB]">
        <h1 className="text-xl font-semibold text-[#111827]">{formTitle}</h1>
        {formPagesEnabled && totalSteps > 0 ? (
          <div
            className="mt-5 flex gap-1.5 justify-center"
            role="tablist"
            aria-label={intl.formatMessage({
              id: "settings.requestsBookings.previewStepsAria",
            })}
          >
            {populatedSections.map((section, index) => (
              <div
                key={section.id}
                role="tab"
                aria-selected={index === safeStep}
                className={`h-1.5 flex-1 max-w-[72px] rounded-full transition-colors ${
                  index === safeStep ? "bg-[#1E3A5F]" : "bg-[#E5E7EB]"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className="px-6 py-6 flex flex-col gap-8 min-w-0 w-full">
        {visibleSections.length === 0 ? (
          <p className="text-sm text-center text-[#9CA3AF] py-12">
            {intl.formatMessage({
              id: "settings.requestsBookings.previewEmptyForm",
            })}
          </p>
        ) : (
          visibleSections.map((section) => (
            <section
              key={section.id}
              className="flex flex-col gap-5 min-w-0 w-full"
            >
              <h2 className="text-base font-semibold text-[#1E3A5F]">
                {section.title}
              </h2>
              <div className="flex flex-col gap-5 min-w-0 w-full">
                {section.questions.map((question) => (
                  <FormBuilderQuestionPreview
                    key={question.id}
                    questionTitle={question.questionTitle}
                    category={question.category}
                    type={question.type}
                    displayMode="live"
                    required={question.required}
                    options={question.options}
                    checkboxStackedOptions={question.checkboxStackedOptions}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      <div className="px-6 pb-8 border-t border-[#E5E7EB] pt-6">
        <p className="text-xs font-medium uppercase tracking-wide text-[#9CA3AF] mb-3 text-center">
          {intl.formatMessage({
            id: "settings.requestsBookings.confirmation.afterSubmitLabel",
          })}
        </p>
        <FormBuilderConfirmationPreview config={confirmationMessage} />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-[#E5E7EB] px-6 py-4">
        <p className="text-[10px] font-semibold tracking-wide text-[#9CA3AF] uppercase">
          {intl.formatMessage({
            id: "settings.requestsBookings.previewPoweredBy",
          })}
        </p>
        {showStepNav ? (
          <div className="flex items-center gap-2">
            {!isFirstStep ? (
              <SyncfusionButton
                variant="outline"
                className="rounded-lg min-w-[88px]"
                style={{ boxShadow: "none" }}
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              >
                {intl.formatMessage({
                  id: "settings.requestsBookings.previewBack",
                })}
              </SyncfusionButton>
            ) : null}
            <SyncfusionButton
              variant="primary"
              className="rounded-lg min-w-[88px]"
              style={{ boxShadow: "none" }}
              onClick={() => {
                if (!isLastStep) {
                  setStepIndex((i) => Math.min(totalSteps - 1, i + 1));
                }
              }}
            >
              {intl.formatMessage({
                id: isLastStep
                  ? "settings.requestsBookings.previewSubmit"
                  : "settings.requestsBookings.previewNext",
              })}
            </SyncfusionButton>
          </div>
        ) : null}
      </div>
    </div>
  );
}
