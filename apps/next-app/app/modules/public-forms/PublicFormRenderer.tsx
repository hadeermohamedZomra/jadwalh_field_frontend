import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { FormBuilderPreviewPostalCodeStep } from "@/app/modules/form-builder-shared/FormBuilderPreviewPostalCodeStep";
import type { PinnedLocation } from "@/app/modules/form-builder-shared/LocationPinMap";
import { normalizeFormQuestionType } from "@/app/modules/form-builder-shared/form-question-type-enum";
import { useSubmitPublicForm } from "@/app/services/public-form-service";
import type {
  HydratedBuilderQuestion,
  HydratedBuilderSection,
  HydratedFormData,
} from "@/app/modules/form-builder-shared/form-builder-hydrate";
import { FormBuilderConfirmationPreview } from "@/app/modules/form-builder-shared/FormBuilderConfirmationPreview";
import { FormBuilderConfirmationIllustration } from "@/app/modules/form-builder-shared/FormBuilderConfirmationIllustration";
import { Modal } from "@jadwalh-field/ui";
import {
  hasConfirmationMessageContent,
} from "@/app/modules/form-builder-shared/form-builder-confirmation";
import { FormQuestionType } from "@/app/modules/form-builder-shared/form-question-type-enum";
import { PublicFormQuestionField } from "./PublicFormQuestionField";
import { toast } from "react-toastify";
import {
  defaultAnswerForQuestion,
  serializePublicAnswer,
  validatePublicAnswer,
  type PublicAnswer,
  type PublicFormAnswers,
} from "./public-form-values";

export interface PublicFormRendererProps {
  tenant: string;
  formUuid: string;
  formTitle: string;
  hydrated: HydratedFormData;
  formPagesEnabled: boolean;
  showPostalCodeIntro: boolean;
}

const LOCATION_KEY = "__location_pin";

function sectionsWithQuestions(all: HydratedBuilderSection[]) {
  return all.filter((section) => section.questions.length > 0);
}

function findStepIndexForQuestionId(
  questionId: string,
  sections: HydratedBuilderSection[],
): number {
  const index = sections.findIndex((section) =>
    section.questions.some((question) => question.id === questionId),
  );
  return index >= 0 ? index : 0;
}

