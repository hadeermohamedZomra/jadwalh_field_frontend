import { useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { FormBuilderQuestionPreview } from "./FormBuilderQuestionPreview";
import {
    FormQuestionType,
    normalizeFormQuestionType,
} from "./form-question-type-enum";
import { isBookingActionType } from "./form-builder-catalog";
import type { FormBuilderCanvasSection } from "./FormBuilderCanvas";
import type { FormConfirmationMessageConfig } from "./form-builder-confirmation";
import { FormBuilderConfirmationPreview } from "./FormBuilderConfirmationPreview";
import { FormBuilderPreviewPostalCodeStep } from "./FormBuilderPreviewPostalCodeStep";

export interface FormBuilderPublicPreviewProps {
    formTitle: string;
    sections: FormBuilderCanvasSection[];
    formPagesEnabled: boolean;
    viewMode: "desktop" | "mobile";
    confirmationMessage: FormConfirmationMessageConfig;
    /** Booking forms: postal/zip step before questions. */
    showPostalCodeIntro?: boolean;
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
    showPostalCodeIntro = true,
}: FormBuilderPublicPreviewProps) {
    const intl = useIntl();
    const [stepIndex, setStepIndex] = useState(0);
    const [pastPostalIntro, setPastPostalIntro] = useState(false);

    const populatedSections = useMemo(
        () => sectionsWithQuestions(sections),
        [sections],
    );

    const onPostalStep = showPostalCodeIntro && !pastPostalIntro;
    const contentStepCount = populatedSections.length;
    /**
     * When pages are enabled, confirmation is its own final step — not shown
     * under assessment/booking (or any other section).
     */
    const totalSteps = formPagesEnabled
        ? contentStepCount + 1
        : contentStepCount;

    const safeStep = formPagesEnabled
        ? Math.min(stepIndex, Math.max(0, totalSteps - 1))
        : 0;

    const isConfirmationStep =
        formPagesEnabled && !onPostalStep && safeStep >= contentStepCount;

    const isFirstQuestionStep = safeStep <= 0;

    const visibleSections = onPostalStep
        ? []
        : formPagesEnabled
          ? isConfirmationStep
              ? []
              : populatedSections.slice(safeStep, safeStep + 1)
          : populatedSections;

    const dedupedVisibleSections = useMemo(() => {
        const seen = new Set<string>();
        const result: typeof visibleSections = [];

        for (const section of visibleSections) {
            const hasActionQuestion = section.questions.some((question) =>
                isBookingActionType(question.type),
            );
            const effectiveTitle = hasActionQuestion
                ? (section.questions
                      .map((question) => question.questionTitle?.trim() ?? "")
                      .find((title) => title.length > 0) ?? section.title)
                : section.title;
            const questionsSignature = section.questions
                .map((question) =>
                    [
                        question.id,
                        question.type,
                        question.questionTitle?.trim() ?? "",
                    ].join("::"),
                )
                .join("||");
            const signature = `${effectiveTitle}##${questionsSignature}`;

            if (seen.has(signature)) continue;
            seen.add(signature);
            result.push(section);
        }

        return result;
    }, [visibleSections]);

    const showSectionStepDots =
        !onPostalStep && formPagesEnabled && totalSteps > 0;

    /** Confirmation: own last step when pages on; footer of single-page form when off. */
    const showConfirmationPreview =
        !onPostalStep && (formPagesEnabled ? isConfirmationStep : true);

    const showFooterNav =
        onPostalStep ||
        totalSteps > 0 ||
        (!onPostalStep &&
            populatedSections.length === 0 &&
            !showPostalCodeIntro);

    const handleNext = () => {
        if (onPostalStep) {
            setPastPostalIntro(true);
            setStepIndex(0);
            return;
        }
        if (formPagesEnabled && !isConfirmationStep) {
            setStepIndex((i) => Math.min(totalSteps - 1, i + 1));
        }
    };

    const handleBack = () => {
        if (pastPostalIntro && isFirstQuestionStep && showPostalCodeIntro) {
            setPastPostalIntro(false);
            setStepIndex(0);
            return;
        }
        if (formPagesEnabled && safeStep > 0) {
            setStepIndex((i) => Math.max(0, i - 1));
        }
    };

    const showBackButton = onPostalStep
        ? false
        : showPostalCodeIntro && isFirstQuestionStep
          ? pastPostalIntro
          : formPagesEnabled && safeStep > 0;

    const nextLabelId = onPostalStep
        ? "settings.requestsBookings.previewNext"
        : !formPagesEnabled || isConfirmationStep
          ? "settings.requestsBookings.previewSubmit"
          : "settings.requestsBookings.previewNext";

    return (
        <div
            className={`@container mx-auto w-full min-w-0 self-start overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-sm ${
                viewMode === "mobile" ? "max-w-[375px]" : "max-w-[720px]"
            }`}>
            <div className="px-6 pt-8 pb-4 text-center border-b border-[#E5E7EB]">
                <h1 className="text-xl font-semibold text-[#111827]">
                    {formTitle}
                </h1>
                {showSectionStepDots ? (
                    <div
                        className="mt-5 flex gap-1.5 justify-center"
                        role="tablist"
                        aria-label={intl.formatMessage({
                            id: "settings.requestsBookings.previewStepsAria",
                        })}>
                        {Array.from({ length: totalSteps }, (_, index) => (
                            <div
                                key={index}
                                role="tab"
                                aria-selected={index === safeStep}
                                className={`h-1.5 flex-1 max-w-[72px] rounded-full transition-colors ${
                                    index === safeStep
                                        ? "bg-[#1E3A5F]"
                                        : "bg-[#E5E7EB]"
                                }`}
                            />
                        ))}
                    </div>
                ) : null}
            </div>

            <div className="px-6 py-6 flex flex-col gap-8 min-w-0 w-full">
                {onPostalStep ? (
                    <FormBuilderPreviewPostalCodeStep />
                ) : isConfirmationStep ? null : dedupedVisibleSections.length ===
                  0 ? (
                    <p className="text-sm text-center text-[#9CA3AF] py-12">
                        {intl.formatMessage({
                            id: "settings.requestsBookings.previewEmptyForm",
                        })}
                    </p>
                ) : (
                    dedupedVisibleSections.map((section) => {
                        const sectionHasRequiredQuestion =
                            section.questions.some(
                                (question) => question.required,
                            );
                        const hasActionQuestion = section.questions.some(
                            (question) => isBookingActionType(question.type),
                        );
                        const derivedSectionTitle = hasActionQuestion
                            ? (section.questions
                                  .map(
                                      (question) =>
                                          question.questionTitle?.trim() ?? "",
                                  )
                                  .find((title) => title.length > 0) ??
                              section.title)
                            : section.title;
                        const normalizedSectionTitle = derivedSectionTitle
                            .trim()
                            .toLowerCase();

                        return (
                            <section
                                key={section.id}
                                className="flex flex-col gap-5 min-w-0 w-full">
                                <h2 className="text-base font-semibold text-[#1E3A5F]">
                                    {derivedSectionTitle}
                                    {sectionHasRequiredQuestion ? (
                                        <span
                                            className="text-red-500 ms-0.5"
                                            aria-hidden>
                                            *
                                        </span>
                                    ) : null}
                                </h2>
                                <div className="flex flex-col gap-5 min-w-0 w-full">
                                    {section.questions.map(
                                        (question, index) => {
                                            const questionType =
                                                normalizeFormQuestionType(
                                                    question.type,
                                                );
                                            const nextQuestion =
                                                section.questions[index + 1];
                                            const nextQuestionType =
                                                nextQuestion
                                                    ? normalizeFormQuestionType(
                                                          nextQuestion.type,
                                                      )
                                                    : null;

                                            const isFirstNameLastNamePair =
                                                questionType ===
                                                    FormQuestionType.FirstName &&
                                                nextQuestionType ===
                                                    FormQuestionType.LastName;

                                            const isLastNameInPair =
                                                questionType ===
                                                    FormQuestionType.LastName &&
                                                index > 0 &&
                                                normalizeFormQuestionType(
                                                    section.questions[index - 1]
                                                        .type,
                                                ) ===
                                                    FormQuestionType.FirstName;

                                            if (
                                                isFirstNameLastNamePair &&
                                                nextQuestion
                                            ) {
                                                return (
                                                    <div
                                                        key={`${question.id}-${nextQuestion.id}`}
                                                        className="grid w-full min-w-0 grid-cols-1 gap-5 @md:grid-cols-2">
                                                        <FormBuilderQuestionPreview
                                                            key={`${question.id}-first-name`}
                                                            questionTitle={
                                                                question.questionTitle
                                                            }
                                                            hideQuestionTitle={
                                                                index === 0 &&
                                                                question.questionTitle
                                                                    .trim()
                                                                    .toLowerCase() ===
                                                                    normalizedSectionTitle
                                                            }
                                                            category={
                                                                question.category
                                                            }
                                                            type={question.type}
                                                            displayMode="live"
                                                            required={
                                                                question.required
                                                            }
                                                            options={
                                                                question.options
                                                            }
                                                            checkboxStackedOptions={
                                                                question.checkboxStackedOptions
                                                            }
                                                        />
                                                        <FormBuilderQuestionPreview
                                                            key={`${nextQuestion.id}-last-name`}
                                                            questionTitle={
                                                                nextQuestion.questionTitle
                                                            }
                                                            category={
                                                                nextQuestion.category
                                                            }
                                                            type={
                                                                nextQuestion.type
                                                            }
                                                            displayMode="live"
                                                            required={
                                                                nextQuestion.required
                                                            }
                                                            options={
                                                                nextQuestion.options
                                                            }
                                                            checkboxStackedOptions={
                                                                nextQuestion.checkboxStackedOptions
                                                            }
                                                        />
                                                    </div>
                                                );
                                            }

                                            if (isLastNameInPair) {
                                                return null;
                                            }

                                            return (
                                                <FormBuilderQuestionPreview
                                                    key={question.id}
                                                    questionTitle={
                                                        question.questionTitle
                                                    }
                                                    hideQuestionTitle={
                                                        index === 0 &&
                                                        question.questionTitle
                                                            .trim()
                                                            .toLowerCase() ===
                                                            normalizedSectionTitle
                                                    }
                                                    category={question.category}
                                                    type={question.type}
                                                    displayMode="live"
                                                    required={question.required}
                                                    options={question.options}
                                                    settings={question.settings}
                                                    products={question.products}
                                                    bookableUsers={
                                                        question.bookableUsers
                                                    }
                                                    showEmailMarketingConsent={
                                                        normalizeFormQuestionType(
                                                            question.type,
                                                        ) ===
                                                        FormQuestionType.Email
                                                    }
                                                    showPhoneSmsConsent={
                                                        normalizeFormQuestionType(
                                                            question.type,
                                                        ) ===
                                                        FormQuestionType.Phone
                                                    }
                                                    checkboxStackedOptions={
                                                        question.checkboxStackedOptions
                                                    }
                                                />
                                            );
                                        },
                                    )}
                                </div>
                            </section>
                        );
                    })
                )}

                {showConfirmationPreview ? (
                    <div
                        className={`flex flex-col gap-3 min-w-0 w-full ${
                            formPagesEnabled
                                ? ""
                                : "pt-2 border-t border-[#E5E7EB]"
                        }`}>
                        {!formPagesEnabled ? (
                            <p className="text-xs font-medium uppercase tracking-wide text-[#9CA3AF] mb-0 text-center">
                                {intl.formatMessage({
                                    id: "settings.requestsBookings.confirmation.afterSubmitLabel",
                                })}
                            </p>
                        ) : null}
                        <FormBuilderConfirmationPreview
                            config={confirmationMessage}
                        />
                    </div>
                ) : null}
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#E5E7EB] px-6 py-4">
                <p className="text-[10px] font-semibold tracking-wide text-[#9CA3AF] uppercase">
                    {intl.formatMessage({
                        id: "settings.requestsBookings.previewPoweredBy",
                    })}
                </p>
                {showFooterNav ? (
                    <div className="flex items-center gap-2">
                        {showBackButton ? (
                            <SyncfusionButton
                                variant="outline"
                                className="rounded-lg min-w-[88px]"
                                style={{ boxShadow: "none" }}
                                onClick={handleBack}>
                                {intl.formatMessage({
                                    id: "settings.requestsBookings.previewBack",
                                })}
                            </SyncfusionButton>
                        ) : null}
                        <SyncfusionButton
                            variant="primary"
                            className="rounded-lg min-w-[88px]"
                            style={{ boxShadow: "none" }}
                            onClick={handleNext}>
                            {intl.formatMessage({ id: nextLabelId })}
                        </SyncfusionButton>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