function getSubmitErrorMessage(error: unknown, intl: ReturnType<typeof useIntl>): string {
  if (error && typeof error === "object" && "response" in error) {
    const data = (error as { response?: { data?: { message?: string } } }).response?.data;
    if (data?.message && String(data.message).trim()) {
      return String(data.message);
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return intl.formatMessage({ id: "publicForm.submitFailed" });
}

export function PublicFormRenderer({
  tenant,
  formUuid,
  formTitle,
  hydrated,
  formPagesEnabled,
  showPostalCodeIntro,
}: PublicFormRendererProps) {
  const intl = useIntl();
  const [stepIndex, setStepIndex] = useState(0);
  const [pastPostalIntro, setPastPostalIntro] = useState(false);
  const [pinnedLocation, setPinnedLocation] = useState<PinnedLocation | null>(null);
  const [locationSearch, setLocationSearch] = useState("");
  const [answers, setAnswers] = useState<PublicFormAnswers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showConfirmationPopup, setShowConfirmationPopup] = useState(false);

  const populatedSections = useMemo(
    () => sectionsWithQuestions(hydrated.sections),
    [hydrated.sections],
  );
  const allQuestions = useMemo(
    () => populatedSections.flatMap((section) => section.questions),
    [populatedSections],
  );
  const hasConfirmationContent = useMemo(
    () => hasConfirmationMessageContent(hydrated.confirmation),
    [hydrated.confirmation],
  );
  const confirmationPopupTitle =
    hydrated.confirmation.messageTitle.trim() ||
    intl.formatMessage({
      id: "settings.requestsBookings.confirmation.popupTitle",
    });
  const confirmationPopupDescription =
    hydrated.confirmation.messageDescription.trim() ||
    intl.formatMessage({
      id: "settings.requestsBookings.confirmation.popupDescription",
    });

  useEffect(() => {
    setAnswers((prev) => {
      let changed = false;
      const next: PublicFormAnswers = { ...prev };
      for (const question of allQuestions) {
        if (!(question.id in next)) {
          next[question.id] = defaultAnswerForQuestion(question);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [allQuestions, intl]);

  const submitMutation = useSubmitPublicForm(tenant, formUuid);

  const onPostalStep = showPostalCodeIntro && !pastPostalIntro;
  const questionStepCount = populatedSections.length;
  const hasConfirmationStep =
    formPagesEnabled && questionStepCount > 0 && hasConfirmationContent;
  const totalSteps = questionStepCount + (hasConfirmationStep ? 1 : 0);
  const safeStep = formPagesEnabled
    ? Math.min(stepIndex, Math.max(0, totalSteps - 1))
    : 0;

  const isConfirmationStep = hasConfirmationStep && safeStep >= questionStepCount;
  const isLastQuestionStep =
    !isConfirmationStep && safeStep >= questionStepCount - 1;
  const isFirstQuestionStep = safeStep <= 0;

  const visibleSections = onPostalStep
    ? []
    : isConfirmationStep
      ? []
      : formPagesEnabled
        ? populatedSections.slice(safeStep, safeStep + 1)
        : populatedSections;

  const showSectionStepDots =
    !onPostalStep && !submitted && formPagesEnabled && totalSteps > 0;

  const showFooterNav =
    !submitted &&
    (onPostalStep ||
      totalSteps > 0 ||
      (!onPostalStep && populatedSections.length === 0 && !showPostalCodeIntro));

  const showBackButton =
    onPostalStep
      ? false
      : showPostalCodeIntro && isFirstQuestionStep
        ? pastPostalIntro
        : formPagesEnabled && !isFirstQuestionStep;

  const nextLabelId = onPostalStep
    ? "settings.requestsBookings.previewNext"
    : isConfirmationStep
      ? "settings.requestsBookings.previewSubmit"
      : isLastQuestionStep && !(formPagesEnabled && hasConfirmationStep)
        ? "settings.requestsBookings.previewSubmit"
        : "settings.requestsBookings.previewNext";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const showConfirmationPreview =
    hasConfirmationContent &&
    !submitted &&
    !onPostalStep &&
    !isConfirmationStep &&
    (questionStepCount === 0 || !formPagesEnabled);

  const validateQuestions = (questions: HydratedBuilderQuestion[]) => {
    const nextErrors: Record<string, string> = {};
    for (const question of questions) {
      const message = validatePublicAnswer(question, answers[question.id], intl);
      if (message) nextErrors[question.id] = message;
    }
    return { errors: nextErrors, valid: Object.keys(nextErrors).length === 0 };
  };

  const setAnswer = (questionId: string, value: PublicAnswer) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setErrors((prev) => {
      if (!(questionId in prev)) return prev;
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const applyValidationErrors = (nextErrors: Record<string, string>) => {
    setErrors(nextErrors);
    const firstQuestionId = Object.keys(nextErrors).find((key) => key !== LOCATION_KEY);
    if (formPagesEnabled && firstQuestionId && populatedSections.length > 0) {
      setStepIndex(findStepIndexForQuestionId(firstQuestionId, populatedSections));
    }
  };

  const handleSubmit = () => {
    if (submitMutation.isPending || submitted) return;
    setSubmitError(null);
    const { errors: allErrors, valid } = validateQuestions(allQuestions);
    if (!valid) {
      applyValidationErrors(allErrors);
      scrollToTop();
      return;
    }
    const answersPayload: Record<string, unknown> = {};
    for (const question of allQuestions) {
      answersPayload[question.id] = serializePublicAnswer(question, answers[question.id]);
    }
    submitMutation.mutate(
      {
        answers: answersPayload,
        postal_code: null,
        latitude:
          showPostalCodeIntro && pinnedLocation ? pinnedLocation.lat : null,
        longitude:
          showPostalCodeIntro && pinnedLocation ? pinnedLocation.lng : null,
        location_address:
          showPostalCodeIntro && locationSearch.trim()
            ? locationSearch.trim()
            : pinnedLocation?.address?.trim() || null,
      },
      {
        onSuccess: () => {
          setSubmitted(true);
          setSubmitError(null);
          scrollToTop();
          const redirectUrl = hydrated.confirmation.redirectUrl.trim();
          if (redirectUrl) {
            window.location.href = redirectUrl;
            return;
          }
          setShowConfirmationPopup(true);
        },
        onError: (error) => {
          const message = getSubmitErrorMessage(error, intl);
          setSubmitError(message);
          toast.error(message);
          scrollToTop();
        },
      },
    );
  };

  const handleNext = () => {
    if (onPostalStep) {
      if (!pinnedLocation) {
        setErrors({
          [LOCATION_KEY]: intl.formatMessage({
            id: "settings.requestsBookings.preview.locationRequired",
          }),
        });
        return;
      }
      setErrors({});
      setPastPostalIntro(true);
      setStepIndex(0);
      scrollToTop();
      return;
    }

    if (isConfirmationStep) {
      handleSubmit();
      return;
    }

    const visibleQuestions = visibleSections.flatMap(
      (section) => section.questions,
    );
    const { errors: stepErrors, valid } = validateQuestions(visibleQuestions);
    if (!valid) {
      applyValidationErrors(stepErrors);
      scrollToTop();
      return;
    }

    setErrors({});
    setSubmitError(null);

    if (formPagesEnabled && hasConfirmationStep && isLastQuestionStep) {
      setStepIndex(questionStepCount);
      scrollToTop();
      return;
    }

    if (!formPagesEnabled || isLastQuestionStep) {
      handleSubmit();
      return;
    }
    setStepIndex((index) => Math.min(totalSteps - 1, index + 1));
    scrollToTop();
  };

  const handleBack = () => {
    if (isConfirmationStep) {
      setStepIndex(Math.max(0, questionStepCount - 1));
      scrollToTop();
      return;
    }
    if (pastPostalIntro && isFirstQuestionStep && showPostalCodeIntro) {
      setPastPostalIntro(false);
      setStepIndex(0);
      scrollToTop();
      return;
    }
    if (formPagesEnabled && !isFirstQuestionStep) {
      setStepIndex((index) => Math.max(0, index - 1));
      scrollToTop();
    }
  };

  const renderQuestion = (question: HydratedBuilderQuestion) => {
    const error = errors[question.id];
    return (
      <div
        key={question.id}
        className="flex w-full min-w-0 max-w-full flex-col gap-2 [&_.e-control-wrapper]:!max-w-full [&_.e-input-group]:!max-w-full [&_.syncfusion-field-radio-wrapper]:max-w-full"
      >
        {question.questionTitle ? (
          <p className="mb-0 text-sm font-medium text-[#374151]">
            {question.questionTitle}
            {question.required ? (
              <span className="text-red-500 ms-0.5" aria-hidden>
                *
              </span>
            ) : null}
          </p>
        ) : null}
        <PublicFormQuestionField
          question={question}
          value={answers[question.id]}
          onChange={(value) => setAnswer(question.id, value)}
          error={error}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>
    );
  };

  const renderSection = (section: HydratedBuilderSection) => (
    <section key={section.id} className="flex w-full min-w-0 flex-col gap-5">
      <h2 className="text-base font-semibold text-[#111827]">{section.title}</h2>
      <div className="flex w-full min-w-0 flex-col gap-5">
        {section.questions.map((question, index) => {
          const questionType = normalizeFormQuestionType(question.type);
          const nextQuestion = section.questions[index + 1];
          const nextQuestionType = nextQuestion
            ? normalizeFormQuestionType(nextQuestion.type)
            : null;

          const isFirstNameLastNamePair =
            questionType === FormQuestionType.FirstName &&
            nextQuestionType === FormQuestionType.LastName;

          const isLastNameInPair =
            questionType === FormQuestionType.LastName &&
            index > 0 &&
            normalizeFormQuestionType(section.questions[index - 1].type) ===
              FormQuestionType.FirstName;

          if (isFirstNameLastNamePair && nextQuestion) {
            return (
              <div
                key={`${question.id}-${nextQuestion.id}`}
                className="grid w-full min-w-0 grid-cols-1 gap-5 @md:grid-cols-2"
              >
                {renderQuestion(question)}
                {renderQuestion(nextQuestion)}
              </div>
            );
          }

          if (isLastNameInPair) return null;

          return renderQuestion(question);
        })}
      </div>
    </section>
  );

  return (
    <>
    <div
      data-public-form
      className="@container mx-auto w-full min-w-0 max-w-[720px] self-start overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-sm"
    >
      <div className="border-b border-[#E5E7EB] px-6 pb-4 pt-8 text-center">
        <h1 className="text-xl font-semibold text-[#111827]">{formTitle}</h1>
        {showSectionStepDots ? (
          <div
            className="mt-5 flex justify-center gap-1.5"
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
                className={`h-1.5 max-w-[72px] flex-1 rounded-full transition-colors ${
                  index === safeStep ? "bg-[#060606]" : "bg-[#E5E7EB]"
                }`}
              />
            ))}
            {hasConfirmationStep ? (
              <div
                role="tab"
                aria-selected={isConfirmationStep}
                className={`h-1.5 max-w-[72px] flex-1 rounded-full transition-colors ${
                  isConfirmationStep ? "bg-[#060606]" : "bg-[#E5E7EB]"
                }`}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex w-full min-w-0 flex-col gap-8 px-6 py-6">
        {submitted ? null : onPostalStep ? (
          <FormBuilderPreviewPostalCodeStep
            active={onPostalStep}
            value={pinnedLocation}
            onValueChange={(next) => {
              setPinnedLocation(next);
              setErrors((prev) => {
                if (!(LOCATION_KEY in prev)) return prev;
                const cleared = { ...prev };
                delete cleared[LOCATION_KEY];
                return cleared;
              });
            }}
            searchText={locationSearch}
            onSearchTextChange={setLocationSearch}
            error={errors[LOCATION_KEY] != null}
            errorMessage={errors[LOCATION_KEY] ?? null}
          />
        ) : isConfirmationStep ? (
          <div className="flex w-full min-w-0 flex-col gap-3">
            <p className="mb-0 text-center text-xs font-medium uppercase tracking-wide text-[#9CA3AF]">
              {intl.formatMessage({
                id: "settings.requestsBookings.confirmation.afterSubmitLabel",
              })}
            </p>
            <FormBuilderConfirmationPreview
              config={hydrated.confirmation}
              showSectionLabel={false}
            />
          </div>
        ) : visibleSections.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#9CA3AF]">
            {intl.formatMessage({
              id: "settings.requestsBookings.previewEmptyForm",
            })}
          </p>
        ) : (
          visibleSections.map(renderSection)
        )}

        {showConfirmationPreview ? (
          <div className="flex w-full min-w-0 flex-col gap-3 border-t border-[#E5E7EB] pt-2">
            <p className="mb-0 text-center text-xs font-medium uppercase tracking-wide text-[#9CA3AF]">
              {intl.formatMessage({
                id: "settings.requestsBookings.confirmation.afterSubmitLabel",
              })}
            </p>
            <FormBuilderConfirmationPreview
              config={hydrated.confirmation}
              showSectionLabel={false}
            />
          </div>
        ) : null}

        {submitError && !submitted ? (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {submitError}
          </p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-[#E5E7EB] px-6 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9CA3AF]">
          {intl.formatMessage({
            id: "settings.requestsBookings.previewPoweredBy",
          })}
        </p>
        {showFooterNav ? (
          <div className="flex items-center gap-2">
            {showBackButton ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex h-[38px] min-w-[88px] cursor-pointer items-center justify-center rounded-lg border border-[#D1D5DB] bg-white px-3.5 text-sm font-medium text-[#374151] shadow-sm hover:bg-[#F9FAFB]"
              >
                {intl.formatMessage({
                  id: "settings.requestsBookings.previewBack",
                })}
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleNext}
              disabled={submitMutation.isPending}
              className="inline-flex h-[38px] min-w-[88px] cursor-pointer items-center justify-center rounded-lg border border-[#060606] bg-[#060606] px-3.5 text-sm font-medium text-white shadow-sm hover:bg-black disabled:cursor-not-allowed disabled:border-[#D1D5DB] disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF]"
            >
              {intl.formatMessage({
                id: submitMutation.isPending ? "loading" : nextLabelId,
              })}
            </button>
          </div>
        ) : null}
      </div>
    </div>
    <Modal
      isOpen={submitted && showConfirmationPopup}
      onClose={() => setShowConfirmationPopup(false)}
      title={confirmationPopupTitle}
      maxWidth="400px"
      closeButtonLabel={intl.formatMessage({ id: "publicForm.close" })}
      buttons={[
        {
          click: () => setShowConfirmationPopup(false),
          buttonModel: {
            isPrimary: true,
            content: intl.formatMessage({
              id: "settings.requestsBookings.confirmation.popupDone",
            }),
          },
        },
      ]}
    >
      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <FormBuilderConfirmationIllustration />
        <p className="m-0 text-sm leading-relaxed text-[#6B7280] break-words whitespace-pre-line">
          {confirmationPopupDescription}
        </p>
      </div>
    </Modal>
    </>
  );
}
